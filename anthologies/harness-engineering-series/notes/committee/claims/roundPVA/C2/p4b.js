const fs=require('fs'),os=require('os'),path=require('path');const S='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';process.env.PLAYWRIGHT_BROWSERS_PATH=S+'/.browsers';
const {chromium}=require(S+'/node_modules/playwright');const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
(async()=>{const b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
const p=await (await b.newContext({storageState:st,viewport:{width:1600,height:1000}})).newPage();
await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(6000);const f=p.frames().find(x=>/layers\.html/.test(x.url()));
await f.click('#c-lemonpepper-factory');await p.waitForTimeout(2500);
console.log(JSON.stringify(await f.evaluate(()=>({drawer:el('drawer').innerText.slice(0,900),infoHidden:el('info').hidden})),null,1));
// device header click on offline limesalt
await f.evaluate(()=>{const s=document.getElementById('infoScrim');if(s)s.hidden=true;closeDrawer();});
try{await f.click('#dev-limesalt h2',{timeout:3000});await p.waitForTimeout(800);console.log('limesalt header click ->',JSON.stringify(await f.evaluate(()=>({info:!el('info').hidden,title:el('iTitle').textContent,note:el('iNote').textContent}))));}catch(e){console.log('limesalt click err',e.message.split('\n')[0])}
await b.close();})();
