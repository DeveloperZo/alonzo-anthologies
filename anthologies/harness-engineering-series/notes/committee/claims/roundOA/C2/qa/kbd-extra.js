const fs=require('fs'),os=require('os'),path=require('path');process.env.PLAYWRIGHT_BROWSERS_PATH='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/.browsers';
const {chromium}=require('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/node_modules/playwright');const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
(async()=>{const b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
const p=await (await b.newContext({storageState:st,viewport:{width:1280,height:800}})).newPage();
await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(9000);const f=p.frames().find(x=>/layers\.html/.test(x.url()));const o={};
// real Tab walk from the frame start
await f.evaluate(()=>{document.activeElement&&document.activeElement.blur();window.scrollTo(0,0)});
const seq=[];for(let i=0;i<60;i++){await p.keyboard.press('Tab');const id=await f.evaluate(()=>{const a=document.activeElement;return a?(a.id||a.tagName)+'':''});seq.push(id);if(id==='c-lemonpepper-kiro')break;}
o.tabSeq=seq;o.reachedKiroChip=seq.includes('c-lemonpepper-kiro');
await p.keyboard.press('Enter');await p.waitForTimeout(400);o.enterOpens=await f.evaluate(()=>!document.getElementById('info').hidden);
await p.keyboard.press('Escape');o.escCloses=await f.evaluate(()=>document.getElementById('info').hidden);
// Space on a focused chip (not strip)
await p.keyboard.press(' ');await p.waitForTimeout(300);o.spaceOnChip={infoOpen:await f.evaluate(()=>!document.getElementById('info').hidden),playLabel:await f.textContent('#hPlay')};
await p.keyboard.press('Escape');
// strip: step, space
await f.focus('#strip');await p.keyboard.press('ArrowLeft');await p.waitForTimeout(500);const c1=await f.textContent('#hClock');await p.keyboard.press('ArrowLeft');await p.waitForTimeout(500);const c2=await f.textContent('#hClock');o.arrows=[c1,c2];
await p.keyboard.press('Shift+ArrowLeft');await p.waitForTimeout(500);o.shift=await f.textContent('#hClock');
await p.keyboard.press(' ');await p.waitForTimeout(300);o.playing=await f.evaluate(()=>!!HS.playing);o.playLabel=await f.textContent('#hPlay');const a1=await f.evaluate(()=>HS.at);await p.waitForTimeout(2500);o.advanced=(await f.evaluate(()=>HS.at))-a1;
await p.keyboard.press(' ');await p.waitForTimeout(300);o.stopped=await f.evaluate(()=>!HS.playing);
await p.keyboard.press('l');await p.waitForTimeout(600);o.afterL=await f.textContent('#hClock');o.playingAfterL=await f.evaluate(()=>!!HS.playing);
// Space while live, nothing focused in strip (live mode)
await f.evaluate(()=>document.activeElement.blur());await p.keyboard.press(' ');await p.waitForTimeout(500);o.spaceLive={playing:await f.evaluate(()=>!!HS.playing),clock:await f.textContent('#hClock')};
await p.keyboard.press('l');
// sideways: frame and top, 1280
o.sideways=await p.evaluate(()=>({top:document.documentElement.scrollWidth>innerWidth+2,topW:[document.documentElement.scrollWidth,innerWidth]}));o.sidewaysFrame=await f.evaluate(()=>[document.documentElement.scrollWidth,innerWidth,document.body.scrollWidth]);
// keys with focus in top document (no click in frame): fresh load
const q=await (await b.newContext({storageState:st,viewport:{width:1280,height:800}})).newPage();await q.goto('http://127.0.0.1:4321/');await q.waitForTimeout(9000);const f2=q.frames().find(x=>/layers\.html/.test(x.url()));
await q.keyboard.press('Escape');await q.keyboard.press('l');o.freshTopFocus=await f2.evaluate(()=>({active:document.activeElement.tagName,hasFocus:document.hasFocus()}));
await b.close();fs.writeFileSync('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/notes/committee/claims/roundOA/C2/V8-extra.json',JSON.stringify(o,null,1));console.log(JSON.stringify(o,null,1));})();
