// Optional real-browser pass. Requires Playwright and a working local browser/network.
// Run from project root: node tests/classroom-browser.cjs
const {chromium}=require('playwright'),{spawn}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path'),crypto=require('crypto'),assert=require('assert');
const root=path.resolve(__dirname,'..'),data=fs.mkdtempSync(path.join(os.tmpdir(),'ladme-browser-'));
const key=crypto.randomBytes(18).toString('hex'),port=process.env.CLASSROOM_TEST_PORT||'18780',base='http://127.0.0.1:'+port;
const server=spawn('python3',[path.join(root,'classroom_server.py'),'--port',port,'--data-dir',data],{env:{...process.env,CLASSROOM_TEACHER_KEY:key},stdio:['ignore','pipe','pipe']});
let browser,serverError='';server.stderr.on('data',value=>serverError+=value.toString());
(async()=>{
 for(let i=0;i<100;i++){
  if(server.exitCode!==null)throw Error('Classroom server could not start: '+serverError);
  try{const r=await fetch(base+'/api/classroom/health');if(r.ok)break}catch{}
  if(i===99)throw Error('Classroom server did not become ready');await new Promise(r=>setTimeout(r,100));
 }
 const executable=process.env.CHROMIUM_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined);
 browser=await chromium.launch({executablePath:executable,args:['--no-sandbox']});
 const errors=[],teacher=await browser.newPage(),student=await browser.newPage();
 for(const page of [teacher,student])page.on('pageerror',error=>errors.push(error.message));
 await teacher.goto(base+'/classroom.html');await teacher.locator('summary').filter({hasText:'Teacher controls'}).click();await teacher.locator('#clKey').fill(key);await teacher.locator('#clCreateForm button').click();await teacher.locator('#clRoom').waitFor({state:'visible'});
 const code=await teacher.locator('#clRoomCode').innerText();await student.goto(base+'/classroom.html?room='+code);await student.locator('#clJoinForm button').click();await student.locator('#clRoom').waitFor({state:'visible'});
 await teacher.locator('#clStart').click();await student.locator('#clChoices input').first().waitFor();await student.locator('#clChoices input').first().check();await student.locator('#clReason').fill('Binding and activation can differ.');await student.locator('#clSubmit').click();
 await teacher.waitForFunction(()=>document.getElementById('clReceived').textContent.includes('1 / 1'));await teacher.locator('#clRevealButton').click();await student.waitForFunction(()=>document.getElementById('clResponse').textContent.includes('50.0%'));
 const out=path.join(__dirname,'browser-artifacts');fs.mkdirSync(out,{recursive:true});
 for(const width of [320,390,1360])for(const language of ['English','Thai']){
  for(const [name,page] of [['teacher',teacher],['student',student]]){
   await page.setViewportSize({width,height:850});await page.locator('#cl'+language).click();
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${name} ${language} horizontal scroll at ${width}`);
   await page.screenshot({path:path.join(out,`classroom-${name}-${language}-${width}.png`),fullPage:true});
  }
 }
 await student.emulateMedia({reducedMotion:'reduce'});assert(await student.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches));
 await student.locator('#clEnglish').focus();await student.keyboard.press('Tab');assert.equal(await student.evaluate(()=>document.activeElement.id),'clThai');
 const explorer=await browser.newPage();explorer.on('pageerror',error=>errors.push(error.message));await explorer.goto(base+'/index.html');
 for(const width of [320,390,1360])for(const language of ['English','Thai']){
  await explorer.setViewportSize({width,height:850});await explorer.locator('#language'+language).click();
  for(const tab of ['anatomy','journey','pharmacology','simulation']){
   await explorer.locator('#tab-'+tab).click();assert(await explorer.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${tab} ${language} overflow at ${width}`);
   await explorer.screenshot({path:path.join(out,`${tab}-${language}-${width}.png`),fullPage:true});
  }
 }
 assert.deepEqual(errors,[]);console.log('PASS: real-browser teacher/student join, answer/reveal, 320/390/1360 screenshots in EN/TH, overflow, page errors, reduced motion and basic keyboard focus. Manual screen-reader/phone checks still pending.');
})().catch(error=>{console.error(error.message);process.exitCode=1}).finally(async()=>{if(browser)await browser.close();if(server.exitCode===null){server.kill();await new Promise(r=>server.once('close',r));}fs.rmSync(data,{recursive:true,force:true})});
