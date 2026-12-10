const fs=require('fs'),os=require('os'),path=require('path');process.env.PLAYWRIGHT_BROWSERS_PATH=path.join('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio','.browsers');
const {chromium}=require(path.join('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio','node_modules','playwright'));const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
(async()=>{const errs=[],b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
const p=await (await b.newContext({storageState:st,viewport:{width:1600,height:1000}})).newPage();p.on('console',m=>m.type()==='error'&&errs.push(m.text()));p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>r.status()>=400&&errs.push(r.status()+' '+r.url()));
await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(9000);const f=p.frames().find(x=>/layers\.html/.test(x.url()));const o={};
for(const id of ['rt-home','p-kiro','p-claude','res-total','c-lemonpepper-studio']){await f.click('#'+id);await p.waitForTimeout(1500);o[id]=await f.evaluate(()=>({count:document.getElementById('iCount').textContent.slice(0,90),rows:document.querySelectorAll('#iReq .rq').length,first:(document.querySelector('#iReq .rq')||{}).innerText}));if(id==='p-kiro')await p.screenshot({path:'F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/notes/committee/claims/roundOA/C2/vp-requests-kiro.png'});await p.keyboard.press('Escape');}
await f.click('#p-kiro');await p.waitForTimeout(1500);await f.click('#iReq .rq >> nth=3');await p.waitForTimeout(1200);o.afterJump={clock:await f.textContent('#hClock'),panelClosed:await f.evaluate(()=>document.getElementById('info').hidden)};
await f.click('#c-lemonpepper-kiro');await f.fill('#iQ','chat-57');await p.waitForTimeout(1200);o.filtered=await f.evaluate(()=>document.querySelectorAll('#iReq .rq').length);
o.errs=errs;console.log(JSON.stringify(o,null,1));await b.close();})();


