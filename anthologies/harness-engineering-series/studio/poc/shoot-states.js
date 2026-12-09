// usage: node poc/shoot-states.js <tag> [barely,moderate,firing] [waitMs] ; screenshots evidence/poc/<tag>-<state>.png on live 4321
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const tag=process.argv[2]||'state', states=(process.argv[3]||'barely,moderate,firing').split(','), wait=+process.argv[4]||6000;
(async()=>{const OUT=path.join(__dirname,'..','evidence','poc')+path.sep;
const b=await chromium.launch({channel:'msedge'});const c=await b.newContext({viewport:{width:1440,height:900}});
await c.addCookies([{name:'studio_k',value:fs.readFileSync(path.join(process.env.USERPROFILE,'.studio','secrets','studio-key-4321'),'utf8').trim(),domain:'127.0.0.1',path:'/'}]);
for(const k of states){const p=await c.newPage();const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://127.0.0.1:4321/#poc='+k);await p.waitForTimeout(wait);
const fr=p.frames().find(f=>f.url().includes('/poc/C3'));
const chk=await fr.evaluate(()=>{const s=__poc.sim;const h=s.callers.reduce((a,x)=>a+x.home,0),pr=s.callers.reduce((a,x)=>a+x.prem,0);return {scn:s.scenario,slots:s.slotsBusy,queue:s.queueLen,items:s.tot.items,homeSum:Math.round(h),homeTot:Math.round(s.tot.homeGen+s.tot.homePrompt),premSum:Math.round(pr),premTot:Math.round(s.tot.premGen+s.tot.premPrompt)}});
await p.screenshot({path:OUT+tag+'-'+k+'.png'});
if(process.argv[5]){const [x,y]=process.argv[5].split(',').map(Number);await p.mouse.click(x,y);await p.waitForTimeout(900);const open=await fr.evaluate(()=>document.getElementById('dr').classList.contains('open')+' '+document.getElementById('drt').textContent);console.log('drawer',open);await p.screenshot({path:OUT+tag+'-'+k+'-drawer.png'});await p.keyboard.press('Escape');await p.waitForTimeout(400);console.log('after esc',await fr.evaluate(()=>document.getElementById('dr').classList.contains('open')));}console.log(k,JSON.stringify(chk),'errors',JSON.stringify(errs));await p.close()}
await b.close()})()
