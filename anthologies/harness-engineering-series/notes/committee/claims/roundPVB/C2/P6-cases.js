// P6/P8 adversary probe on the live Viewport (read-only: GETs + local UI state). Output only to this folder.
const fs=require('fs'),os=require('os'),path=require('path');const S='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(S,'.browsers');const {chromium}=require(path.join(S,'node_modules','playwright'));
const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();const OUT=__dirname;
(async()=>{const errs=[],b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
const p=await (await b.newContext({storageState:st,viewport:{width:1600,height:1000}})).newPage();p.on('console',m=>m.type()==='error'&&errs.push(m.text()));p.on('response',r=>r.status()>=400&&errs.push(r.status()+' '+r.url()));
await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(5000);const f=p.frames().find(x=>/layers\.html/.test(x.url()));
const snap=()=>f.evaluate(()=>({devs:Object.fromEntries(DEVS.map(d=>[d.id,{collapsed:el('dev-'+d.id).classList.contains('off'),chips:[...el('dev-'+d.id).querySelectorAll('.chip:not(.na)')].filter(c=>c.offsetParent).length,small:el('dev-'+d.id).querySelector('small').textContent}])),ydelta:el('ydelta').textContent,view:HS.view,whole:HS.whole,zoomText:el('hZoom').textContent,zoomHidden:el('hZoom').hidden,at:HS.at,day:HS.day}));
const R={};R.t_read=new Date().toISOString();R.live=await snap();
const day=(o)=>{const d=new Date(Date.now()-o*86400000);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const at=async(o,h,m)=>{const d=new Date(Date.now()-o*86400000);d.setHours(h,m,0,0);const dy=day(o);await f.evaluate(async([dy,t])=>{el('hDay').value=dy;await loadStrip(dy);setAt(t);},[dy,d.getTime()/1000]);await p.waitForTimeout(3000);return snap();};
R.dec8_2025=await at(1,20,25);R.dec8_1200=await at(1,12,0);R.dec8_2300=await at(1,23,0);R.today_0300=await at(0,3,0);
await p.screenshot({path:path.join(OUT,'P6-replay-today0300.png')});
// P8: strip defaults + toggle
await f.evaluate(()=>goLive());await p.waitForTimeout(1500);R.p8_live_default=await snap();
await f.evaluate(()=>el('hZoom').click());await p.waitForTimeout(500);R.p8_after_toggle=await snap();
await f.evaluate(()=>el('hZoom').click());await p.waitForTimeout(500);R.p8_toggle_back=await snap();
for(const [k,o] of [['p8_dec8_default',1],['p8_dec7_default',2]]){await f.evaluate(async(dy)=>{el('hDay').value=dy;await loadStrip(dy);},day(o));await p.waitForTimeout(800);R[k]=await snap();}
R.errs=errs;fs.writeFileSync(path.join(OUT,'P6-cases.json'),JSON.stringify(R,null,1));console.log(JSON.stringify(R,null,1));await b.close();})();
