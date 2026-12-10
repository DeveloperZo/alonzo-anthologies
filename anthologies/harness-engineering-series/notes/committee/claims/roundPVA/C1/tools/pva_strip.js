// read-only: strip view range default vs Whole day, for today and each listed day
const fs=require('fs'),os=require('os'),path=require('path');
const S='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
process.env.PLAYWRIGHT_BROWSERS_PATH=S+'/.browsers';const {chromium}=require(S+'/node_modules/playwright');
const key=fs.readFileSync(path.join(os.homedir(),'.studio','secrets','studio-key-4321'),'utf8').trim();
(async()=>{
 const b=await chromium.launch();const c=await b.newContext({viewport:{width:1280,height:900}});
 await c.addCookies([{name:'studio_k',value:key,domain:'127.0.0.1',path:'/'}]);
 const p=await c.newPage();await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(4000);const f=p.frames().find(x=>/layers\.html/.test(x.url()));
 const o={time:new Date().toISOString(),days:[...(await f.evaluate(()=>[...el('hDay').options].map(x=>x.value)))]};
 o.res={};
 for(const day of o.days){
  await f.evaluate(async d=>{HS.whole=false;el('hDay').value=d;await loadStrip(d);drawStrip();},day);await p.waitForTimeout(800);
  const r={};
  r.def=await f.evaluate(()=>({view:viewOf(HS.strip),minutes:HS.strip.minutes,btn:el('hZoom').textContent,hidden:el('hZoom').hidden,cov:HS.strip.coverage.map(s=>s.kind+':'+Math.round((s.to-s.from)/60))}));
  if(!r.def.hidden){await f.click('#hZoom');await p.waitForTimeout(300);r.whole=await f.evaluate(()=>({view:viewOf(HS.strip),btn:el('hZoom').textContent}));await f.click('#hZoom');}
  o.res[day]=r;
 }
 await p.screenshot({path:process.argv[2]});
 console.log(JSON.stringify(o,null,1));await b.close();})();
