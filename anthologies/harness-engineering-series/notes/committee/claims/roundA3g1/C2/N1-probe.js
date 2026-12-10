const fs=require('fs'),cp=require('child_process');const s='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/public/';
const key=fs.readFileSync(process.env.USERPROFILE+'/.studio/secrets/studio-key-4321','utf8').trim();
const set=new Set();for(const f of ['index.html','app.js','livereload.js','ideLink.js','poc/layers.html','md.js','runmodel.js']){const t=fs.readFileSync(s+f,'utf8');for(const m of t.matchAll(/['"`](\/(?:api\/|[A-Za-z0-9_.-]+\.(?:js|css|json|ico|svg|png|html))[A-Za-z0-9_./?=&-]*)/g))set.add(m[1]);}
set.add('/');set.add('/favicon.ico');
(async()=>{for(const u of [...set].sort()){try{const r=await fetch('http://127.0.0.1:4321'+u,{headers:{'x-studio-key':key},redirect:'manual',signal:AbortSignal.timeout(12000)});console.log(r.status,u)}catch(e){console.log('ERR',u,e.message)}}})();
