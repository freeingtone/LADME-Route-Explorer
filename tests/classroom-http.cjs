// Real HTTP lifecycle + concurrent phones. No browser required.
const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path'),crypto=require('crypto'),assert=require('assert');
const root=path.resolve(__dirname,'..'),data=fs.mkdtempSync(path.join(os.tmpdir(),'ladme-http-'));
const key=crypto.randomBytes(18).toString('hex'),port=process.env.CLASSROOM_TEST_PORT||'18781',base='http://127.0.0.1:'+port;
const server=spawn('python3',[path.join(root,'classroom_server.py'),'--port',port,'--data-dir',data],{env:{...process.env,CLASSROOM_TEACHER_KEY:key},stdio:['ignore','pipe','pipe']});
let serverError='';server.stderr.on('data',v=>serverError+=v.toString());
async function api(action,body,expected=200){const response=await fetch(base+'/api/classroom/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});assert.equal(response.status,expected,action);return response.json()}
const creds=(who,extra={})=>({code:who.code,token:who.token,...extra});
(async()=>{
 for(let i=0;i<100;i++){
  if(server.exitCode!==null)throw Error('Server startup failed: '+serverError);
  try{if((await fetch(base+'/api/classroom/health')).ok)break}catch{}
  if(i===99)throw Error('Server did not become ready');await new Promise(r=>setTimeout(r,50));
 }
 await api('create',{teacherKey:'incorrect'},401);
 const teacher=await api('create',{teacherKey:key});const students=await Promise.all(Array.from({length:60},()=>api('join',{code:teacher.code})));
 assert.equal(new Set(students.map(s=>s.label)).size,60);
 let current=await api('control',creds(teacher,{command:'start',revision:0}));
 await Promise.all(students.map((s,i)=>api('answer',creds(s,{round:1,choice:i%2,reason:'A prediction'}))));
 current=await api('state',creds(teacher));assert.equal(current.received,60);assert.deepEqual(current.counts,[30,30]);
 const privateView=await api('state',creds(students[0]));assert(!('counts'in privateView));assert(!('explanations'in privateView));assert(!('reveal'in privateView.question));
 await api('control',creds(students[0],{command:'reveal',revision:current.revision}),403);
 await api('control',creds(teacher,{command:'reveal',revision:current.revision}));
 const revealed=await api('state',creds(students[1]));assert.deepEqual(revealed.counts,[30,30]);assert(revealed.mine.feedback.th);
 await api('answer',creds(students[0],{round:1,choice:0}),409);
 const cross=await fetch(base+'/api/classroom/create',{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://other.example'},body:JSON.stringify({teacherKey:key})});assert.equal(cross.status,403);
 for(const privatePath of ['/classroom_server.py','/src/classroom-lesson.json','/analytics-config.php'])assert.equal((await fetch(base+privatePath)).status,404);
 const summary=await api('export',creds(teacher));assert.equal(summary.rounds[0].answers.length,60);assert(!JSON.stringify(summary).includes(teacher.token));
 console.log('PASS: real HTTP server startup, 60 concurrent student joins/submissions, exact 30/30 tally, teacher-only controls, reveal feedback, submission lock, cross-origin rejection, private-file denial and export. No browser/phone load test claimed.');
})().catch(error=>{console.error(error);process.exitCode=1}).finally(async()=>{if(server.exitCode===null){server.kill();await new Promise(r=>server.once('close',r));}fs.rmSync(data,{recursive:true,force:true})});
