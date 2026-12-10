const fs=require('fs'),os=require('os'),path=require('path');const S=process.argv[2];process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(S,'.browsers');
const {chromium}=require(path.join(S,'node_modules','playwright'));const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
(async()=>{const b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
const p=await (await b.newContext({storageState:st})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(4000);
const f=p.frames().find(x=>/layers\.html/.test(x.url()));
const r=await f.evaluate(()=>{const t=Date.now()/1000;const before=S.packets.length;let err='';try{takeEvents([{route:'kiro',t,credits:2,tokens:null,app:'kiro',device:'lemonpepper'}]);}catch(e){err=String(e)}return {err,before,after:S.packets.length,kiro:S.packets.filter(x=>/kiro/.test(x.from+x.to+(x.app||''))).length};});
console.log(JSON.stringify({r,errs}));await b.close();})();
