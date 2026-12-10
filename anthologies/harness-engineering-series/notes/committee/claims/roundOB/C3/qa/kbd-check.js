const fs=require('fs'),os=require('os'),path=require('path');process.env.PLAYWRIGHT_BROWSERS_PATH=path.join('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio','.browsers');
const {chromium}=require(path.join('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio','node_modules','playwright'));const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
const W=+process.argv[2]||1280,shot=process.argv[3]||'F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/notes/committee/claims/roundOB/C3/qa/vp-1280.png';
(async()=>{const errs=[],b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
const p=await (await b.newContext({storageState:st,viewport:{width:W,height:800}})).newPage();p.on('console',m=>m.type()==='error'&&errs.push(m.text()));p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(4000);const f=p.frames().find(x=>/layers\.html/.test(x.url()));const o={};
o.sideways=await f.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);
await f.focus('#c-lemonpepper-kiro');await p.keyboard.press('Enter');await p.waitForTimeout(300);o.enterOpens=await f.evaluate(()=>!document.getElementById('info').hidden);
await p.keyboard.press('Escape');o.escCloses=await f.evaluate(()=>document.getElementById('info').hidden);
o.liveClock=await f.textContent('#hClock');o.playLabelLive=await f.textContent('#hPlay');
await f.focus('#strip');await p.keyboard.press('ArrowLeft');await p.keyboard.press('Shift+ArrowLeft');await p.waitForTimeout(800);o.clockAfterArrows=await f.textContent('#hClock');o.playLabelReplay=await f.textContent('#hPlay');o.badge=await f.textContent('#badge');
await p.screenshot({path:shot});
await p.keyboard.press('l');await p.waitForTimeout(500);o.afterL=await f.textContent('#hClock');o.errs=errs;console.log(JSON.stringify(o,null,1));await b.close();})();

