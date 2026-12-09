const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
(async()=>{const OUT='F:\\Programming\\alonzo-anthologies\\anthologies\\harness-engineering-series\\studio\\evidence\\poc\\';
const b=await chromium.launch({channel:'msedge'});const c=await b.newContext({viewport:{width:1440,height:900}});
await c.addCookies([{name:'studio_k',value:fs.readFileSync(path.join(process.env.USERPROFILE,'.studio','secrets','studio-key-4321'),'utf8').trim(),domain:'127.0.0.1',path:'/'}]);
const p=await c.newPage();const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(1500);
console.log('default selected', await p.evaluate(()=>document.querySelector('[aria-selected=true]').dataset.poc), 'hash', await p.evaluate(()=>location.hash));
const fr=p.frames().find(f=>f.url().includes('/poc/C3'));
const sc=[['busy','Busy',12000],['quiet','Quiet',14000],['premium','Premium burst',1000],['laptop','Laptop online',12000],['cinnamon','cinnamonsugar added',12000]];
for(const [k,label,w] of sc){
 if(k==='quiet'||k==='laptop'||k==='cinnamon'||k==='busy'){}
 await fr.click('#ctl [data-sc="'+k+'"]');await p.waitForTimeout(w);
 const chk=await fr.evaluate(()=>{const s=__poc.sim;const h=s.callers.reduce((a,x)=>a+x.home,0),pr=s.callers.reduce((a,x)=>a+x.prem,0);return {homeSum:Math.round(h),homeTot:Math.round(s.tot.homeGen+s.tot.homePrompt),premSum:Math.round(pr),premTot:Math.round(s.tot.premGen+s.tot.premPrompt)}});
 console.log(k,JSON.stringify(chk));
 await p.screenshot({path:OUT+'C3-'+k+'.png'});
 if(k==='premium'){await p.waitForTimeout(8000);await p.screenshot({path:OUT+'C3-premium-9s.png'});}
}
console.log('errors',JSON.stringify(errs));await b.close()})()
