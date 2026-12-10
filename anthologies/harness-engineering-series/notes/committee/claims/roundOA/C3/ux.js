const fs=require('fs'),os=require('os'),path=require('path');const S=process.argv[2],R=process.argv[3];process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(S,'..','.browsers');
const {chromium}=require(path.join(S,'..','node_modules','playwright'));const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
(async()=>{const b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
const p=await (await b.newContext({storageState:st,viewport:{width:1280,height:800}})).newPage();await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(5000);const f=p.frames().find(x=>/layers\.html/.test(x.url()));const o={};
// Tab navigation
await f.evaluate(()=>document.body.focus());o.tabs=[];for(let i=0;i<30;i++){await p.keyboard.press('Tab');o.tabs.push(await f.evaluate(()=>document.activeElement&&(document.activeElement.id||document.activeElement.tagName)));}
// Tab to a caller then Enter
await f.evaluate(()=>{document.activeElement&&document.activeElement.blur();window.scrollTo(0,0)});let opened=null;for(let i=0;i<40&&!opened;i++){await p.keyboard.press('Tab');const id=await f.evaluate(()=>document.activeElement.id);if(/^c-lemonpepper-kiro$/.test(id)||/^p-kiro$/.test(id)){await p.keyboard.press('Enter');await p.waitForTimeout(500);opened={id,open:await f.evaluate(()=>!document.getElementById('info').hidden)};}}
o.tabEnter=opened;await p.keyboard.press('Escape');o.escClosed=await f.evaluate(()=>document.getElementById('info').hidden);
// Space play
await f.evaluate(()=>{document.activeElement&&document.activeElement.blur()});await p.keyboard.press('ArrowLeft');
await f.focus('#strip');await p.keyboard.press('ArrowLeft');const c1=await f.textContent('#hClock');await p.keyboard.press('Space');await p.waitForTimeout(2500);const c2=await f.textContent('#hClock');const pl=await f.textContent('#hPlay');o.space={c1,c2,playLabel:pl};
await p.keyboard.press('Space');o.afterSecondSpace=await f.textContent('#hPlay');await p.keyboard.press('l');await p.waitForTimeout(400);o.L=await f.textContent('#hClock');
// V7 row time vs jump
await f.click('#p-kiro');await p.waitForTimeout(1500);const row=await f.evaluate(()=>{const r=document.querySelectorAll('#iReq .rq')[3];return r.innerText.split('\n')[0]});await f.click('#iReq .rq >> nth=3');await p.waitForTimeout(1200);o.V7={rowTime:row,clock:await f.textContent('#hClock'),closed:await f.evaluate(()=>document.getElementById('info').hidden)};
await f.click('#hLive').catch(()=>{});await p.keyboard.press('l');await p.waitForTimeout(500);
// V10/V9 text
o.text=await f.evaluate(()=>document.body.innerText);o.offlineCards=await f.evaluate(()=>[...document.querySelectorAll('[id^=c-],[id^=p-]')].map(e=>e.id+' | '+e.innerText.replace(/\n/g,' / ')+' | title='+(e.title||'')));
o.results=await f.evaluate(()=>[...document.querySelectorAll('[id^=res-]')].map(e=>e.id+' | '+e.innerText.replace(/\n/g,' / ')+' | title='+(e.title||'')));
await p.screenshot({path:path.join(R,'V10-live.png')});
fs.writeFileSync(path.join(R,'ux.json'),JSON.stringify(o,null,1));await b.close();})();
