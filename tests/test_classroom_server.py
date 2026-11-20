"""Real application/HTTP-handler tests over in-memory connections, without sockets."""
import concurrent.futures
import io
import json
from pathlib import Path
import sqlite3
import sys
import tempfile
import threading
import unittest
from collections import defaultdict, deque
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import classroom_server as live

class ClassroomTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.clock=[1000000.0];self.key='test-private-teacher-key'
        self.app=live.Classroom(Path(self.tmp.name)/'class.sqlite3',self.key,lambda:self.clock[0])
        self.teacher=self.app.handle('create',{'teacherKey':self.key})
        self.student=self.app.handle('join',{'code':self.teacher['code']})
    def tearDown(self): self.tmp.cleanup()
    def creds(self,who=None,**extra):
        who=self.teacher if who is None else who
        return dict(code=who['code'],token=who['token'],**extra)
    def control(self,command,**extra):
        state=self.app.handle('state',self.creds())
        return self.app.handle('control',self.creds(command=command,revision=state['revision'],**extra))
    def fails(self,code,action,body):
        with self.assertRaises(live.APIError) as result:self.app.handle(action,body)
        self.assertEqual(result.exception.code,code)
    def test_create_auth_and_private_storage(self):
        self.assertRegex(self.teacher['code'],'^[A-HJ-NP-Z2-9]{6}$')
        self.fails('teacher_key_required','create',{'teacherKey':'bad'})
        self.fails('teacher_only','control',self.creds(self.student,command='start',revision=0))
        self.fails('teacher_only','export',self.creds(self.student))
        wrong=self.creds();wrong['token']='x'*40;self.fails('unauthorized','state',wrong)
        with sqlite3.connect(self.app.database) as db:stored=db.execute('SELECT data FROM rooms').fetchone()[0]
        for secret in [self.teacher['token'],self.student['token'],self.key]:self.assertNotIn(secret,stored)
        self.assertNotIn(self.teacher['token'],json.dumps(self.app.handle('state',self.creds())))
    def test_no_leaks_before_reveal(self):
        self.control('start');self.app.handle('answer',self.creds(self.student,round=1,choice=0,reason='My private reason'))
        other=self.app.handle('join',{'code':self.teacher['code']});state=self.app.handle('state',self.creds(other))
        for field in ['counts','received','explanations']:self.assertNotIn(field,state)
        for field in ['correct','reveal','discussion','feedback','experiment']:self.assertNotIn(field,state['question'])
        self.assertIsNone(state['experiment']);self.assertIsNone(state['mine']);self.assertNotIn('My private reason',json.dumps(state))
        teacher=self.app.handle('state',self.creds());self.assertEqual(teacher['counts'],[1,0]);self.assertEqual(teacher['explanations'][0]['reason'],'My private reason')
    def test_revise_counts_once_and_reveal_locks(self):
        self.control('start')
        for choice in [0,1,0]:self.app.handle('answer',self.creds(self.student,round=1,choice=choice))
        state=self.app.handle('state',self.creds());self.assertEqual(state['received'],1);self.assertEqual(state['counts'],[1,0])
        self.control('reveal');state=self.app.handle('state',self.creds(self.student));self.assertTrue(state['mine']['feedback']['th']);self.assertNotIn('explanations',state)
        self.fails('answers_closed','answer',self.creds(self.student,round=1,choice=0))
    def test_stale_round_revision_and_phase(self):
        self.fails('wrong_phase','control',self.creds(command='reveal',revision=0))
        self.control('start');self.fails('stale_state','control',self.creds(command='reveal',revision=0))
        self.fails('wrong_phase','control',self.creds(command='next',revision=1))
        self.control('reveal');self.control('next');self.fails('stale_round','answer',self.creds(self.student,round=1,choice=0))
    def test_six_rounds_explanations_and_export(self):
        self.control('start')
        for i,q in enumerate(self.app.lesson['rounds']):
            self.app.handle('answer',self.creds(self.student,round=i+1,choice=q.get('correct'),reason='จับได้ต่างจากกระตุ้นได้'))
            result=self.control('reveal');self.assertEqual(result['question']['id'],q['id']);self.assertEqual(result['experiment'],q['experiment'])
            student=self.app.handle('state',self.creds(self.student));self.assertTrue(student['mine']['feedback']['en']);self.assertTrue(student['mine']['feedback']['th'])
            if i<5:self.control('next')
        self.fails('wrong_phase','control',self.creds(command='next',revision=result['revision']))
        self.control('close');summary=self.app.handle('export',self.creds());self.assertEqual(len(summary['rounds']),6)
        self.assertNotIn('token',json.dumps(summary))
    def test_input_validation(self):
        self.control('start')
        for choice in [-1,3,True,'0',None]:self.fails('invalid_request','answer',self.creds(self.student,round=1,choice=choice))
        for reason in [None,[],'x'*501]:self.fails('invalid_request','answer',self.creds(self.student,round=1,choice=0,reason=reason))
        self.fails('stale_round','answer',self.creds(self.student,round=True,choice=0))
        for code in [[],"';DROP TABLE rooms;--"]:self.fails('invalid_request','join',{'code':code})
        self.fails('invalid_request','state',[])
    def test_late_join_and_restart(self):
        self.control('start');self.control('reveal');late=self.app.handle('join',{'code':self.teacher['code']});self.assertEqual(late['phase'],'revealed')
        restored=live.Classroom(self.app.database,self.key,lambda:self.clock[0]);self.assertEqual(restored.handle('state',self.creds(late))['role'],'student');self.assertEqual(restored.handle('state',self.creds())['role'],'teacher')
    def test_demonstration_validation_and_sync(self):
        self.control('start');self.control('reveal');demo={'a':1000,'b':100,'type':'full'};self.control('experiment',experiment=demo)
        self.assertEqual(self.app.handle('state',self.creds(self.student))['experiment'],demo)
        for invalid in [{'a':-1,'b':0,'type':'full'},{'a':float('nan'),'b':0,'type':'full'},{'a':1,'b':501,'type':'full'},{'a':True,'b':1,'type':'full'},{'a':1,'b':1,'type':'bad'}]:
            state=self.app.handle('state',self.creds());self.fails('invalid_request','control',self.creds(command='experiment',revision=state['revision'],experiment=invalid))
        self.control('next');self.assertIsNone(self.app.handle('state',self.creds(self.student))['experiment'])
    def test_concurrent_submissions(self):
        students=[self.app.handle('join',{'code':self.teacher['code']}) for _ in range(30)];self.control('start')
        with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:list(pool.map(lambda s:self.app.handle('answer',self.creds(s,round=1,choice=0)),students))
        self.assertEqual(self.app.handle('state',self.creds())['received'],30)
    def test_capacity_close_delete(self):
        for _ in range(live.MAX_LEARNERS-1):self.app.handle('join',{'code':self.teacher['code']})
        self.fails('room_full','join',{'code':self.teacher['code']});self.control('close');self.fails('room_closed','join',{'code':self.teacher['code']})
        self.control('delete');self.fails('room_missing','state',self.creds())
    def test_expiry(self):
        self.clock[0]+=live.ROOM_LIFETIME+1;self.fails('room_missing','state',self.creds());self.app.purge_expired()
        with sqlite3.connect(self.app.database) as db:self.assertEqual(db.execute('SELECT COUNT(*) FROM rooms').fetchone()[0],0)
    def test_poll_is_readonly(self):
        with sqlite3.connect(self.app.database) as db:before=db.execute('SELECT data FROM rooms').fetchone()[0]
        self.app.handle('state',self.creds(self.student))
        with sqlite3.connect(self.app.database) as db:self.assertEqual(db.execute('SELECT data FROM rooms').fetchone()[0],before)

class FakeConnection:
    def __init__(self,request):self.incoming,self.outgoing=io.BytesIO(request),io.BytesIO()
    def makefile(self,*_):return self.incoming
    def sendall(self,value):self.outgoing.write(value)

class HTTPTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.app=live.Classroom(Path(self.tmp.name)/'class.sqlite3','test-key-only');self.server=type('TestServer',(),{})()
        self.server.app,self.server.rates,self.server.rate_lock=self.app,defaultdict(deque),threading.Lock()
    def tearDown(self):self.tmp.cleanup()
    def request(self,path,body=None,method='POST',headers=None):
        raw=json.dumps(body).encode() if body is not None else b''
        fields={'Host':'localhost:8080','Content-Type':'application/json','Content-Length':str(len(raw)),'Connection':'close'};fields.update(headers or {})
        request=(f'{method} {path} HTTP/1.0\r\n'+''.join(f'{k}: {v}\r\n' for k,v in fields.items())+'\r\n').encode()+raw
        connection=FakeConnection(request);live.Handler(connection,('127.0.0.1',1234),self.server)
        head,content=connection.outgoing.getvalue().split(b'\r\n\r\n',1);return int(head.split(b' ')[1]),head,content
    def test_http_protocol_and_private_files(self):
        status,head,content=self.request('/api/classroom/create',{'teacherKey':'test-key-only'});self.assertEqual(status,200);room=json.loads(content)
        status,_,content=self.request('/api/classroom/state',{k:room[k] for k in ['code','token']});self.assertEqual(status,200);self.assertNotIn(room['token'].encode(),content);self.assertIn(b'no-store',head)
        for path in ['/src/classroom-lesson.json','/classroom_server.py','/analytics-config.php','/classroom.sqlite3','/../../etc/passwd']:self.assertEqual(self.request(path,method='GET')[0],404)
    def test_cross_origin_and_payloads(self):
        self.assertEqual(self.request('/api/classroom/create',{},headers={'Origin':'https://other.example'})[0],403)
        self.assertEqual(self.request('/api/classroom/create',{},headers={'Sec-Fetch-Site':'cross-site'})[0],403)
        self.assertEqual(self.request('/api/classroom/create',{},headers={'Content-Type':'text/plain'})[0],415)
        self.assertEqual(self.request('/api/classroom/create',{'padding':'x'*5000})[0],413)
        self.assertEqual(self.request('/api/classroom/create',{'teacherKey':'wrong'},headers={'Origin':'http://localhost:8080'})[0],401)
    def test_health_and_built_pages(self):
        self.assertEqual(self.request('/api/classroom/health',method='GET')[0],200)
        for path in ['/','/index.html','/classroom.html?room=ABC234']:
            status,head,content=self.request(path,method='GET');self.assertEqual(status,200);self.assertIn(b'text/html',head);self.assertIn(b'<!doctype html>',content.lower())

if __name__=='__main__':unittest.main(verbosity=2)
