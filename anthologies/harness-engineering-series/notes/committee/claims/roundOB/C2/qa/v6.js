const fs=require('fs'),os=require('os'),path=require('path');process.env.PLAYWRIGHT_BROWSERS_PATH='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/.browsers';
const {chromium}=require('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/node_modules/playwright');const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
const day=new Date().toLocaleDateString('sv-SE'),lines=()=>fs.readFileSync(path.join(os.homedir(),'.kiro','crew','usage','tokens',day+'.jsonl'),'utf8').split('\n').filter(x=>x.trim()).length;
(async()=>{const b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
const p=await (await b.newContext({storageState:st,viewport:{width:1600,height:1000}})).newPage();await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(6000);const f=p.frames().find(x=>/layers\.html/.test(x.url()));const res=[];
for(let i=0;i<6;i++){const a=lines();await f.click('#p-kiro');await p.waitForTimeout(1200);const txt=await f.textContent('#iCount');const ui=+txt.match(/^([\d,]+) requests/)[1].replace(/,/g,'');const b2=lines();const api=await f.evaluate(async d=>(await (await fetch('/api/viewport/history/list?day='+d+'&route=kiro')).json()).count,day);const c=lines();
 const hui=(await (async()=>{await p.keyboard.press('Escape');await f.click('#rt-home');await p.waitForTimeout(1200);return +(await f.textContent('#iCount')).match(/^([\d,]+) requests/)[1].replace(/,/g,'')})());
 const hapi=await f.evaluate(async d=>(await (await fetch('/api/viewport/history/day?day='+d)).json()).requests.length,day);
 res.push({i,fileBefore:a,ui_kiro:ui,fileMid:b2,api_kiro:api,fileAfter:c,ui_home:hui,api_home_day_requests:hapi});await p.keyboard.press('Escape');await p.waitForTimeout(2000);}
fs.writeFileSync('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/notes/committee/claims/roundOB/C2/V6-counts.json',JSON.stringify(res,null,1));console.log(res.map(r=>JSON.stringify(r)).join('\n'));await b.close();})();

