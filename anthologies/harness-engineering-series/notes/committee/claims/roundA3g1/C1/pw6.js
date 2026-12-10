const { chromium } = require('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/node_modules/playwright');
const fs=require('fs'),os=require('os'); const key=fs.readFileSync(os.homedir()+'/.studio/secrets/studio-key-4321','utf8').trim(); const out=process.argv[2];
(async()=>{ const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1440,height:900}}); await ctx.addCookies([{name:'studio_k',value:key,url:'http://127.0.0.1:4321'}]);
const p=await ctx.newPage(); await p.goto('http://127.0.0.1:4321/poc/layers.html',{waitUntil:'networkidle'}); await p.waitForTimeout(5000);
const rows=[]; let maxPk=0; for(let i=0;i<110;i++){ const r=await p.evaluate(()=>({t:new Date().toISOString(),seen:L.seen.size,pk:S.packets.length,pkdesc:S.packets.slice(0,3).map(x=>x.from+'>'+x.to+' leg'+x.leg+' size'+x.size)})); rows.push(r); await p.waitForTimeout(1000);} 
fs.writeFileSync(out+'/l6-orbs.json',JSON.stringify(rows.filter((r,i)=>i==0||r.seen!==rows[i-1].seen||r.pk>0),null,1)); await b.close(); })();
