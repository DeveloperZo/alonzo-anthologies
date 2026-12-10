const fs=require('fs'),os=require('os'),path=require('path');const S='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';process.env.PLAYWRIGHT_BROWSERS_PATH=S+'/.browsers';
const {chromium}=require(S+'/node_modules/playwright');const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
(async()=>{const b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
const p=await (await b.newContext({storageState:st,viewport:{width:1280,height:800}})).newPage();
await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(3500);const f=p.frames().find(x=>/layers\.html/.test(x.url()));const o={};
await f.click('#modeSim');await p.waitForTimeout(500);o.mode=await f.evaluate(()=>S.mode);
await f.focus('#c-lemonpepper-kiro');await p.keyboard.press('Enter');await p.waitForTimeout(300);o.sim_enterOpens=await f.evaluate(()=>!document.getElementById('info').hidden);
await p.keyboard.press('Escape');
const before=await f.evaluate(()=>({pl:HS.playing,at:HS.at}));await p.keyboard.press('Space');await p.keyboard.press('l');await p.waitForTimeout(300);
o.sim_spaceL=await f.evaluate(b=>({pl:HS.playing,at:HS.at,same:HS.playing===b.pl&&HS.at===b.at}),before);
await f.focus('#strip');await p.keyboard.press('ArrowLeft');await p.waitForTimeout(300);o.sim_arrow=await f.evaluate(()=>HS.at);
await f.click('#modeLive');await p.waitForTimeout(500);
// Space on a focused button: does the button still activate?
await f.focus('#hZoom');const z0=await f.textContent('#hZoom');await p.keyboard.press('Space');await p.waitForTimeout(300);o.space_on_hZoom={label_before:z0,label_after:await f.textContent('#hZoom'),replayPlaying:await f.evaluate(()=>HS.playing)};
await f.focus('#hZoom');await p.keyboard.press('Space');await p.keyboard.press('Escape');
// Esc with focus on chip when nothing open
o.errs=0;console.log(JSON.stringify(o,null,1));await b.close();})();
