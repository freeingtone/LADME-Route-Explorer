"""Test-only JSON-lines bridge to the real application; never starts a socket."""
import json
from pathlib import Path
import sys
import tempfile
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from classroom_server import Classroom, APIError
with tempfile.TemporaryDirectory() as tmp:
    app=Classroom(Path(tmp)/'test.sqlite3','classroom-test-key')
    for line in sys.stdin:
        request=json.loads(line)
        try:
            result=app.handle(request['action'],request['body']);status=200
        except APIError as error:
            result={'error':error.code};status=error.status
        print(json.dumps({'id':request['id'],'status':status,'body':result}),flush=True)
