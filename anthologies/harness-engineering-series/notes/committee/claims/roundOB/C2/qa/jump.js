const fs=require('fs'),os=require('os'),path=require('path');process.env.PLAYWRIGHT_BROWSERS_PATH='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/.browsers';
const {chromium}=require('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/node_modules/playwright');const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
(async()=>{const b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
const p=await (await b.newContext({storageState:st,viewport:{width:1600,height:1000}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(8000);const f=p.frames().find(x=>/layers\.html/.test(x.url()));const out=[];
for(const [panel,idxs] of [['p-kiro',[0,1,50,199]],['p-claude',[0,3,6]],['rt-home',[0,100,199]],['res-total',[0,150]]]){for(const i of idxs){
 await f.click('#'+panel);await p.waitForTimeout(1300);
 const row=await f.evaluate((i)=>{const r=document.querySelectorAll('#iReq .rq')[i];return r?{txt:r.innerText.replace(/\n/g,' | '),tag:r.tagName,t:r.dataset.t||r.getAttribute('data-t')||null}:null},i);
 if(!row){out.push({panel,i,row:null});continue;}
 const before=await f.evaluate(()=>({at:HS.at}));
 await f.click('#iReq .rq >> nth='+i);await p.waitForTimeout(1500);
 const after=await f.evaluate(()=>({at:HS.at,clock:document.getElementById('hClock').textContent,closed:document.getElementById('info').hidden,badge:document.getElementById('badge').textContent,play:HS.playing}));
 out.push({panel,i,row,before,after});
 await p.keyboard.press('l');await p.waitForTimeout(600);}}
fs.writeFileSync('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/notes/committee/claims/roundOB/C2/V7-rows.json',JSON.stringify({out,errs},null,1));
for(const o of out)console.log(o.panel,o.i,(o.row||{}).txt,'| at=',o.after&&o.after.at&&new Date(o.after.at*1000).toLocaleTimeString('en-US'),'| clock=',o.after&&o.after.clock,'| closed=',o.after&&o.after.closed);
console.log('errs',errs);await b.close();})();
