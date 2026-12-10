// read-only: paused replay at two cursors, whole-frame text sampled 6x over 6 s; control = live frame text changes
const fs=require('fs'),os=require('os'),path=require('path');
const S='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
process.env.PLAYWRIGHT_BROWSERS_PATH=S+'/.browsers';const {chromium}=require(S+'/node_modules/playwright');
const key=fs.readFileSync(path.join(os.homedir(),'.studio','secrets','studio-key-4321'),'utf8').trim();
(async()=>{
 const b=await chromium.launch();const c=await b.newContext({viewport:{width:1280,height:900}});
 await c.addCookies([{name:'studio_k',value:key,domain:'127.0.0.1',path:'/'}]);
 const p=await c.newPage();await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(4000);const f=p.frames().find(x=>/layers\.html/.test(x.url()));
 const txt=()=>f.evaluate(()=>document.body.innerText.replace(/\s+/g,' '));
 const o={time:new Date().toISOString()};
 const L=[];for(let i=0;i<5;i++){L.push(await txt());await p.waitForTimeout(1200);}o.liveDistinct=new Set(L).size;
 const diff=(a,b)=>{const A=a.split(' '),B=b.split(' ');return B.map((w,i)=>w!==A[i]?A[i]+'->'+w:null).filter(Boolean).slice(0,8)};
 o.live=L.length>1?diff(L[0],L[4]):null;
 for(const [name,fn] of [['today-1h',()=>Date.now()/1000-3600],['dec8-2300',()=>1796792400]]){
  await f.evaluate(async t=>{HS.whole=false;const d=new Date(t*1000);const ds=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;el('hDay').value=ds;await loadStrip(ds);setAt(t);},fn());
  await p.waitForTimeout(2500);
  const a=[];for(let i=0;i<6;i++){a.push(await txt());await p.waitForTimeout(1000);}
  o[name]={playing:await f.evaluate(()=>HS.playing),distinct:new Set(a).size,diff:diff(a[0],a[5]),clock:await f.textContent('#hClock')};
 }
 console.log(JSON.stringify(o,null,1));await b.close();})();
