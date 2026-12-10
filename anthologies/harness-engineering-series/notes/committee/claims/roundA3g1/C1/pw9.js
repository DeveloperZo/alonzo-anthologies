const { chromium } = require('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/node_modules/playwright');
const fs=require('fs'),os=require('os'); const key=fs.readFileSync(os.homedir()+'/.studio/secrets/studio-key-4321','utf8').trim(); const out=process.argv[2];
(async()=>{ const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1440,height:900}}); await ctx.addCookies([{name:'studio_k',value:key,url:'http://127.0.0.1:4321'}]);
const p=await ctx.newPage(); await p.goto('http://127.0.0.1:4321/poc/layers.html',{waitUntil:'networkidle'}); await p.waitForTimeout(4000);
const box=await p.locator('#strip').boundingBox(); const res=[];
for(const fx of [0.80,0.86,0.91]){ await p.mouse.click(box.x+box.width*fx,box.y+box.height/2); await p.waitForTimeout(3000);
 res.push(await p.evaluate(async()=>{const at=HS.at; const api=await fetch('/api/viewport/live?at='+at).then(r=>r.json()); const row=[...document.querySelectorAll('#res-home, .r, div')].find(e=>false); const txt=document.body.innerText.replace(/\s+/g,' '); const m=txt.match(/requests\s+([\d,]+)/); return {at,reqDom:m&&m[1],reqApi:api.home.requests,hbarText:(document.getElementById('hbar')||{}).innerText}})); }
fs.writeFileSync(out+'/l8-requests.json',JSON.stringify(res,null,1)); await b.close(); })();
