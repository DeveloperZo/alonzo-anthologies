const fs=require('fs'),os=require('os'),path=require('path');process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(__dirname,'..','.browsers');
const {chromium}=require(path.join(__dirname,'..','node_modules','playwright'));const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
(async()=>{const errs=[],b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
const p=await (await b.newContext({storageState:st,viewport:{width:1600,height:1000}})).newPage();p.on('console',m=>m.type()==='error'&&errs.push(m.text()));p.on('pageerror',e=>errs.push(e.message+' | '+String(e.stack).split('\n').slice(1,3).join(' ')));
await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(4000);const f=p.frames().find(x=>/layers\.html/.test(x.url()));
const out={};for(const id of ['c-lemonpepper-kiro','p-kiro','rt-home','res-prem']){await f.click('#'+id);await p.waitForTimeout(300);out[id]=await f.evaluate(()=>({t:document.getElementById('iTitle').textContent,rows:document.querySelectorAll('#iBody .irow').length,open:!document.getElementById('info').hidden}));if(id==='p-kiro')await p.screenshot({path:'evidence/overnight/vp-detail-kiro.png'});await p.keyboard.press('Escape');}
out.errs=errs;console.log(JSON.stringify(out,null,1));await b.close();})();

