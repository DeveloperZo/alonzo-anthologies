const fs=require('fs'),os=require('os'),path=require('path');
const S='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio', O='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/notes/committee/claims/roundOB/C3/';
process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(S,'.browsers');
const {chromium}=require(path.join(S,'node_modules','playwright'));
const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
(async()=>{
  const b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
  const p=await (await b.newContext({storageState:st,viewport:{width:1600,height:1000}})).newPage();
  await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(5000);
  const f=p.frames().find(x=>/layers\.html/.test(x.url()));
  console.log('time',new Date().toISOString());
  for(const [panel,n] of [['p-kiro',10],['p-kiro',150],['rt-home',60]]){
    await f.click('#'+panel);await p.waitForTimeout(1500);
    const row=await f.evaluate((n)=>document.querySelectorAll('#iReq .rq')[n].innerText.split('\n').slice(0,3).join(' | '),n);
    if(panel==='p-kiro'&&n===10)await p.screenshot({path:O+'qa/panel-kiro-before-click.png'});
    await f.click('#iReq .rq >> nth='+n);await p.waitForTimeout(1200);
    const clock=await f.textContent('#hClock');const closed=await f.evaluate(()=>document.getElementById('info').hidden);
    console.log(JSON.stringify({panel,n,row,clock,closed}));
    if(n===10)await p.screenshot({path:O+'qa/after-jump.png'});
    await f.press('body','l').catch(()=>{});await p.waitForTimeout(500);
  }
  await b.close();
})().catch(e=>{console.error(e.stack);process.exit(1)});
