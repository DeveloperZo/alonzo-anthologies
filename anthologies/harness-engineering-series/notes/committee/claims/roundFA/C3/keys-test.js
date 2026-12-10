const { chromium } = require('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/node_modules/playwright');
const {studioAuth}=require('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/qa/auth.js');
const o=process.argv[2];const base='http://127.0.0.1:4321',A=studioAuth(base);
(async()=>{const b=await chromium.launch({channel:'msedge'}).catch(()=>chromium.launch());const p=await b.newPage({viewport:{width:1280,height:800}});const out={};
await A.login(p,'/factory.html#still');await p.waitForTimeout(3500);
const dr=async()=>p.evaluate(()=>({open:document.querySelector('#drawer').classList.contains('open'),title:document.querySelector('#dt').textContent}));
await p.keyboard.press('1');await p.waitForTimeout(500);out.k1=await dr();
await p.keyboard.press('2');await p.waitForTimeout(500);out.k2=await dr();
await p.keyboard.press('3');await p.waitForTimeout(500);out.k3=await dr();
await p.keyboard.press('Escape');await p.waitForTimeout(400);out.esc=await dr();
await p.keyboard.press('e');await p.waitForTimeout(500);out.e=await dr();await p.screenshot({path:o+'/W16-evidence.png'});
await p.keyboard.press('Escape');await p.waitForTimeout(300);
const before=await p.evaluate(()=>M.other);await p.keyboard.press('o');await p.waitForTimeout(800);out.o={before,after:await p.evaluate(()=>M.other)};await p.keyboard.press('o');
await p.keyboard.press('1');await p.waitForTimeout(500);
const bx=await p.$eval('#cv',e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width}});
// click bare floor: right side of lane gap near top key area
await p.mouse.click(bx.x+bx.w-30,bx.y+30);await p.waitForTimeout(500);out.bareClick=await dr();
await p.keyboard.press('Escape');
// replay to now at 1 h/s
await p.click('#spd button:nth-child(3)').catch(()=>{});await p.click('#p-play');
for(let i=0;i<40;i++){await p.waitForTimeout(1500);const c=await p.$eval('#clock',e=>e.textContent);if(c==='now'){out.replayEnded='now after '+(i+1)*1.5+'s';break;}out.lastClock=c;}
out.plaque=await p.$eval('#plw',e=>e.textContent);out.nums=await p.$eval('#nums',e=>e.innerText.replace(/\s+/g,' '));
console.log(JSON.stringify(out,null,1));await b.close();})();
