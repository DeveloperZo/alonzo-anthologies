// read-only DOM probe of /poc/layers.html style Viewport; key never printed
const fs=require('fs'),os=require('os'),path=require('path');
const S='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
process.env.PLAYWRIGHT_BROWSERS_PATH=S+'/.browsers';const {chromium}=require(S+'/node_modules/playwright');
const key=fs.readFileSync(path.join(os.homedir(),'.studio','secrets','studio-key-4321'),'utf8').trim();
const OUT=process.argv[2];
(async()=>{
 const b=await chromium.launch();const c=await b.newContext({viewport:{width:1280,height:800}});
 await c.addCookies([{name:'studio_k',value:key,domain:'127.0.0.1',path:'/'}]);
 const p=await c.newPage();const bad=[],cons=[];
 p.on('response',r=>{if(r.status()>=400)bad.push(r.status()+' '+r.url())});
 p.on('console',m=>{if(m.type()==='error')cons.push(m.text())});
 const url=process.argv[3]||'http://127.0.0.1:4321/';
 await p.goto(url,{waitUntil:'networkidle'});await p.waitForTimeout(4000);
 const frames=p.frames().map(f=>f.url());
 const f=p.frames().find(f=>/layers|poc/.test(f.url()))||p;
 const r=await f.evaluate(()=>{const g=i=>{const e=document.getElementById(i);return e?e.textContent.trim():null};
  const cl=[...document.querySelectorAll('#bPrem .cl')].map(e=>({text:e.textContent.trim(),title:e.getAttribute('title')}));
  return {tPrem:g('tPrem'),capPrem:g('capPrem'),tTot:g('tTot'),cl,spend:g('spend'),hNote:g('hNote'),banner:[...document.querySelectorAll('[class*=fault],[class*=banner]')].map(e=>e.textContent.trim().slice(0,100))}});
 console.log(JSON.stringify({time:new Date().toISOString(),frames,r,bad,cons},null,1));
 await p.screenshot({path:OUT});await b.close();
})();

