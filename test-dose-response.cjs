const fs=require('fs'),vm=require('vm'),assert=require('assert');const html=fs.readFileSync(__dirname+'/index.html','utf8'),src=fs.readFileSync(__dirname+'/src/app.js','utf8');
class El{constructor(){this.value='';this.checked=false;this.style={};this.dataset={};this.attrs={};this.classList={toggle(){},add(){},remove(){}};this.children=[];this.open=false;this.textContent='';this.innerHTML='';}setAttribute(k,v){this.attrs[k]=v}getAttribute(k){return this.attrs[k]}focus(){doc.activeElement=this}addEventListener(){}appendChild(v){this.children.push(v)}append(...v){this.children.push(...v)}replaceChildren(...v){this.children=v}querySelector(){return new El}querySelectorAll(){return []}getPointAtLength(){return {x:0,y:0}}getTotalLength(){return 100}}
const els={};for(const m of html.matchAll(/<[^>]*\bid="([^"]+)"[^>]*>/g)){let e=els[m[1]]=new El;const val=m[0].match(/\bvalue="([^"]*)"/);if(val)e.value=val[1];e.checked=/\bchecked\b/.test(m[0]);}
Object.assign(els.drug,{value:'paracetamol'});Object.assign(els.libModel,{value:'first'});Object.assign(els.speed,{value:'1'});Object.assign(els.route,{value:'oral'});
const stageEls=Array.from({length:5},()=>new El),nodeEls=Array.from({length:7},()=>new El);
const doc={getElementById:id=>els[id]||(els[id]=new El),querySelectorAll:s=>s==='.stage'?stageEls:s==='.node'?nodeEls:[],querySelector:()=>new El,createElement:()=>new El,createElementNS:()=>new El,addEventListener(){},body:new El};
const ctx={document:doc,window:{addEventListener(){}},matchMedia:()=>({matches:false}),requestAnimationFrame(){},setInterval(){},setTimeout(){},console,Date,Math};vm.createContext(ctx);vm.runInContext(src,ctx);const run=s=>vm.runInContext(s,ctx);


const before=run('JSON.stringify({time,playing,currentRoute,p:params(),plan:doseTimes(),data})');
assert.equal(run('doseEffect(0)'),0);assert.equal(run('doseEffect(50)'),50);assert.equal(run('doseEffect(150)'),75);
els.doseScale.value='1';run('setSimulationTime(0);renderDoseResponse()');assert(els.doseResult.textContent.includes('zero response'));
run('setSimulationTime(3)');els.doseScale.value='2';run('renderDoseResponse()');const blood=run('data[300][2]');assert(els.doseResult.textContent.includes((blood*2).toFixed(1)));assert(els.doseResult.textContent.includes((100*blood*2/(50+blood*2)).toFixed(1)));assert(els.doseResponseChart.innerHTML.includes('<circle'));
const saved=run('JSON.stringify({time,playing,currentRoute,p:params(),plan:doseTimes(),data})');els.doseScale.value='3';run('renderDoseResponse()');assert.equal(run('JSON.stringify({time,playing,currentRoute,p:params(),plan:doseTimes(),data})'),saved);
console.log('PASS dose–response: zero, half maximum, saturation, time-linked blood scaling, graph point and unchanged PK state.');

assert.equal(run('unwantedEffect(0)'),0);assert.equal(run('unwantedEffect(150)'),50);assert(run('unwantedEffect(300)')>run('unwantedEffect(150)'));
assert(els.sideResult.textContent.includes('Unwanted effect:'));assert(els.doseResponseChart.innerHTML.includes('stroke-dasharray'));assert(els.doseResponseChart.innerHTML.includes('<rect'));
console.log('PASS unwanted-effect curve: zero, half-maximum, increasing response, dashed curve and square marker.');
