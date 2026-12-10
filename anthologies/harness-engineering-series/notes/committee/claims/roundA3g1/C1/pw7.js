const { chromium } = require('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/node_modules/playwright');
const fs=require('fs'),os=require('os'); const key=fs.readFileSync(os.homedir()+'/.studio/secrets/studio-key-4321','utf8').trim(); const out=process.argv[2];
(async()=>{ const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1440,height:900}}); await ctx.addCookies([{name:'studio_k',value:key,url:'http://127.0.0.1:4321'}]);
const p=await ctx.newPage(); await p.goto('http://127.0.0.1:4321/poc/layers.html',{waitUntil:'networkidle'}); await p.waitForTimeout(6000);
const r=await p.evaluate(()=>{const o=[];document.querySelectorAll('[id^="c-"],[id^="p-"],[id^="dev-"]').forEach(e=>{const cs=getComputedStyle(e);o.push({id:e.id,cls:e.className,text:e.innerText.replace(/\s+/g,' ').slice(0,60),title:(e.title||'').slice(0,160),opacity:cs.opacity})});return o;});
fs.writeFileSync(out+'/l5-chips.json',JSON.stringify(r,null,1)); await b.close(); })();
