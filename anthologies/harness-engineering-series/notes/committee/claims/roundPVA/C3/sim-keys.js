const fs=require('fs'),os=require('os'),path=require('path');
const S='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(S,'.browsers');
const {chromium}=require(path.join(S,'node_modules','playwright'));
const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
const OUT=__dirname;
(async()=>{const b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
const p=await (await b.newContext({storageState:st,viewport:{width:1280,height:800}})).newPage();const errs=[];p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(4000);const f=p.frames().find(x=>/layers\.html/.test(x.url()));const o={t:new Date().toISOString()};
// Live: Enter on route, result card, chip; Esc closes each; Home/End/Shift
for(const id of ['rt-home','res-total','c-lemonpepper-claude']){await f.focus('#'+id).catch(()=>{});await p.keyboard.press('Enter');await p.waitForTimeout(300);const op=await f.evaluate(()=>!document.getElementById('info').hidden);await p.keyboard.press('Escape');await p.waitForTimeout(200);const cl=await f.evaluate(()=>document.getElementById('info').hidden);const sc=await f.evaluate(()=>{const s=document.getElementById('infoScrim');const v=s&&!s.hidden;if(v)s.hidden=true;return v;});o['live_'+id]={opens:op,escCloses:cl,scrimLeftVisibleAfterEsc:sc};}
await f.focus('#c-lemonpepper-claude');await p.keyboard.press('Enter');await p.waitForTimeout(400);await p.screenshot({path:path.join(OUT,'live-info-open.png')});await p.keyboard.press('Escape');await f.evaluate(()=>{const s=document.getElementById('infoScrim');if(s)s.hidden=true;});
// strip keys
await f.focus('#strip');await p.keyboard.press('ArrowLeft');await p.waitForTimeout(500);o.after1=await f.textContent('#hClock');await p.keyboard.press('Shift+ArrowLeft');await p.waitForTimeout(500);o.afterShift=await f.textContent('#hClock');
await p.keyboard.press('Home');await p.waitForTimeout(500);o.home=await f.textContent('#hClock');await p.keyboard.press('End');await p.waitForTimeout(500);o.end=await f.textContent('#hClock');
// space on page body & on a button
await f.evaluate(()=>document.activeElement&&document.activeElement.blur());await p.keyboard.press('l');await p.waitForTimeout(300);
await f.focus('#hBack');await p.keyboard.press('Space');await p.waitForTimeout(400);o.spaceOnButton={plays:await f.evaluate(()=>HS.playing)};await p.keyboard.press('Space');await p.waitForTimeout(300);o.spaceOnButton.pausedAgain=!(await f.evaluate(()=>HS.playing));
await p.keyboard.press('l');await p.waitForTimeout(300);
// text field
const hasSel=await f.evaluate(()=>!!document.getElementById('hDay'));if(hasSel){await f.focus('#hDay');const before=await f.evaluate(()=>HS.playing);await p.keyboard.press('Space');o.spaceInDateField={before,after:await f.evaluate(()=>HS.playing)};await p.keyboard.press('l');}
// Simulated
await f.click('#modeSim');await p.waitForTimeout(800);o.mode=await f.evaluate(()=>S.mode);
o.sim={};
await f.focus('#c-lemonpepper-claude').catch(()=>{});await p.keyboard.press('Enter');await p.waitForTimeout(300);o.sim.enterOpens=await f.evaluate(()=>!document.getElementById('info').hidden);await p.screenshot({path:path.join(OUT,'sim-enter.png')});await p.keyboard.press('Escape');await f.evaluate(()=>{const s=document.getElementById('infoScrim');if(s)s.hidden=true;});
const pl0=await f.evaluate(()=>HS.playing),at0=await f.evaluate(()=>HS.at);await f.focus('#strip');await p.keyboard.press('ArrowLeft');await p.keyboard.press('Space');await p.keyboard.press('l');await p.waitForTimeout(400);
o.sim.spaceArrowLChangeState=(await f.evaluate(()=>HS.playing))!==pl0||(await f.evaluate(()=>HS.at))!==at0;
await f.click('#modeLive');o.errs=errs;fs.writeFileSync(path.join(OUT,'P5-sim-keys.json'),JSON.stringify(o,null,1));console.log(JSON.stringify(o,null,1));await b.close();})().catch(e=>{console.error('FAIL',e.stack);process.exit(1)});

