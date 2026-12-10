// Pause check: replay, play 2 s, pause; the caller chips and the headline must not change for 4 s. Frames in out dir.
const fs=require('fs'),os=require('os'),path=require('path');process.env.PLAYWRIGHT_BROWSERS_PATH=path.join('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio','.browsers');
const {chromium}=require(path.join('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio','node_modules','playwright'));const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
(async()=>{const errs=[],b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
const p=await (await b.newContext({storageState:st,viewport:{width:1600,height:1000}})).newPage();p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(4000);const f=p.frames().find(x=>/layers\.html/.test(x.url()));
const d=new Date();d.setHours(20,25,0,0);if(d.getTime()>Date.now())d.setDate(d.getDate()-1);const s=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
await f.evaluate(async([s,t])=>{if(s!==dayStr()){el('hDay').value=s;await loadStrip(s);}setAt(t);HS.speed=60;play();},[s,d.getTime()/1000]);await p.waitForTimeout(2500);await f.evaluate(()=>stopPlay());
const snap=()=>f.evaluate(()=>document.body.innerText);
const a=[];for(let i=0;i<4;i++){await p.waitForTimeout(1000);a.push(await snap());if(i===1)await p.screenshot({path:process.argv[2]||'evidence/overnight/vp-paused.png'});}
const frozen=a.every(x=>x===a[0]);console.log(JSON.stringify({frozen,sample:a[0].slice(0,200),errs},null,1));await b.close();if(!frozen){const d=a.map((x,i)=>i&&x!==a[0]?x.split('\n').filter((l,j)=>l!==a[0].split('\n')[j]).slice(0,8):null);console.log('DIFF',JSON.stringify(d));}process.exit(frozen&&!errs.length?0:1);})();


