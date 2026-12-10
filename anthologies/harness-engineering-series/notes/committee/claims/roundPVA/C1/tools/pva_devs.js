// read-only: Live device collapse + replay Dec 8 20:25 device collapse + vs-yesterday line. UI only.
const fs=require('fs'),os=require('os'),path=require('path');
const S='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
process.env.PLAYWRIGHT_BROWSERS_PATH=S+'/.browsers';const {chromium}=require(S+'/node_modules/playwright');
const key=fs.readFileSync(path.join(os.homedir(),'.studio','secrets','studio-key-4321'),'utf8').trim();
(async()=>{
 const b=await chromium.launch();const c=await b.newContext({viewport:{width:1600,height:1000}});
 await c.addCookies([{name:'studio_k',value:key,domain:'127.0.0.1',path:'/'}]);
 const p=await c.newPage();const errs=[];p.on('console',m=>m.type()==='error'&&errs.push(m.text()));p.on('response',r=>r.status()>=400&&errs.push(r.status()+' '+r.url()));
 await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(4000);const f=p.frames().find(x=>/layers\.html/.test(x.url()));
 const snap=()=>f.evaluate(()=>({t:new Date().toISOString(),devs:Object.fromEntries(DEVS.map(d=>[d.id,{collapsed:el('dev-'+d.id).classList.contains('off'),visibleChips:[...el('dev-'+d.id).querySelectorAll('.chip:not(.na)')].filter(c=>c.offsetParent).length,small:el('dev-'+d.id).querySelector('small').textContent,text:el('dev-'+d.id).innerText.replace(/\s+/g,' ').slice(0,160)}])),ydelta:el('ydelta').innerText,hClock:el('hClock').textContent}));
 const o={live:await snap()};await p.screenshot({path:process.argv[2]+'-live.png'});
 const d=new Date(Date.now()-86400000);d.setHours(20,25,0,0);const day=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;o.day=day;
 await f.evaluate(async([day,t])=>{el('hDay').value=day;await loadStrip(day);setAt(t);},[day,d.getTime()/1000]);await p.waitForTimeout(3000);
 o.replay=await snap();await p.screenshot({path:process.argv[2]+'-replay.png'});o.errs=errs;
 console.log(JSON.stringify(o,null,1));await b.close();})();
