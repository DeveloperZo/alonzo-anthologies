const fs=require('fs'),path=require('path'),os=require('os');
const S='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(S,'.browsers');
const {chromium}=require(path.join(S,'node_modules','playwright'));
const key=fs.readFileSync(path.join(os.homedir(),'.studio','secrets','studio-key-4321'),'utf8').trim();
const OUT=process.argv[2]; const res={at:new Date().toISOString()};
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1440,height:900}});
 await ctx.addCookies([{name:'studio_k',value:key,url:'http://127.0.0.1:4321'}]);
 const p=await ctx.newPage(); const cons=[],reqs=[]; p.on('console',m=>{if(m.type()==='error')cons.push(m.text())}); p.on('request',r=>{if(r.method()!=='GET')reqs.push(r.method()+' '+r.url())});
 await p.goto('http://127.0.0.1:4321/#viewport'); await p.waitForTimeout(6000);
 await p.screenshot({path:OUT+'/page-live.png',fullPage:true});
 res.dom=await p.evaluate(()=>{const vis=e=>!!(e&&(e.offsetWidth||e.offsetHeight));return{headings:[...document.querySelectorAll('.vp h2')].filter(vis).map(h=>h.innerText.trim()),lower:['vp-recent','vp-totals','vp-svc','vp-alerts','vp-fac','vp-queue','vp-tl'].filter(id=>vis(document.getElementById(id))),stage:vis(document.getElementById('vp-stage')),build:(document.getElementById('vp-build')||{}).innerText,speedBtns:[...document.querySelectorAll('[data-sp]')].map(x=>x.dataset.sp),hasRange:!!document.getElementById('rp-scrub'),hasTime:!!document.getElementById('rp-time'),hasTl:!!document.getElementById('rp-tl'),bodyText:document.querySelector('.vp')?document.querySelector('.vp').innerText.slice(0,1800):null}});
 res.api=await p.evaluate(async()=>{const v=await (await fetch('/api/viewport')).json();return{nSlots:v.nSlots,slots:v.slots.length,api:v.api,build:v.build,started:v.started}});
 // replay
 const clock=async()=>await p.$eval('#rp-clock',e=>e.textContent);
 await p.fill('#rp-time','17:00:00'); await p.dispatchEvent('#rp-time','change'); await p.waitForTimeout(1500); res.jump1=await clock();
 res.speed={};
 for(const sp of ['1','10','60','600']){
   await p.fill('#rp-time','17:00:00'); await p.dispatchEvent('#rp-time','change'); await p.waitForTimeout(1200);
   await p.click(`[data-sp="${sp}"]`); 
   const pl=await p.$eval('#rp-play',e=>e.textContent); if(pl==='Play') await p.click('#rp-play');
   const t0=await p.$eval('#rp-time',e=>e.value); const w0=Date.now(); await p.waitForTimeout(3000); const t1=await p.$eval('#rp-clock',e=>e.textContent); const t1b=await p.$eval('#rp-time',e=>e.value); const w1=Date.now();
   await p.click('#rp-play'); res.speed[sp]={start:t0,clockAfter:t1,timeBoxAfter:t1b,wallS:(w1-w0)/1000,pressed:await p.$eval(`[data-sp="${sp}"]`,e=>e.getAttribute('aria-pressed'))};
 }
 // slider
 await p.evaluate(()=>{const s=document.getElementById('rp-scrub');s.value=String(20*3600);s.dispatchEvent(new Event('input',{bubbles:true}))}); await p.waitForTimeout(1200); res.slider20h=await clock();
 // timeline click at 50%
 const bb=await (await p.$('#rp-tl')).boundingBox(); await p.mouse.click(bb.x+bb.width*0.75,bb.y+bb.height/2); await p.waitForTimeout(1200); res.tlClick75=await clock(); res.tlTimeBox=await p.$eval('#rp-time',e=>e.value);
 res.tlcanvas=bb;
 await p.screenshot({path:OUT+'/page-replay.png',fullPage:true});
 res.consoleErrors=cons; res.nonGet=reqs;
 await b.close(); fs.writeFileSync(OUT+'/ui-check.json',JSON.stringify(res,null,1)); console.log(JSON.stringify(res,null,1));
})().catch(e=>{console.error('FAILED',e.message);process.exit(1)});
