const { chromium } = require('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/node_modules/playwright');
const fs=require('fs'); const os=require('os');
const key=fs.readFileSync(os.homedir()+'/.studio/secrets/studio-key-4321','utf8').trim();
const out=process.argv[2];
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1440,height:900}});
 await ctx.addCookies([{name:'studio_k',value:key,url:'http://127.0.0.1:4321'}]);
 const p=await ctx.newPage(); const log=[];
 p.on('console',m=>log.push({t:new Date().toISOString(),type:m.type(),text:m.text(),loc:m.location()}));
 p.on('response',r=>{ if(r.status()>=400) log.push({t:new Date().toISOString(),resp:r.status(),url:r.url().replace(/k=[0-9a-f]+/,'k=X')}); });
 p.on('requestfailed',r=>log.push({failed:r.url(),err:r.failure()&&r.failure().errorText}));
 p.on('pageerror',e=>log.push({pageerror:String(e)}));
 await p.goto('http://127.0.0.1:4321/',{waitUntil:'networkidle'}); await p.waitForTimeout(6000);
 const api=await p.evaluate(()=>fetch('/api/viewport/live').then(r=>r.json()));
 fs.writeFileSync(out+'/pw-api-at-shot.json',JSON.stringify(api));
 await p.screenshot({path:out+'/screen-landing.png'});
 const info=await p.evaluate(()=>({url:location.href,title:document.title,activeTab:[...document.querySelectorAll('[aria-selected=true],.active,.tab.on')].map(e=>e.textContent.trim().slice(0,30)).slice(0,6),iframes:[...document.querySelectorAll('iframe')].map(f=>f.src),text:document.body.innerText.slice(0,1500)}));
 fs.writeFileSync(out+'/pw-info.json',JSON.stringify(info,null,1));
 const fr=p.frames().find(f=>f.url().includes('layers.html')); 
 if(fr){ fs.writeFileSync(out+'/frame-text.txt',await fr.evaluate(()=>document.body.innerText)); }
 fs.writeFileSync(out+'/console.json',JSON.stringify(log,null,1));
 await b.close();
})();
