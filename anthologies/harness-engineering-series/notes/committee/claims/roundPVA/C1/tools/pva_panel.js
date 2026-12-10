// read-only UI probe of detail panels: count text, Show 200 more paging to 500, filter
const fs=require('fs'),os=require('os'),path=require('path');
const S='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
process.env.PLAYWRIGHT_BROWSERS_PATH=S+'/.browsers';const {chromium}=require(S+'/node_modules/playwright');
const key=fs.readFileSync(path.join(os.homedir(),'.studio','secrets','studio-key-4321'),'utf8').trim();
(async()=>{
 const b=await chromium.launch();const c=await b.newContext({viewport:{width:1280,height:900}});
 await c.addCookies([{name:'studio_k',value:key,domain:'127.0.0.1',path:'/'}]);
 const p=await c.newPage();await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(4000);const f=p.frames().find(x=>/layers\.html/.test(x.url()));
 const o={time:new Date().toISOString(),panels:{}};
 const rd=()=>f.evaluate(()=>({count:document.getElementById('iCount').textContent,rows:document.querySelectorAll('#iReq .rq').length,more:!!document.querySelector('#iReq .more'),tail:(document.querySelector('#iReq .irow')||{}).innerText||''}));
 for(const id of ['p-kiro','p-claude','rt-home','res-total','res-home','res-prem','p-cursor','p-openai']){
  await f.click('#'+id);await p.waitForTimeout(1200);
  o.panels[id]={...await rd(),title:await f.evaluate(()=>document.querySelector('#info h2,#info h3,#info .t')?.innerText||''),visibleReq:await f.evaluate(()=>{const e=document.getElementById('iReq');return !!(e&&e.offsetParent)}),text:(await f.evaluate(()=>document.getElementById('info').innerText.replace(/\s+/g,' '))).slice(0,260)};
  if(id==='res-total'){o.paging=[await rd()];for(let i=0;i<3;i++){if(await f.$('#iReq .more')){await f.click('#iReq .more');await p.waitForTimeout(1200);o.paging.push(await rd());}}
   await f.fill('#iQ','Gatekeeper');await p.waitForTimeout(1200);o.filter=await rd();await f.fill('#iQ','');await p.waitForTimeout(800);}
  await p.keyboard.press('Escape');await p.waitForTimeout(250);
 }
 // factory drawer
 await f.click('#res-items').catch(()=>{});await p.waitForTimeout(800);o.drawer=await f.evaluate(()=>({open:!document.getElementById('drawer').hidden,text:document.getElementById('drawer').innerText.replace(/\s+/g,' ').slice(0,300)}));
 console.log(JSON.stringify(o,null,1));await b.close();})();
