const fs=require('fs'),os=require('os'),path=require('path');process.env.PLAYWRIGHT_BROWSERS_PATH='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/.browsers';
const {chromium}=require('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/node_modules/playwright');const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
(async()=>{const b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();const o={};
const p=await (await b.newContext({storageState:st,viewport:{width:1280,height:800}})).newPage();await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(5000);const f=p.frames().find(x=>/layers\.html/.test(x.url()));
await f.focus('#strip');await p.keyboard.press('ArrowLeft');await p.waitForTimeout(600);o.replayClock=await f.textContent('#hClock');
await f.focus('#hBack');o.active1=await f.evaluate(()=>document.activeElement.id);await p.keyboard.press('l');await p.waitForTimeout(600);o.L_with_button_focused=await f.textContent('#hClock');
await f.focus('#c-lemonpepper-kiro');await p.keyboard.press('Space');await p.waitForTimeout(800);o.space_on_chip={playing:await f.evaluate(()=>HS.playing),infoOpen:await f.evaluate(()=>!document.getElementById('info').hidden)};
await p.keyboard.press('Escape');await p.keyboard.press('l');await p.waitForTimeout(500);o.L_after_chip=await f.textContent('#hClock');
fs.writeFileSync('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/notes/committee/claims/roundOB/C2/V8-kbd3.json',JSON.stringify(o,null,1));console.log(JSON.stringify(o,null,1));await b.close();})();
