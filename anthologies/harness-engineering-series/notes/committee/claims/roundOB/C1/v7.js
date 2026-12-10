const fs=require('fs'),os=require('os'),path=require('path');const S=process.argv[2];process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(S,'.browsers');
const {chromium}=require(path.join(S,'node_modules','playwright'));const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
(async()=>{const b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
const p=await (await b.newContext({storageState:st,viewport:{width:1600,height:1000}})).newPage();await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(5000);
const f=p.frames().find(x=>/layers\.html/.test(x.url()));const out=[];
for(const [pid,idx] of [['p-kiro',3],['p-kiro',30],['rt-home',10],['p-claude',2]]){
 await f.click('#'+pid);await p.waitForTimeout(1500);
 const row=await f.evaluate(i=>{const r=document.querySelectorAll('#iReq .rq')[i];return {txt:r.innerText.replace(/\n/g,' | '),t:IR.rows[i].t,iso:new Date(IR.rows[i].t*1000).toLocaleTimeString('en-US'),n:document.getElementById('iCount').textContent.slice(0,60)};},idx);
 await f.click('#iReq .rq >> nth='+idx);await p.waitForTimeout(1200);
 out.push({pid,idx,row,clock:await f.textContent('#hClock'),at:await f.evaluate(()=>HS.at),closed:await f.evaluate(()=>document.getElementById('info').hidden),now:new Date().toISOString()});
 await f.click('#hLive');await p.waitForTimeout(500);}
fs.writeFileSync('V7-jump.json',JSON.stringify(out,null,1));console.log(JSON.stringify(out,null,1));await b.close();})().catch(e=>{console.error(e.stack);process.exit(1)});
