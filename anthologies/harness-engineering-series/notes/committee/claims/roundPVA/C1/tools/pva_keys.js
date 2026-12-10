// read-only keyboard probe on live Viewport (UI only, no POST). key never printed.
const fs=require('fs'),os=require('os'),path=require('path');
const S='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
process.env.PLAYWRIGHT_BROWSERS_PATH=S+'/.browsers';const {chromium}=require(S+'/node_modules/playwright');
const key=fs.readFileSync(path.join(os.homedir(),'.studio','secrets','studio-key-4321'),'utf8').trim();
(async()=>{
 const b=await chromium.launch();const c=await b.newContext({viewport:{width:1280,height:800}});
 await c.addCookies([{name:'studio_k',value:key,domain:'127.0.0.1',path:'/'}]);
 const p=await c.newPage();await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(4000);
 const f=p.frames().find(x=>/layers\.html/.test(x.url()));const o={time:new Date().toISOString()};
 const st=()=>f.evaluate(()=>({mode:S.mode,playing:HS.playing,at:HS.at,infoOpen:!document.getElementById('info').hidden,clock:document.getElementById('hClock').textContent}));
 // Home/End on strip in live
 await f.focus('#strip');o.live0=await st();
 await p.keyboard.press('Home');await p.waitForTimeout(600);o.afterHome=await st();
 await p.keyboard.press('End');await p.waitForTimeout(600);o.afterEnd=await st();
 await p.keyboard.press('l');await p.waitForTimeout(400);
 // route + result Enter in live
 const ids=await f.evaluate(()=>[...document.querySelectorAll('.prov[id],.card.res[id],#rt-home')].map(e=>e.id));o.ids=ids;
 o.enter={};for(const id of ids){await f.focus('#'+id);await p.keyboard.press('Enter');await p.waitForTimeout(250);o.enter[id]=(await st()).infoOpen;await p.keyboard.press('Escape');await p.waitForTimeout(150);o.enter[id+'_afterEsc']=(await st()).infoOpen;}
 // simulated mode
 await f.click('#modeSim');await p.waitForTimeout(800);o.sim0=await st();
 const sid=await f.evaluate(()=>{const e=document.querySelector('.chip[id]:not(.na)');return e&&e.id});o.simChip=sid;
 await f.focus('#'+sid);await p.keyboard.press('Enter');await p.waitForTimeout(300);o.simEnter=await st();await p.keyboard.press('Escape');await p.waitForTimeout(200);
 await f.focus('#'+sid);await p.keyboard.press('Space');await p.waitForTimeout(400);o.simSpace=await st();
 await p.keyboard.press('l');await p.waitForTimeout(300);o.simL=await st();
 await f.focus('#strip');await p.keyboard.press('ArrowLeft');await p.waitForTimeout(300);o.simArrow=await st();
 await p.screenshot({path:process.argv[2]});
 console.log(JSON.stringify(o,null,1));await b.close();})();
