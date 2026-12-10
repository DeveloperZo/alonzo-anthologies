const fs=require('fs'),path=require('path'),cp=require('child_process');
const S='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(S,'.browsers');
const {chromium}=require(path.join(S,'node_modules','playwright'));
const T=process.argv[2]; const key=fs.readFileSync(path.join(T,'sec','studio-key-4391'),'utf8').trim(); const res={};
const pid=()=>cp.execSync('powershell -NoProfile -Command "(Get-NetTCPConnection -LocalPort 4391 -State Listen).OwningProcess"').toString().trim();
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext(); await ctx.addCookies([{name:'studio_k',value:key,url:'http://127.0.0.1:4391'}]);
 const p=await ctx.newPage(); await p.goto('http://127.0.0.1:4391/#viewport'); await p.waitForTimeout(4000);
 await p.evaluate(()=>{window.__marker=1}); res.pid0=pid(); res.build0=await p.evaluate(async()=>(await (await fetch('/api/viewport')).json()).build);
 res.signed0=await p.evaluate(async()=>(await fetch('/api/viewport')).status);
 // A: server change
 fs.appendFileSync(path.join(T,'server.js'),'\n// c1 test touch\n'); await p.waitForTimeout(9000);
 res.pid1=pid(); res.markerAfterServerChange=await p.evaluate(()=>window.__marker||null).catch(e=>'nav:'+e.message.slice(0,40));
 res.signed1=await p.evaluate(async()=>(await fetch('/api/viewport')).status).catch(e=>'err');
 res.build1=await p.evaluate(async()=>(await (await fetch('/api/viewport')).json()).build).catch(e=>'err'); res.hash1=await p.evaluate(()=>location.hash);
 // B: version.json change only
 await p.evaluate(()=>{window.__marker2=1}); fs.writeFileSync(path.join(T,'public','version.json'),JSON.stringify({v:new Date().toISOString()})); await p.waitForTimeout(6000);
 res.markerAfterVersion=await p.evaluate(()=>window.__marker2||null); res.hash2=await p.evaluate(()=>location.hash); res.signed2=await p.evaluate(async()=>(await fetch('/api/viewport')).status);
 // C: viewport.js (page) change -> build hash
 await p.evaluate(()=>{window.__marker3=1}); fs.appendFileSync(path.join(T,'public','viewport.js'),'\n// c1\n'); await p.waitForTimeout(8000);
 res.markerAfterViewportJs=await p.evaluate(()=>window.__marker3||null); res.build3=await p.evaluate(async()=>(await (await fetch('/api/viewport')).json()).build); res.footer=await p.evaluate(()=>(document.getElementById('vp-build')||{}).innerText);
 await b.close(); fs.writeFileSync(process.argv[3]+'/C2-private-copy.json',JSON.stringify(res,null,1)); console.log(JSON.stringify(res,null,1));
})().catch(e=>{console.error('FAILED',e.message);process.exit(1)});
