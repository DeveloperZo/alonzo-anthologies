const fs=require('fs'),os=require('os'),path=require('path');
const S='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio', O='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/notes/committee/claims/roundOB/C3/';
process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(S,'.browsers');
const {chromium}=require(path.join(S,'node_modules','playwright'));
const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
(async()=>{
  const b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
  const p=await (await b.newContext({storageState:st,viewport:{width:1600,height:1000}})).newPage();
  await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(6000);
  const f=p.frames().find(x=>/layers\.html/.test(x.url()));
  console.log('time',new Date().toISOString());
  await p.screenshot({path:O+'qa/live-view.png'});
  console.log('=== LIVE TEXT ===\n'+await f.evaluate(()=>document.body.innerText));
  // elements with title attr that mention data/no data
  const tl=await f.evaluate(()=>[...document.querySelectorAll('[title]')].map(e=>(e.id||e.className)+' :: '+e.innerText.replace(/\n/g,' | ').slice(0,80)+' :: '+e.title.slice(0,200)).filter(s=>/cursor|openai|limesalt|cinnamon|no data|not record|offline/i.test(s)));
  console.log('=== TITLES ===\n'+tl.join('\n'));
  // try clicking each unmeasured caller/provider
  const ids=await f.evaluate(()=>[...document.querySelectorAll('[id^="c-"],[id^="p-"],[id^="rt-"],[id^="res-"]')].map(e=>e.id));
  console.log('ids',ids.join(' '));
  for(const id of ids.filter(i=>/cursor|openai|limesalt|cinnamon/.test(i))){
    await f.click('#'+id,{force:true});await p.waitForTimeout(1200);
    console.log('--- panel '+id+' ---\n'+await f.evaluate(()=>document.getElementById('info').innerText.slice(0,700)));
    await p.screenshot({path:O+'qa/panel-'+id+'.png'});await p.keyboard.press('Escape');
  }
  // replay to ~24h ago? use the page's own fn if present
  await b.close();
})().catch(e=>{console.error(e.stack);process.exit(1)});
