const fs=require('fs'),os=require('os'),path=require('path');
const S='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio', O='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/notes/committee/claims/roundOB/C3/';
process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(S,'.browsers');
const {chromium}=require(path.join(S,'node_modules','playwright'));
const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
(async()=>{
  const b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
  const p=await (await b.newContext({storageState:st,viewport:{width:1280,height:800}})).newPage();
  await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(5000);
  const f=p.frames().find(x=>/layers\.html/.test(x.url()));const o={time:new Date().toISOString()};
  await f.evaluate(()=>document.body.focus());
  // Tab until a caller chip (c-*) or route/result is focused; record the sequence
  const seq=[];let hit=null;
  for(let i=0;i<60;i++){await p.keyboard.press('Tab');const id=await f.evaluate(()=>document.activeElement&&(document.activeElement.id||document.activeElement.tagName));seq.push(id);if(/^(c-|p-|rt-|res-)/.test(id)&&!hit){hit=id;break;}}
  o.tabSeq=seq;o.tabHit=hit;
  await p.keyboard.press('Enter');await p.waitForTimeout(500);o.enterOpens=await f.evaluate(()=>!document.getElementById('info').hidden);
  await p.keyboard.press('Escape');await p.waitForTimeout(300);o.escCloses=await f.evaluate(()=>document.getElementById('info').hidden);
  // all focusable reachable by Tab?
  const reach=new Set();await f.evaluate(()=>document.body.focus());
  for(let i=0;i<120;i++){await p.keyboard.press('Tab');reach.add(await f.evaluate(()=>document.activeElement.id||document.activeElement.tagName));}
  const wanted=await f.evaluate(()=>[...document.querySelectorAll('[id^="c-"],[id^="p-"],[id^="rt-"],[id^="res-"]')].filter(e=>e.offsetParent!==null).map(e=>e.id));
  o.visibleInteractive=wanted.length;o.notReachableByTab=wanted.filter(w=>!reach.has(w));
  await f.focus('#strip');await p.keyboard.press('ArrowLeft');await p.waitForTimeout(600);o.afterLeft=await f.textContent('#hClock');
  await p.keyboard.press('Shift+ArrowLeft');await p.waitForTimeout(600);o.afterShiftLeft=await f.textContent('#hClock');
  await p.keyboard.press('ArrowRight');await p.waitForTimeout(600);o.afterRight=await f.textContent('#hClock');
  o.playBefore=await f.textContent('#hPlay');await p.keyboard.press('Space');await p.waitForTimeout(400);const c1=await f.textContent('#hClock');o.playAfterSpace=await f.textContent('#hPlay');
  await p.waitForTimeout(3000);const c2=await f.textContent('#hClock');o.clockPlaying=[c1,c2];
  await p.screenshot({path:O+'qa/kbd2-playing.png'});
  await p.keyboard.press('Space');await p.waitForTimeout(400);o.afterSecondSpace=await f.textContent('#hPlay');
  await p.keyboard.press('l');await p.waitForTimeout(600);o.afterL=await f.textContent('#hClock');
  o.sideways=await f.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);o.pageSideways=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);
  console.log(JSON.stringify(o,null,1));await b.close();
})().catch(e=>{console.error(e.stack);process.exit(1)});
