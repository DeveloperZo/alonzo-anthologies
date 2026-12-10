const { chromium } = require('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/node_modules/playwright');
const fs=require('fs'),os=require('os'); const key=fs.readFileSync(os.homedir()+'/.studio/secrets/studio-key-4321','utf8').trim(); const out=process.argv[2];
(async()=>{ const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1440,height:900}}); await ctx.addCookies([{name:'studio_k',value:key,url:'http://127.0.0.1:4321'}]);
const p=await ctx.newPage(); const seen=[];
p.on('response',async r=>{ if(r.url().includes('/api/viewport/live?')){ try{const j=await r.json(); seen.push({t:new Date().toISOString(),status:r.status(),home:j.home&&j.home.tokens,resHome:j.results&&j.results.home,total:j.results&&j.results.total,unatt:j.home&&j.home.by_app&&j.home.by_app.unattributed,items:j.results&&j.results.items&&j.results.items.total,claude:j.frontier&&j.frontier.claude&&j.frontier.claude.tokens,req:j.home&&j.home.requests});}catch(e){seen.push({err:String(e)})} }});
await p.goto('http://127.0.0.1:4321/poc/layers.html',{waitUntil:'networkidle'});
const dom=()=>p.evaluate(()=>({t:new Date().toISOString(),homeTok:document.getElementById('homeTok').textContent,tTot:document.getElementById('tTot').textContent,headline:document.getElementById('headline').textContent,bHome:document.getElementById('bHome').innerText.replace(/\s+/g,' '),bPrem:document.getElementById('bPrem').innerText.replace(/\s+/g,' '),perM:document.getElementById('perM').textContent,res:document.getElementById('res-total').innerText.replace(/\s+/g,' ')}));
const d=[]; for(const w of [1500,1500,1500,1500]){ await p.waitForTimeout(w); d.push(await dom()); }
await p.screenshot({path:out+'/l4-live-late.png'});
fs.writeFileSync(out+'/l4b-dom-vs-api.json',JSON.stringify({dom:d,api:seen.slice(0,8).concat(seen.slice(-2))},null,1)); await b.close(); })();

