// Client DOM-logic + real Python backend integration, without browser/network sockets.
const fs=require('fs'),vm=require('vm'),assert=require('assert'),{spawn}=require('child_process'),readline=require('readline');
const html=fs.readFileSync(__dirname+'/classroom.html','utf8'),src=fs.readFileSync(__dirname+'/src/classroom.js','utf8');
const bridge=spawn('python3',[__dirname+'/tests/classroom_bridge.py'],{stdio:['pipe','pipe','inherit']});
let requestId=0;const pending=new Map();
readline.createInterface({input:bridge.stdout}).on('line',line=>{const result=JSON.parse(line);const resolve=pending.get(result.id);pending.delete(result.id);resolve(result)});
function rpc(action,body){return new Promise(resolve=>{const id=++requestId;pending.set(id,resolve);bridge.stdin.write(JSON.stringify({id,action,body})+'\n')})}
class Element{
 constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.attrs={};this.dataset={};this.style={};this.value='';this.hidden=false;this.checked=false;this.events={};this._text='';const classes=new Set();this.classList={toggle(k,v){v?classes.add(k):classes.delete(k)}}}
 set textContent(t){this._text=String(t);this.children=[]}get textContent(){return this.children.length?this.children.map(c=>c.textContent).join(''):this._text}
 setAttribute(k,v){this.attrs[k]=String(v)}getAttribute(k){return this.attrs[k]}
 append(...items){for(const item of items){if(item.tagName==='FRAGMENT')this.append(...item.children);else this.children.push(item)}}
 replaceChildren(...items){this.children=[];this._text='';this.append(...items)}
 querySelectorAll(selector){const out=[];for(const child of this.children){if(selector==='span'&&child.tagName==='SPAN'||selector==='input:checked'&&child.tagName==='INPUT'&&child.checked)out.push(child);out.push(...child.querySelectorAll(selector))}return out}
 querySelector(s){return this.querySelectorAll(s)[0]||null}addEventListener(k,fn){this.events[k]=fn}focus(){this.focused=true}select(){}click(){}
}
function client(storage=new Map(),room='',origin='http://classroom.test:8080'){
 const nodes={},texts=[];
 for(const m of html.matchAll(/<([a-z][a-z0-9]*)([^>]*)>/gi)){
  const id=m[2].match(/\bid="([^"]+)"/),key=m[2].match(/\bdata-cl="([^"]+)"/);if(!id&&!key)continue;
  const node=new Element(m[1]);node.hidden=/\bhidden\b/.test(m[2]);if(id)nodes[id[1]]=node;
  if(key){node.dataset.cl=key[1];node.textContent=html.slice(m.index+m[0].length).split('<')[0];texts.push(node)}
 }
 const doc={getElementById:id=>{assert(nodes[id],id);return nodes[id]},querySelectorAll:()=>texts,createElement:tag=>new Element(tag),createDocumentFragment:()=>new Element('fragment'),documentElement:{lang:'en'},addEventListener(){},hidden:false};
 const ctx={document:doc,location:new URL(origin+'/classroom.html'+(room?'?room='+room:'')),sessionStorage:{setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)||null,removeItem:k=>storage.delete(k)},URL,Blob,AbortController,confirm:()=>true,navigator:{clipboard:{writeText:async()=>{}}},console,
 fetch:async(url,options)=>{assert(url.startsWith('api/classroom/'));assert.equal(options.credentials,'omit');const r=await rpc(url.split('/').at(-1),JSON.parse(options.body));return {ok:r.status===200,json:async()=>r.body}},
 setTimeout(fn,ms){if(ms===1500||ms===5000)ctx.poll=fn;if(ms===300||ms===250)ctx.sendDemo=fn;return fn},clearTimeout(){}};
 vm.createContext(ctx);vm.runInContext(src,ctx);return {nodes,ctx,storage,texts,run:s=>vm.runInContext(s,ctx)};
}
async function settled(){for(let i=0;i<100;i++){await new Promise(r=>setTimeout(r,2));if(!pending.size){await new Promise(r=>setImmediate(r));return}}throw Error('Bridge did not settle')}
const submit=form=>form.onsubmit({preventDefault(){}});
(async()=>{
 const localTeacher=client(new Map(),'','http://localhost:8080');localTeacher.nodes.clKey.value='classroom-test-key';await submit(localTeacher.nodes.clCreateForm);assert(localTeacher.nodes.clCopy.disabled);localTeacher.nodes.clStudentAddress.value='http://192.168.1.10:8080';localTeacher.nodes.clSetAddress.onclick();assert(!localTeacher.nodes.clCopy.disabled);assert(localTeacher.nodes.clJoinUrl.value.startsWith('http://192.168.1.10:8080/classroom.html?room='));
 const teacher=client();teacher.nodes.clKey.value='classroom-test-key';await submit(teacher.nodes.clCreateForm);
 const code=teacher.nodes.clRoomCode.textContent;assert.match(code,/^[A-HJ-NP-Z2-9]{6}$/);assert(teacher.nodes.clKey.value==='');assert(!teacher.nodes.clRoom.hidden);
 const student=client(new Map(),code);await submit(student.nodes.clJoinForm);assert(student.nodes.clRole.textContent.startsWith('LEARNER'));assert(student.nodes.clResults.hidden);
 await teacher.nodes.clStart.onclick();await student.ctx.poll();
 // Thai toggle preserves the draft answer and chosen native radio.
 const choices=student.nodes.clChoices.children;choices[0].children[0].checked=true;student.nodes.clReason.value='Binding can activate';student.nodes.clThai.onclick();
 assert.equal(student.ctx.document.documentElement.lang,'th');assert.equal(student.nodes.clReason.value,'Binding can activate');assert(choices[0].children[0].checked);
 await submit(student.nodes.clAnswerForm);await teacher.ctx.poll();assert(teacher.nodes.clReceived.textContent.includes('1 / 1'));assert(student.nodes.clResults.hidden);
 await teacher.nodes.clRevealButton.onclick();await student.ctx.poll();assert(student.nodes.clAnswerForm.hidden);assert(!student.nodes.clReveal.hidden);assert(!student.nodes.clResults.hidden);assert(student.nodes.clResponse.textContent.includes('50.0%'));
 // Independent saved device resumes without joining a second time.
 const resumed=client(student.storage,code);await settled();assert(!resumed.nodes.clRoom.hidden);assert(resumed.nodes.clJoined.textContent.includes('1'));
 for(const [id,expected] of [['partial','20.0%'],['alone','0.0%'],['blocked','25.0%'],['rescue','87.0%']]){
  await teacher.nodes.clNext.onclick();await student.ctx.poll();assert(student.nodes.clDemo.hidden);await teacher.nodes.clRevealButton.onclick();await student.ctx.poll();assert(student.nodes.clResponse.textContent.includes(expected),id);
  if(id==='partial'){assert(!student.nodes.clCeilingMarker.hidden);assert(student.nodes.clOccupancy.textContent.includes('50.0%'))}
  if(id==='blocked'){assert(student.nodes.clOccupancy.textContent.includes('25.0%'));assert(student.nodes.clOccupancy.textContent.includes('50.0%'))}
 }
 // Shared teacher slider values propagate using the real backend.
 teacher.nodes.clA.value='50';teacher.nodes.clB.value='100';teacher.nodes.clType.value='full';teacher.nodes.clA.events.input();await teacher.ctx.sendDemo();await student.ctx.poll();assert(student.nodes.clResponse.textContent.includes('25.0%'));
 await teacher.nodes.clNext.onclick();await student.ctx.poll();assert(student.nodes.clChoiceGroup.hidden);student.nodes.clReason.value='จับได้ไม่ได้แปลว่ากระตุ้นได้';await submit(student.nodes.clAnswerForm);await teacher.nodes.clRevealButton.onclick();await student.ctx.poll();assert(!student.nodes.clPersonalFeedback.hidden);
 await teacher.nodes.clClose.onclick();await student.ctx.poll();assert(!student.nodes.clClosed.hidden);assert(student.nodes.clSubmit.hidden||student.nodes.clAnswerForm.hidden);
 for(const item of teacher.texts)assert(teacher.run('CLASSROOM_THAI')[item.dataset.cl],`Missing Thai: ${item.dataset.cl}`);
 const stateFn=teacher.run('classroomReceptorState');assert.equal(stateFn(50,0,'partial').response,20);assert.equal(stateFn(50,100,'full').response,25);assert.equal(stateFn(0,50,'full').response,0);
 console.log('PASS: teacher + student + resumed device through real SQLite application; six rounds, reveal privacy, Thai draft preservation, exact response fixtures, shared sliders, reflection and close. DOM adapter, not visual/browser verification.');
})().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>bridge.stdin.end());
