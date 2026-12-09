const fs=require('fs'),os=require('os'),path=require('path');process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(__dirname,'..','.browsers');
const {chromium}=require(path.join(__dirname,'..','node_modules','playwright'));const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
(async()=>{const errs=[],b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
const p=await (await b.newContext({storageState:st,viewport:{width:1600,height:1000}})).newPage();p.on('console',m=>m.type()==='error'&&errs.push(m.text()));p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(4000);const f=p.frames().find(x=>/layers\.html/.test(x.url()));
const d=new Date();const hm=(process.argv[3]||'20:25').split(':').map(Number);d.setHours(hm[0],hm[1],0,0);if(d.getTime()>Date.now())d.setDate(d.getDate()-1);const t=d.getTime()/1000;const dayS=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');await f.evaluate(async s=>{if(s!==dayStr()){el('hDay').value=s;await loadStrip(s);}},dayS);
await f.evaluate(t=>setAt(t),t);await p.waitForTimeout(1500);await f.evaluate(()=>{HS.speed=60;play();});
for(let i=0;i<8;i++){await p.waitForTimeout(600);await p.screenshot({path:`${out}/motion-${i}.png`});}
await f.evaluate(()=>stopPlay());
await f.hover('#c-lemonpepper-kiro');await p.waitForTimeout(400);await p.screenshot({path:`${out}/hover-chip.png`});
const sb=await f.locator('#strip').boundingBox();await p.mouse.move(sb.x+sb.width*0.9,sb.y+sb.height/2);await p.waitForTimeout(400);await p.screenshot({path:`${out}/hover-strip.png`});
await p.mouse.move(sb.x+sb.width*0.2,sb.y+sb.height/2);await p.waitForTimeout(400);await p.screenshot({path:`${out}/hover-strip-notrec.png`});
await f.click('#p-claude');await p.waitForTimeout(1500);await p.screenshot({path:`${out}/panel-claude.png`});
console.log(JSON.stringify({errs}));await b.close();})();
