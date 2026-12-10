const fs=require('fs'),os=require('os'),path=require('path');const S='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';process.env.PLAYWRIGHT_BROWSERS_PATH=S+'/.browsers';
const {chromium}=require(S+'/node_modules/playwright');const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
(async()=>{const b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
const p=await (await b.newContext({storageState:st,viewport:{width:1600,height:1000}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(6000);const f=p.frames().find(x=>/layers\.html/.test(x.url()));const o={};
const devs=()=>f.evaluate(()=>Object.fromEntries(DEVS.map(d=>[d.id,{off:el('dev-'+d.id).classList.contains('off'),vis:[...el('dev-'+d.id).querySelectorAll('.chip:not(.na)')].filter(c=>c.offsetParent).length,small:el('dev-'+d.id).querySelector('small').textContent,h:Math.round(el('dev-'+d.id).getBoundingClientRect().height)}])));
o.live_devices=await devs();o.live_ydelta=await f.evaluate(()=>el('ydelta').innerText);
// P6 replay at several moments
o.replay=[];
const at=async(day,hm)=>{const d=new Date(day+'T00:00:00');const [h,m]=hm.split(':').map(Number);d.setHours(h,m,0,0);await f.evaluate(async([day,t])=>{el('hDay').value=day;await loadStrip(day);setAt(t);},[day,d.getTime()/1000]);await p.waitForTimeout(3500);return {day,hm,devices:await devs(),ydelta:await f.evaluate(()=>el('ydelta').innerText),clock:await f.textContent('#hClock')};};
for(const [d,h] of [['2026-12-08','20:25'],['2026-12-08','03:00'],['2026-12-09','00:05'],['2026-12-08','12:00'],['2026-12-07','12:00'],['2026-12-06','12:00']])o.replay.push(await at(d,h));
// P8: day strip default span + Whole day toggle
await f.evaluate(async()=>{el('hDay').value='2026-12-08';await loadStrip('2026-12-08');});await p.waitForTimeout(1500);
const view=()=>f.evaluate(()=>({whole:HS.whole,viewOf:viewOf(HS.strip),btn:el('hZoom').textContent,minutes:HS.strip.minutes,cov:HS.strip.coverage.map(s=>[s.kind,s.from,s.to]).slice(0,6)}));
o.d8_default=await view();await f.click('#hZoom');await p.waitForTimeout(500);o.d8_whole=await view();await f.click('#hZoom');await p.waitForTimeout(300);o.d8_back=await view();
for(const day of ['2026-12-07','2026-12-06','2026-12-09']){await f.evaluate(async d=>{el('hDay').value=d;await loadStrip(d);},day);await p.waitForTimeout(1200);o['view_'+day]=await view();}
o.errs=errs;console.log(JSON.stringify(o,null,1));await b.close();})();
