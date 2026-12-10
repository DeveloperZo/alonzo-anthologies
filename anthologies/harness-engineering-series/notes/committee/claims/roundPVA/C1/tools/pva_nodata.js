// read-only: where Cursor/OpenAI "no data" appear and whether the reason is visible text / hover title
const fs=require('fs'),os=require('os'),path=require('path');
const S='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
process.env.PLAYWRIGHT_BROWSERS_PATH=S+'/.browsers';const {chromium}=require(S+'/node_modules/playwright');
const key=fs.readFileSync(path.join(os.homedir(),'.studio','secrets','studio-key-4321'),'utf8').trim();
(async()=>{
 const b=await chromium.launch();const c=await b.newContext({viewport:{width:1280,height:900}});
 await c.addCookies([{name:'studio_k',value:key,domain:'127.0.0.1',path:'/'}]);
 const p=await c.newPage();await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(4000);const f=p.frames().find(x=>/layers\.html/.test(x.url()));
 const o={time:new Date().toISOString()};
 o.surfaces=await f.evaluate(()=>[...document.querySelectorAll('#p-cursor,#p-openai,#c-lemonpepper-cursor,#c-lemonpepper-openai,#bPrem .cl.nodata')].map(e=>({id:e.id||e.className,visible:!!e.offsetParent,text:e.innerText.replace(/\s+/g,' '),title:e.getAttribute('title')||'',childTitles:[...e.querySelectorAll('[title]')].map(x=>x.title)})));
 await f.click('#p-cursor');await p.waitForTimeout(400);
 o.infoCursor=await f.evaluate(()=>document.getElementById('info').innerText.replace(/\s+/g,' ').slice(0,500));
 console.log(JSON.stringify(o,null,1));await b.close();})();
