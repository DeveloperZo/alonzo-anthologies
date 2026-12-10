const fs=require('fs'),os=require('os'),path=require('path');const S='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(S,'.browsers');
const {chromium}=require(S+'/node_modules/playwright');const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
(async()=>{const b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
const p=await (await b.newContext({storageState:st,viewport:{width:1280,height:800}})).newPage();await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(4000);const f=p.frames().find(x=>/layers\.html/.test(x.url()));const o={};
o.liveBefore=[await f.textContent('#hClock'),await f.textContent('#hPlay')];
await f.focus('#c-lemonpepper-claude');await p.keyboard.press('Space');await p.waitForTimeout(2000);o.spaceInLiveFromChip=[await f.textContent('#hClock'),await f.textContent('#hPlay')];
await p.keyboard.press('l');await p.waitForTimeout(400);o.afterL=await f.textContent('#hClock');
for(const id of ['c-lemonpepper-cursor','c-lemonpepper-openai','p-cursor','p-openai','c-lemonpepper-claude','c-lemonpepper-factory','res-total','res-items']){await f.focus('#'+id);await p.keyboard.press('Enter');await p.waitForTimeout(300);o[id]=await f.evaluate(()=>!document.getElementById('info').hidden);await p.keyboard.press('Escape');}
console.log(JSON.stringify(o,null,1));await b.close();})();
