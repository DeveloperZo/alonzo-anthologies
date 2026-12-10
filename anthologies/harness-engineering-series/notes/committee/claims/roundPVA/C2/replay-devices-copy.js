const fs=require('fs'),os=require('os'),path=require('path');process.env.PLAYWRIGHT_BROWSERS_PATH='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/.browsers';
const {chromium}=require('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/node_modules/playwright');const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
(async()=>{const errs=[],b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
const p=await (await b.newContext({storageState:st,viewport:{width:1600,height:1000}})).newPage();p.on('console',m=>m.type()==='error'&&errs.push(m.text()));p.on('response',r=>r.status()>=400&&errs.push(r.status()+' '+r.url()));
await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(4000);const f=p.frames().find(x=>/layers\.html/.test(x.url()));
const d=new Date(Date.now()-86400000);d.setHours(20,25,0,0);const day=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
await f.evaluate(async([day,t])=>{el('hDay').value=day;await loadStrip(day);setAt(t);},[day,d.getTime()/1000]);await p.waitForTimeout(2500);
const o=await f.evaluate(()=>Object.fromEntries(DEVS.map(d=>[d.id,{collapsed:el('dev-'+d.id).classList.contains('off'),visibleChips:[...el('dev-'+d.id).querySelectorAll('.chip:not(.na)')].filter(c=>c.offsetParent).length,small:el('dev-'+d.id).querySelector('small').textContent}])));
o.costLines=await f.evaluate(()=>[...document.querySelectorAll('#bPrem .cl')].map(x=>x.innerText.replace(/\s+/g,' ')));o.errs=errs;
await p.screenshot({path:'F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/notes/committee/claims/roundPVA/C2/P6-vp-replay-devices.png'});console.log(JSON.stringify(o,null,1));await b.close();})();

