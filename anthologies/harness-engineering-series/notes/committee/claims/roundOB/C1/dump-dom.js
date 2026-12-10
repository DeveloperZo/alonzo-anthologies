const fs=require('fs'),os=require('os'),path=require('path');const S=process.argv[2];process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(S,'.browsers');
const {chromium}=require(path.join(S,'node_modules','playwright'));const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
(async()=>{const b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
const p=await (await b.newContext({storageState:st,viewport:{width:1600,height:1000}})).newPage();await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(7000);
const f=p.frames().find(x=>/layers\.html/.test(x.url()));
const o=await f.evaluate(()=>{const t=n=>(n?n.innerText:null);const d={time:new Date().toISOString(),body:document.body.innerText,yd:t(document.getElementById('ydelta'))};
d.chips=[...document.querySelectorAll('.chip,.prov,.dev,.card')].map(n=>({id:n.id,cls:n.className,text:n.innerText.replace(/\n/g,' | '),title:n.title||n.dataset.note||''}));
return d;});
fs.writeFileSync('live-dom.json',JSON.stringify(o,null,1));
// also 'now-86400' view is via API only
await p.screenshot({path:'live-1600.png'});await b.close();console.log(o.time);console.log(o.body.slice(0,2500));})();
