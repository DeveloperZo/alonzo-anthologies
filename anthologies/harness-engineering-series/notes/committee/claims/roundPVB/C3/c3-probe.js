// C3 user-proxy probe: landing statuses, console errors, day strip default span and Whole day toggle. GET only.
const fs=require('fs'),os=require('os'),path=require('path');
const S='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(S,'.browsers');
const {chromium}=require(path.join(S,'node_modules','playwright'));
const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
const OUT=__dirname;
(async()=>{const b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
const p=await (await b.newContext({storageState:st,viewport:{width:1400,height:900}})).newPage();
const bad=[],errs=[],all=[];p.on('response',r=>{all.push(r.status());if(r.status()>=400)bad.push(r.status()+' '+r.url().replace(/key=[^&]+/,'key=*'));});
p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,200));});p.on('pageerror',e=>errs.push('pageerror '+e.message));
await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(6000);
const f=p.frames().find(x=>/layers\.html/.test(x.url()));
const o={time:new Date().toISOString(),responses:all.length,bad,errs};
o.fault=await f.evaluate(()=>{const e=document.querySelector('.fault,#fault,.banner');return e?e.textContent.slice(0,100):''});
o.today=await f.evaluate(()=>({day:HS.day,whole:HS.whole,view:HS.view,minutes:HS.strip&&HS.strip.minutes,btn:document.getElementById('hZoom').textContent,hidden:document.getElementById('hZoom').hidden}));
await p.screenshot({path:path.join(OUT,'P8-landing-default-strip.png')});
// replay day Dec 8
const d8=await f.evaluate(async()=>{const ds=[...document.getElementById('hDay').options].map(x=>x.value);const y=ds.find(x=>x!==dayStr());if(!y)return {ds};document.getElementById('hDay').value=y;await loadStrip(y);await new Promise(r=>setTimeout(r,800));
 const r={ds,day:HS.day,whole:HS.whole,view:HS.view,minutes:HS.strip.minutes,btn:document.getElementById('hZoom').textContent,hidden:document.getElementById('hZoom').hidden};
 if(!document.getElementById('hZoom').hidden){document.getElementById('hZoom').click();await new Promise(r=>setTimeout(r,500));r.afterClick={whole:HS.whole,view:HS.view,btn:document.getElementById('hZoom').textContent};document.getElementById('hZoom').click();await new Promise(r=>setTimeout(r,500));r.afterSecond={whole:HS.whole,view:HS.view,btn:document.getElementById('hZoom').textContent};}
 return r;});
o.replay=d8;await p.screenshot({path:path.join(OUT,'P8-replay-strip.png')});
// today toggle
o.todayToggle=await f.evaluate(async()=>{const t=dayStr();document.getElementById('hDay').value=t;await loadStrip(t);await new Promise(r=>setTimeout(r,500));const z=document.getElementById('hZoom');const r={hidden:z.hidden,view:HS.view};if(!z.hidden){z.click();await new Promise(r=>setTimeout(r,400));r.after={whole:HS.whole,view:HS.view};}return r;});
// Kiro orb sizing code
o.kiroOrbSrc=await f.evaluate(()=>{const s=[...document.scripts].map(x=>x.textContent).join('\n');return {has400:/400\s*(tok|\/)|\*\s*400|\/\s*400|tokPerCredit|TOK_PER_CREDIT/i.test(s)}});
fs.writeFileSync(path.join(OUT,'c3-probe.json'),JSON.stringify(o,null,1));console.log(JSON.stringify(o,null,1));await b.close();})();
