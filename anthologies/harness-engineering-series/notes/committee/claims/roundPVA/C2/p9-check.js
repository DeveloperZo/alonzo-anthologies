const fs=require('fs'),os=require('os'),path=require('path');const S='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';process.env.PLAYWRIGHT_BROWSERS_PATH=S+'/.browsers';
const {chromium}=require(S+'/node_modules/playwright');const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
(async()=>{const b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
const p=await (await b.newContext({storageState:st,viewport:{width:1600,height:1000}})).newPage();
await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(6000);const f=p.frames().find(x=>/layers\.html/.test(x.url()));const o=[];
const snap=async(label)=>{o.push(Object.assign({label,time:new Date().toISOString()},await f.evaluate(()=>{const tot=[...document.querySelectorAll('#bPrem .cl')].find(x=>/Total/.test(x.innerText));
 return {capPrem:el('capPrem').textContent,tPrem:el('tPrem').textContent,trP:el('trP').textContent,totalLine:tot?tot.querySelector('b').textContent:null,tTot:el('tTot').textContent,mode:HS.at==null?'live':'replay@'+new Date(HS.at*1000).toLocaleString('sv-SE')}})));};
await snap('live');
const pts=[['0','00:05'],['0','06:00'],['0','12:00'],['0','20:25'],['1','20:25'],['1','03:00'],['1','00:01']];
for(const [back,hm] of pts){const d=new Date(Date.now()-(+back)*86400000);const [h,m]=hm.split(':').map(Number);d.setHours(h,m,0,0);if(d.getTime()>Date.now()-60000)continue;
 const day=d.toLocaleDateString('sv-SE');await f.evaluate(async([day,t])=>{el('hDay').value=day;await loadStrip(day);setAt(t);},[day,d.getTime()/1000]);await p.waitForTimeout(2500);await snap(day+' '+hm);}
console.log(JSON.stringify(o,null,1));await b.close();})();
