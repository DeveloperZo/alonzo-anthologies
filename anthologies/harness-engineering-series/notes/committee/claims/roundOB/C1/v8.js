const fs=require('fs'),os=require('os'),path=require('path');const S=process.argv[2];process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(S,'.browsers');
const {chromium}=require(path.join(S,'node_modules','playwright'));const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
(async()=>{const b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
const p=await (await b.newContext({storageState:st,viewport:{width:1280,height:800}})).newPage();await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(4000);
const f=p.frames().find(x=>/layers\.html/.test(x.url()));const o={t:new Date().toISOString()};
const S1=()=>f.evaluate(()=>({playing:HS.playing,at:HS.at,live:HS.at==null,info:!document.getElementById('info').hidden,active:document.activeElement&&(document.activeElement.id||document.activeElement.tagName)}));
// real Tab path: click blank, then Tab until an interactive chip/route/result is focused; record the ids reached
await f.evaluate(()=>{document.activeElement&&document.activeElement.blur();});await p.mouse.click(5,5);
const seen=[];for(let i=0;i<40;i++){await p.keyboard.press('Tab');const a=await f.evaluate(()=>document.activeElement.id||document.activeElement.tagName);seen.push(a);}
o.tabSeen=seen;
const target=await f.evaluate(()=>{const ids=[...document.querySelectorAll('.chip:not(.na),.prov,#rt-home,.card.res')].map(n=>n.id);return ids;});o.expectedFocusable=target;
o.notReachedByTab=target.filter(id=>!seen.includes(id));
// Tab+Enter on first reached chip
const first=seen.find(id=>target.includes(id));await f.focus('#'+first);await p.keyboard.press('Enter');o.enterOn=first;o.afterEnter=await S1();await p.keyboard.press('Escape');o.afterEsc=await S1();
// Space on body (nothing focused)
await f.evaluate(()=>document.activeElement.blur());await p.keyboard.press('Space');await p.waitForTimeout(600);o.spaceBody=await S1();await p.keyboard.press('Space');await p.waitForTimeout(300);o.spaceAgainPauses=await S1();
// Space on strip
await f.focus('#strip');await p.keyboard.press('Space');await p.waitForTimeout(600);o.spaceStrip=await S1();await p.keyboard.press('l');await p.waitForTimeout(400);o.lFromStrip=await S1();
// Space focused on a chip
await f.focus('#'+first);await p.keyboard.press('Space');o.spaceOnChip=await S1();await p.keyboard.press('Escape');
// L while a button has focus (after clicking Replay)
await f.click('#hPlay');await p.waitForTimeout(500);o.afterClickPlay=await S1();await p.keyboard.press('l');await p.waitForTimeout(500);o.lWithButtonFocused=await S1();
await f.evaluate(()=>goLive());
o.sideways=await f.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);o.sidewaysTop=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);
fs.writeFileSync('V8-detail.json',JSON.stringify(o,null,1));console.log(JSON.stringify(o,null,1));await b.close();})().catch(e=>{console.error(e.stack);process.exit(1)});
