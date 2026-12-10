const fs=require('fs'),os=require('os'),path=require('path');const S='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(S,'.browsers');const {chromium}=require(S+'/node_modules/playwright');
const KEY=fs.readFileSync(path.join(os.homedir(),'.studio','secrets','studio-key-4321'),'utf8').trim(),B='http://127.0.0.1:4321';const res={at:new Date().toISOString()};
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:1600,height:1000}});await c.addCookies([{name:'studio_k',value:KEY,domain:'127.0.0.1',path:'/'}]);
const p=await c.newPage();await p.goto(B+'/');await p.waitForTimeout(3000);
await p.click('#rail .rl[data-view="runs"]');await p.waitForTimeout(2500);res.runs=await p.evaluate(()=>({list:(document.getElementById('list')||{}).innerText?.slice(0,150),page:document.body.innerText.slice(0,200).replace(/\s+/g,' ')}));
// jobs order
const jobs=await (await fetch(B+'/api/viewport/factory/jobs?limit=300',{headers:{'x-studio-key':KEY}})).json();const t=jobs.jobs.map(j=>j.t1);res.jobsDescending=t.every((x,i)=>i===0||t[i-1]>=x);res.jobsN=t.length;
// C1: patched live JSON, habanero down + recorder down
for(const [k,patch] of Object.entries({habanero:{habanero:{ok:false,error:'connect ETIMEDOUT 100.99.221.23:8080'}},history:{history:{ok:false,error:'history recorder not reachable at http://100.99.221.23:4390: ECONNREFUSED'}}})){
 const c2=await b.newContext({viewport:{width:1600,height:1000}});await c2.addCookies([{name:'studio_k',value:KEY,domain:'127.0.0.1',path:'/'}]);const q=await c2.newPage();
 await q.route('**/api/viewport/live?since=*',async r=>{const real=await (await fetch(B+'/api/viewport/live',{headers:{'x-studio-key':KEY}})).json();real.sources={...real.sources,...patch};r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(real)});});
 await q.goto(B+'/');await q.waitForTimeout(5000);const f=q.frame({url:/layers\.html/});res['fault_'+k]=await f.evaluate(()=>({fault:document.getElementById('fault').hidden?'':document.getElementById('fault').textContent,headline:document.getElementById('headline').textContent}));
 // page text containing a version/build stamp?
 res['stamp_'+k]=await f.evaluate(()=>/build|version|v\d+\.\d+|[0-9a-f]{8}\b/i.test(document.body.innerText));await c2.close();}
await b.close();fs.writeFileSync('ui-extra.json',JSON.stringify(res,null,1));console.log(JSON.stringify(res,null,1));})();
