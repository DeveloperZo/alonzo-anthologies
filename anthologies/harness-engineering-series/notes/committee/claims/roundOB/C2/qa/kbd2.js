const fs=require('fs'),os=require('os'),path=require('path');process.env.PLAYWRIGHT_BROWSERS_PATH='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/.browsers';
const {chromium}=require('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/node_modules/playwright');const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
(async()=>{const b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
const o={};
async function fresh(w){const p=await (await b.newContext({storageState:st,viewport:{width:w||1280,height:800}})).newPage();await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(5000);const f=p.frames().find(x=>/layers\.html/.test(x.url()));return {p,f};}
// (a) fresh load, no focus, press Space then L
{const {p,f}=await fresh();await p.keyboard.press('Space');await p.waitForTimeout(1500);o.a_space_no_focus={playing:await f.evaluate(()=>HS.playing),at:await f.evaluate(()=>HS.at),active:await p.evaluate(()=>document.activeElement.tagName+'#'+document.activeElement.id)};
 await p.keyboard.press('l');o.a_L_no_focus_clock=await f.textContent('#hClock');}
// (b) real Tab presses from fresh load
{const {p,f}=await fresh();const seq=[];let opened=false;for(let i=0;i<40;i++){await p.keyboard.press('Tab');const id=await f.evaluate(()=>document.activeElement&&document.activeElement.id||document.activeElement.tagName);seq.push(id);if(id==='c-lemonpepper-kiro'){await p.keyboard.press('Enter');await p.waitForTimeout(400);opened=await f.evaluate(()=>!document.getElementById('info').hidden);o.b_active_after_open=await f.evaluate(()=>document.activeElement.id);
   await p.keyboard.press('Escape');await p.waitForTimeout(300);o.b_esc_closed=await f.evaluate(()=>document.getElementById('info').hidden);o.b_active_after_esc=await f.evaluate(()=>document.activeElement.tagName+'#'+document.activeElement.id);
   await p.keyboard.press('Space');await p.waitForTimeout(2500);o.b_space_after_esc={playing:await f.evaluate(()=>HS.playing),clock:await f.textContent('#hClock')};
   await p.waitForTimeout(2500);o.b_clock_later=await f.textContent('#hClock');
   await p.keyboard.press('Space');await p.waitForTimeout(500);o.b_space_pause_playing=await f.evaluate(()=>HS.playing);
   await p.keyboard.press('l');await p.waitForTimeout(500);o.b_L_after=await f.textContent('#hClock');break;}}
 o.b_tab_seq=seq;o.b_opened=opened;}
// (c) sideways with panel open + replay at 1280 and 1024
for(const w of [1280,1100]){const {p,f}=await fresh(w);await f.click('#p-kiro');await p.waitForTimeout(1500);
 o['c_'+w]={frameSW:await f.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]),topSW:await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth])};
 await p.keyboard.press('Escape');await f.focus('#strip');await p.keyboard.press('ArrowLeft');await p.waitForTimeout(800);
 o['c_'+w].replayFrameSW=await f.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);o['c_'+w].replayTopSW=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);}
// (d) V7 on a past day
{const {p,f}=await fresh(1600);const days=await f.evaluate(()=>[...document.querySelectorAll('#hDay option')].map(x=>x.value));o.d_days=days;
 const prev=days.find(d=>d<days[0]);if(prev){await f.selectOption('#hDay',prev);await p.waitForTimeout(2000);await f.click('#p-kiro');await p.waitForTimeout(1500);o.d_count=await f.textContent('#iCount');
  const rowtxt=await f.evaluate(()=>document.querySelectorAll('#iReq .rq')[5]&&document.querySelectorAll('#iReq .rq')[5].innerText.replace(/\n/g,' | '));await f.click('#iReq .rq >> nth=5');await p.waitForTimeout(1500);
  o.d_jump={row:rowtxt,clock:await f.textContent('#hClock'),closed:await f.evaluate(()=>document.getElementById('info').hidden),day:await f.evaluate(()=>HS.day)};}}
fs.writeFileSync('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/notes/committee/claims/roundOB/C2/V8-kbd2.json',JSON.stringify(o,null,1));console.log(JSON.stringify(o,null,1));await b.close();})();
