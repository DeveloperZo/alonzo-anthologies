const fs=require('fs'),os=require('os'),path=require('path');const S='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(S,'.browsers');
const {chromium}=require(S+'/node_modules/playwright');const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
(async()=>{const b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
const p=await (await b.newContext({storageState:st,viewport:{width:1600,height:1000}})).newPage();await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(4000);const f=p.frames().find(x=>/layers\.html/.test(x.url()));const out=[];
for(const [pid,idx] of [['p-kiro',0],['p-kiro',100],['p-kiro',199],['rt-home',0],['rt-home',150],['p-claude',0],['p-claude',6],['res-total',199]]){
 await f.click('#'+pid);await p.waitForTimeout(1500);const row=await f.evaluate(i=>{const r=document.querySelectorAll('#iReq .rq')[i];return r?r.innerText.split('\n')[0]:null},idx);
 if(!row){out.push({pid,idx,row:null});continue}
 await f.click('#iReq .rq >> nth='+idx);await p.waitForTimeout(1000);const clock=await f.textContent('#hClock'),closed=await f.evaluate(()=>document.getElementById('info').hidden);out.push({pid,idx,row,clock,closed,match:clock.includes(row)});
 await p.keyboard.press('l');await p.waitForTimeout(400);}
console.log(JSON.stringify(out,null,1));await b.close();})();
