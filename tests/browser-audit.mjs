import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const targets = await (await fetch('http://127.0.0.1:9333/json')).json();
const target = targets.find(t => t.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve,reject) => {ws.onopen=resolve;ws.onerror=reject;});
let serial=0;const pending=new Map();const errors=[];
ws.onmessage=event=>{const m=JSON.parse(event.data);if(m.id){const p=pending.get(m.id);if(p){clearTimeout(p.timer);pending.delete(m.id);m.error?p.reject(new Error(m.error.message)):p.resolve(m.result);}}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);};
function command(method,params={}){return new Promise((resolve,reject)=>{const id=++serial;const timer=setTimeout(()=>{pending.delete(id);reject(new Error('Timed out: '+method));},15000);pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}));});}
async function evaluate(expression){const r=await command('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function waitFor(expression){for(let i=0;i<60;i++){if(await evaluate(expression))return;await pause(100);}throw new Error('Not found: '+expression);}
async function navigate(path){await command('Page.navigate',{url:'http://localhost:5173'+path});await waitFor("document.querySelector('h1') && !document.body.innerText.includes('Loading page')");await pause(350);}
async function screenshot(name){await fs.mkdir('test-results',{recursive:true});const r=await command('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await fs.writeFile('test-results/'+name+'.png',Buffer.from(r.data,'base64'));}
async function click(text){const found=await evaluate("(()=>{const e=[...document.querySelectorAll('main button,main a')].find(e=>e.textContent.trim().includes("+JSON.stringify(text)+") && e.getClientRects().length);if(!e)return false;e.click();return true;})()");assert.ok(found,'Control exists: '+text);await pause(180);}
async function input(label,value){const found=await evaluate("(()=>{const l=[...document.querySelectorAll('label')].find(l=>l.textContent.includes("+JSON.stringify(label)+"));const e=l?.querySelector('input,textarea');if(!e)return false;const setter=Object.getOwnPropertyDescriptor(e.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype,'value').set;setter.call(e,"+JSON.stringify(value)+");e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return true;})()");assert.ok(found,'Input exists: '+label);}
await command('Page.enable');await command('Runtime.enable');
await command('Emulation.setDeviceMetricsOverride',{width:1440,height:1050,deviceScaleFactor:1,mobile:false});
await command('Emulation.setDeviceMetricsOverride',{width:1200,height:675,deviceScaleFactor:1,mobile:false});
for(const path of ['/','/features','/about','/faq','/privacy-policy','/terms-of-service','/login','/register']){
 await navigate(path);
 assert.equal(await evaluate("getComputedStyle(document.querySelector('.public-shell')).backgroundColor"),'rgb(248, 250, 252)');
 await screenshot('public-'+(path.slice(1)||'home'));
}
await navigate('/faq');await click('Can I upload my own PDF study notes?');await waitFor("document.body.innerText.includes('15 MB')");
await navigate('/');await evaluate("(()=>{const e=document.querySelector('.landing-signin input');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'student@example.com');e.dispatchEvent(new Event('input',{bubbles:true}));})()");await pause(100);
assert.equal(await evaluate("document.querySelectorAll('.feature-tags a,.feature-tags button').length"),0);
assert.equal(await evaluate("document.querySelector('.landing-signin button').disabled"),true);
await click('Get early access');assert.equal(await evaluate('location.pathname'),'/');
await evaluate("document.querySelector('.join-agreement input').click()");await pause(100);
assert.equal(await evaluate("document.querySelector('.landing-signin button').disabled"),false);
await click('Get early access');
await waitFor("location.pathname==='/register' && document.querySelector('input[type=email]')?.value==='student@example.com'");
await command('Emulation.setDeviceMetricsOverride',{width:1440,height:1050,deviceScaleFactor:1,mobile:false});
await navigate('/');assert.match(await evaluate('document.body.innerText'),/Practice with purpose/);await screenshot('landing-desktop');
await navigate('/nursing-dosage-calculator');
await input('Exercise dose (mg)','500');await input('Tablet strength','250');await click('Explain calculation');await waitFor("document.body.innerText.includes('2 tablets')");await screenshot('dosage-desktop');
await click('Weight-based dosage');await input('Fictional weight','24');await input('Per-dose','30');await click('Explain calculation');assert.match(await evaluate('document.body.innerText'),/720 mg\/dose/);
await evaluate("(()=>{const s=[...document.querySelectorAll('select')].find(s=>s.closest('label')?.textContent.includes('Exercise dose basis'));s.value='day';s.dispatchEvent(new Event('change',{bubbles:true}));})()");await pause(100);
await input('Fictional weight','24');await input('Daily exercise','30');await input('Doses per day','3');await click('Explain calculation');await waitFor("document.body.innerText.includes('240 mg/dose')");
await click('Practice');await input('Your answer','100');await click('Check answer');await waitFor("document.body.innerText.includes('Correct -')");
await navigate('/nursing-care-plan/laboratory-values');await screenshot('laboratory-desktop');
for(const path of ['/dashboard','/profile','/quiz','/case-studies','/nursing-care-plan','/read-documents','/smart-notes','/nurseon-ai','/anatomy-lab','/surgical-skills','/mock-board-exam']){
  await navigate(path);assert.ok(await evaluate("document.querySelector('h1')?.textContent.trim()"),path+' has a page heading');
  assert.equal(await evaluate("document.body.innerText.includes('Unexpected Application Error')"),false,path+' renders');
}
await command('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
for(const path of ['/','/features','/about','/faq','/login','/register','/dashboard','/profile','/quiz','/case-studies','/nursing-care-plan','/read-documents','/smart-notes','/nurseon-ai','/anatomy-lab','/surgical-skills','/mock-board-exam','/nursing-dosage-calculator','/nursing-care-plan/laboratory-values']){
  await navigate(path);const widths=await evaluate('({scroll:document.documentElement.scrollWidth,viewport:innerWidth})');assert.ok(widths.scroll<=widths.viewport+2,path+' mobile overflow: '+JSON.stringify(widths));
}
await navigate('/nursing-dosage-calculator');await screenshot('dosage-mobile');
await navigate('/');await screenshot('landing-mobile');
assert.deepEqual(errors,[],'No uncaught browser exceptions');
await fs.writeFile('test-results/browser-summary.json',JSON.stringify({passed:true,coverage:'Public and unavailable states on all routes; desktop/mobile layout; dosage interactions',errors},null,2));
console.log('PASS: route rendering, mobile overflow checks, dosage interactions, no uncaught browser exceptions.');
ws.close();

