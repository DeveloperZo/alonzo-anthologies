const fs=require('fs'),os=require('os'),path=require('path');const S='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';process.env.PLAYWRIGHT_BROWSERS_PATH=S+'/.browsers';
const {chromium}=require(S+'/node_modules/playwright');const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
(async()=>{const b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
const p=await (await b.newContext({storageState:st,viewport:{width:1600,height:1000}})).newPage();
await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(5000);const f=p.frames().find(x=>/layers\.html/.test(x.url()));const out={};
for(const [day,hm,spd] of [['2026-12-08','20:25',60],['2026-12-08','20:25',600],['2026-12-09','00:05',60]]){
 const d=new Date(day+'T00:00:00');const [h,m]=hm.split(':').map(Number);d.setHours(h,m,0,0);
 await f.evaluate(async([day,t,spd])=>{el('hDay').value=day;await loadStrip(day);setAt(t);HS.speed=spd;play();},[day,d.getTime()/1000,spd]);await p.waitForTimeout(2500);await f.evaluate(()=>stopPlay());
 const snap=()=>f.evaluate(()=>{const c=document.body.cloneNode(true);c.querySelector('#hClock')&&c.querySelector('#hClock').remove();return c.innerText.replace(/\s+/g,' ');});
 const a=[];for(let i=0;i<5;i++){await p.waitForTimeout(1000);a.push(await snap());}
 const diffs=a.map((x,i)=>i&&x!==a[0]?x:null).filter(Boolean);
 let firstDiff=null;if(diffs.length){const x=diffs[0];let k=0;while(k<x.length&&x[k]===a[0][k])k++;firstDiff={at:k,was:a[0].slice(Math.max(0,k-60),k+60),now:x.slice(Math.max(0,k-60),k+60)};}
 out[day+' '+hm+' x'+spd]={frozen_all_page_text:diffs.length===0,len:a[0].length,firstDiff};}
console.log(JSON.stringify(out,null,1));await b.close();})();
