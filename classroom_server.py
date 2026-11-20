#!/usr/bin/env python3
"""LADME live classroom, Python 3.9+, standard library only.
Run: python3 classroom_server.py --host 0.0.0.0 --port 8080
"""
import argparse
import hashlib
import hmac
import json
import math
import os
from pathlib import Path
import re
import secrets
import sqlite3
import threading
import time
from collections import defaultdict, deque
from contextlib import closing
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
VERSION = '3.2.0'
ROOM_LIFETIME = 12 * 60 * 60
MAX_LEARNERS = 120
MAX_ROOMS = 30
ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'


class APIError(Exception):
    def __init__(self, status, code):
        self.status, self.code = status, code


def digest(value):
    return hashlib.sha256(value.encode('utf-8')).hexdigest()


class Classroom:
    """Transactional application, separate from HTTP so protocol tests need no server."""
    def __init__(self, database, teacher_key, now=time.time):
        self.database = str(database)
        self.teacher_key = teacher_key
        self.now = now
        self.lesson = json.loads((ROOT / 'src/classroom-lesson.json').read_text())
        with closing(sqlite3.connect(self.database)) as db:
            db.execute('PRAGMA journal_mode=WAL')
            db.execute('CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, expires REAL NOT NULL, data TEXT NOT NULL)')
            db.commit()
        try:
            os.chmod(self.database, 0o600)
        except OSError:
            pass

    def require(self, condition, status=400, code='invalid_request'):
        if not condition:
            raise APIError(status, code)

    def room_code(self, body):
        code = body.get('code')
        self.require(isinstance(code, str) and re.fullmatch('[A-HJ-NP-Z2-9]{6}', code) is not None)
        return code

    def identity(self, room, body):
        token = body.get('token', '')
        self.require(isinstance(token, str) and 30 <= len(token) <= 100, 401, 'unauthorized')
        hashed = digest(token)
        if hmac.compare_digest(hashed, room['teacher']):
            return 'teacher', None
        learner = room['learners'].get(hashed)
        self.require(learner is not None, 401, 'unauthorized')
        return 'student', learner

    def current_question(self, room):
        return self.lesson['rounds'][room['step']] if room['step'] >= 0 else None

    def snapshot(self, room, role, learner=None):
        question = self.current_question(room)
        result = {
            'code': room['code'], 'role': role, 'phase': room['phase'],
            'step': room['step'], 'totalSteps': len(self.lesson['rounds']),
            'round': room['round'], 'revision': room['revision'],
            'joined': len(room['learners']), 'expiresAt': room['expires'],
            'question': None, 'experiment': None, 'mine': None,
        }
        answers = room['answers'].get(str(room['round']), {})
        if question:
            result['question'] = {key: question[key] for key in ['id', 'title', 'prompt', 'choices']}
            if room['phase'] in ['revealed', 'closed']:
                result['question'].update({key: question[key] for key in ['reveal', 'discussion']})
                result['question']['correct'] = question.get('correct')
                result['experiment'] = room['experiment']
            if role == 'teacher' or room['phase'] in ['revealed', 'closed']:
                result['counts'] = [sum(a['choice'] == i for a in answers.values()) for i in range(len(question['choices']))]
                result['received'] = len(answers)
            if role == 'student':
                mine = answers.get(learner['id'])
                if mine:
                    result['mine'] = dict(mine)
                    if room['phase'] in ['revealed', 'closed']:
                        result['mine']['feedback'] = question['feedback'][mine['choice']] if question['choices'] else question['reveal']
            else:
                # Reasoning is visible to the teacher only; never put tokens in responses.
                result['explanations'] = [{'label': a['label'], 'reason': a['reason']} for a in answers.values() if a['reason']]
        return result

    def handle(self, action, body):
        self.require(isinstance(body, dict))
        self.require(action in ['create', 'join', 'state', 'control', 'answer', 'export'], 404, 'not_found')
        with closing(sqlite3.connect(self.database, timeout=15, isolation_level=None)) as db:
            readonly = action in ['state', 'export']
            db.execute('BEGIN' if readonly else 'BEGIN IMMEDIATE')
            try:
                now = self.now()
                if not readonly:
                    db.execute('DELETE FROM rooms WHERE expires <= ?', (now,))
                if action == 'create':
                    supplied = body.get('teacherKey', '')
                    self.require(isinstance(supplied, str) and hmac.compare_digest(supplied.encode(), self.teacher_key.encode()), 401, 'teacher_key_required')
                    self.require(db.execute('SELECT COUNT(*) FROM rooms').fetchone()[0] < MAX_ROOMS, 429, 'room_limit')
                    code = ''.join(secrets.choice(ALPHABET) for _ in range(6))
                    while db.execute('SELECT 1 FROM rooms WHERE code=?', (code,)).fetchone():
                        code = ''.join(secrets.choice(ALPHABET) for _ in range(6))
                    token = secrets.token_urlsafe(32)
                    room = {'code': code, 'teacher': digest(token), 'created': now, 'expires': now + ROOM_LIFETIME,
                            'phase': 'lobby', 'step': -1, 'round': 0, 'revision': 0,
                            'learners': {}, 'answers': {}, 'history': {}, 'experiment': None}
                    result = {**self.snapshot(room, 'teacher'), 'token': token}
                else:
                    code = self.room_code(body)
                    row = db.execute('SELECT data FROM rooms WHERE code=? AND expires>?', (code, now)).fetchone()
                    self.require(row is not None, 404, 'room_missing')
                    room = json.loads(row[0])
                    if action == 'join':
                        self.require(room['phase'] != 'closed', 409, 'room_closed')
                        self.require(len(room['learners']) < MAX_LEARNERS, 429, 'room_full')
                        token = secrets.token_urlsafe(32)
                        learner = {'id': secrets.token_hex(12), 'label': len(room['learners']) + 1}
                        room['learners'][digest(token)] = learner
                        result = {**self.snapshot(room, 'student', learner), 'token': token, 'label': learner['label']}
                    else:
                        role, learner = self.identity(room, body)
                        if action == 'control':
                            self.require(role == 'teacher', 403, 'teacher_only')
                            self.require(type(body.get('revision')) is int and body['revision'] == room['revision'], 409, 'stale_state')
                            command = body.get('command')
                            if command == 'start':
                                self.require(room['phase'] == 'lobby', 409, 'wrong_phase')
                                room.update(phase='question', step=0, round=1)
                            elif command == 'reveal':
                                self.require(room['phase'] == 'question', 409, 'wrong_phase')
                                room['phase'] = 'revealed'
                                room['experiment'] = self.current_question(room)['experiment']
                            elif command == 'next':
                                self.require(room['phase'] == 'revealed' and room['step'] + 1 < len(self.lesson['rounds']), 409, 'wrong_phase')
                                room.update(phase='question', step=room['step'] + 1, round=room['round'] + 1, experiment=None)
                            elif command == 'experiment':
                                self.require(room['phase'] == 'revealed' and room['experiment'] is not None, 409, 'wrong_phase')
                                experiment = body.get('experiment')
                                self.require(isinstance(experiment, dict))
                                for key, maximum in [('a', 1000), ('b', 500)]:
                                    v = experiment.get(key)
                                    self.require(type(v) in [float, int] and math.isfinite(v) and 0 <= v <= maximum)
                                self.require(experiment.get('type') in ['full', 'partial'])
                                room['experiment'] = {k: experiment[k] for k in ['a', 'b', 'type']}
                            elif command == 'close':
                                self.require(room['phase'] != 'closed', 409, 'room_closed')
                                room['phase'] = 'closed'
                            elif command == 'delete':
                                db.execute('DELETE FROM rooms WHERE code=?', (code,))
                                db.commit()
                                return {'deleted': True}
                            else:
                                raise APIError(400, 'invalid_command')
                            room['revision'] += 1
                        elif action == 'answer':
                            self.require(role == 'student', 403, 'student_only')
                            self.require(room['phase'] == 'question', 409, 'answers_closed')
                            self.require(type(body.get('round')) is int and body['round'] == room['round'], 409, 'stale_round')
                            question = self.current_question(room)
                            choice, reason = body.get('choice'), body.get('reason', '')
                            self.require(isinstance(reason, str) and len(reason) <= 500)
                            if question['choices']:
                                self.require(type(choice) is int and 0 <= choice < len(question['choices']))
                            else:
                                self.require(choice is None and bool(reason.strip()), 400, 'reason_required')
                            room['answers'].setdefault(str(room['round']), {})[learner['id']] = {
                                'choice': choice, 'reason': reason.strip(), 'label': learner['label']}
                            room['history'][str(room['round'])] = room['step']
                        elif action == 'export':
                            self.require(role == 'teacher', 403, 'teacher_only')
                            result = {'version': VERSION, 'code': code, 'joined': len(room['learners']),
                                      'rounds': [{'question': self.lesson['rounds'][step]['id'],
                                                  'answers': list(room['answers'].get(number, {}).values())}
                                                 for number, step in room['history'].items()]}
                            db.commit()
                            return result
                        result = self.snapshot(room, role, learner)
                if readonly:
                    db.commit()
                    return result
                db.execute('INSERT OR REPLACE INTO rooms(code,expires,data) VALUES(?,?,?)',
                           (room['code'], room['expires'], json.dumps(room, ensure_ascii=False)))
                db.commit()
                return result
            except BaseException:
                db.rollback()
                raise

    def purge_expired(self):
        with closing(sqlite3.connect(self.database, timeout=15)) as db:
            db.execute('DELETE FROM rooms WHERE expires <= ?', (self.now(),))
            db.commit()


class Handler(BaseHTTPRequestHandler):
    server_version = 'LADMEClassroom/3.2.0'
    def log_message(self, *_):
        pass  # Do not log student addresses, tokens or answers to the console.

    def send_bytes(self, status, content, kind='application/json; charset=utf-8'):
        self.send_response(status)
        self.send_header('Content-Type', kind)
        self.send_header('Content-Length', str(len(content)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('X-Frame-Options', 'DENY')
        self.send_header('Content-Security-Policy', "default-src 'self' data:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
        self.end_headers()
        self.wfile.write(content)

    def json(self, status, value):
        self.send_bytes(status, json.dumps(value, ensure_ascii=False).encode())

    def do_GET(self):
        path = urlsplit(self.path).path
        if path == '/api/classroom/health':
            self.json(200, {'available': True, 'version': VERSION})
        elif path in ['/', '/index.html', '/classroom.html']:
            name = 'index.html' if path == '/' else path[1:]
            self.send_bytes(200, (ROOT / name).read_bytes(), 'text/html; charset=utf-8')
        else:
            self.json(404, {'error': 'not_found'})

    def do_POST(self):
        if self.path not in ['/api/classroom/' + name for name in ['create', 'join', 'state', 'control', 'answer', 'export']]:
            return self.json(404, {'error': 'not_found'})
        # No cookies/CORS: tokens stay in request bodies, never URLs or access logs.
        origin = self.headers.get('Origin')
        if origin and (urlsplit(origin).scheme not in ['http', 'https'] or urlsplit(origin).netloc.lower() != self.headers.get('Host', '').lower()):
            return self.json(403, {'error': 'cross_origin'})
        if self.headers.get('Sec-Fetch-Site') not in [None, 'same-origin', 'none']:
            return self.json(403, {'error': 'cross_origin'})
        if self.headers.get('Content-Type', '').split(';')[0].strip().lower() != 'application/json':
            return self.json(415, {'error': 'json_required'})
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if not 0 < length <= 4096:
                return self.json(413, {'error': 'request_too_large'})
            # Generous classroom allowance for shared NATs; bound failed-code guessing.
            address = self.client_address[0]
            now = time.monotonic()
            with self.server.rate_lock:
                bucket = self.server.rates[address]
                while bucket and bucket[0] < now - 60:
                    bucket.popleft()
                if self.path.endswith(('/join', '/create')):
                    if len(bucket) >= 300:
                        return self.json(429, {'error': 'try_later'})
                    bucket.append(now)
                if len(self.server.rates) > 2000:
                    self.server.rates = defaultdict(deque, {k: v for k, v in self.server.rates.items() if v and v[-1] > now - 60})
            body = json.loads(self.rfile.read(length).decode('utf-8'))
            result = self.server.app.handle(self.path.rsplit('/', 1)[1], body)
            self.json(200, result)
        except APIError as error:
            self.json(error.status, {'error': error.code})
        except (ValueError, UnicodeDecodeError, RecursionError):
            self.json(400, {'error': 'invalid_request'})
        except Exception:
            self.json(503, {'error': 'temporarily_unavailable'})


class Server(ThreadingHTTPServer):
    daemon_threads = True
    request_queue_size = 128
    def get_request(self):
        connection, address = super().get_request()
        connection.settimeout(10)
        return connection, address


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--host', default='127.0.0.1', help='Use 0.0.0.0 for the classroom Wi-Fi')
    parser.add_argument('--port', type=int, default=8080)
    parser.add_argument('--data-dir', type=Path, default=Path.home() / '.ladme-classroom')
    args = parser.parse_args()
    if ROOT == args.data_dir.resolve() or ROOT in args.data_dir.resolve().parents:
        parser.error('--data-dir must be outside the served project folder')
    args.data_dir.mkdir(mode=0o700, parents=True, exist_ok=True)
    key = os.environ.get('CLASSROOM_TEACHER_KEY') or secrets.token_urlsafe(18)
    if len(key) < 12:
        parser.error('CLASSROOM_TEACHER_KEY must contain at least 12 characters')
    app = Classroom(args.data_dir / 'classroom.sqlite3', key)
    server = Server((args.host, args.port), Handler)
    server.app, server.rates, server.rate_lock = app, defaultdict(deque), threading.Lock()
    stopped = threading.Event()
    def cleanup():
        while not stopped.wait(60):
            try:
                app.purge_expired()
            except sqlite3.Error:
                pass
    threading.Thread(target=cleanup, daemon=True).start()
    print(f'LADME {VERSION} live classroom: http://localhost:{args.port}/classroom.html')
    print(f'Teacher creation key (keep private): {key}')
    if args.host == '0.0.0.0':
        print(f'Students: http://<this-computer-Wi-Fi-IP>:{args.port}/classroom.html')
    print('Rooms expire after 12 hours. Ctrl+C stops the server.')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        stopped.set()
        server.server_close()


if __name__ == '__main__':
    main()
