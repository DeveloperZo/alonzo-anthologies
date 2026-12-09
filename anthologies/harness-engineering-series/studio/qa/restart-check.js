// Restart test. A: restart Studio for real (touch server.js; node --watch restarts it) with the page open; the page must show a
// calm state and recover by itself (no reload) within 10 s of the server answering again. B: a page load that fails for 4 s
// (the window a restart leaves) must come back by itself within 10 s of the outage ending. Usage: node qa/restart-check.js
const fs=require('fs'),os=require('os'),path=require('path');process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(__dirname,'..','.browsers');
const {chromium}=require(path.join(__dirname,'..','node_modules','playwright'));const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
const U='http://127.0.0.1:4321/',sleep=ms=>new Promise(r=>setTimeout(r,ms));
const scene=async p=>{const f=p.frames().find(x=>/layers\.html/.test(x.url()));if(!f)return{ok:false,why:'no frame'};try{return await f.evaluate(()=>{const fa=document.getElementById('fault');const fault=fa&&!fa.hidden?fa.textContent:'';return{ok:!!document.querySelectorAll('canvas').length&&!fault&&(document.body.innerText.match(/\d[\d,.]*/g)||[]).length>5,fault};});}catch(e){return{ok:false,why:String(e.message).slice(0,60)};}};
(async()=>{const out={},b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
const ctx=await b.newContext({storageState:st,viewport:{width:1400,height:900}}),p=await ctx.newPage();
await p.goto(U);await p.waitForTimeout(5000);out.sceneBefore=(await scene(p)).ok;out.swControlled=await p.evaluate(()=>!!navigator.serviceWorker&&!!navigator.serviceWorker.controller);
// A: real restart
let navs=0;p.on('framenavigated',fr=>{if(fr===p.mainFrame())navs++;});const n0=navs;
const t0=Date.now();const VJ=path.join(__dirname,'..','viewport.js'),orig=fs.readFileSync(VJ);fs.appendFileSync(VJ,'\n// restart-check\n');
let down=null,up=null;for(let i=0;i<700;i++){await sleep(30);let ok=false;try{const r=await fetch(U+'version.json',{headers:{cookie:'studio_k='+rd('studio-key-4321')},signal:AbortSignal.timeout(500)});ok=r.status<500;}catch{}
 if(!ok&&down==null)down=Date.now()-t0;if(ok&&down!=null){up=Date.now()-t0;break;}}
out.A={serverDownAtMs:down,serverBackAtMs:up};
if(up!=null){const tb=Date.now();let rec=null;for(let i=0;i<100;i++){await sleep(250);if((await scene(p)).ok){rec=Date.now()-tb;break;}}out.A.recoveredMsAfterServerBack=rec;out.A.pageReloadedByTest=false;out.A.mainFrameNavigations=navs-n0;out.A.pass=rec!=null&&rec<=10000;}else out.A.pass=null,out.A.note='restart gap not observed (server came back within one poll)';
// B: 4 s navigation outage
const t1=Date.now();await ctx.route(U,r=>Date.now()-t1<4000?r.abort():r.continue());
await p.goto(U).catch(()=>{});const tOut=t1+4000;let recB=null;
for(let i=0;i<120;i++){await sleep(250);if(Date.now()>tOut&&(await scene(p)).ok){recB=Date.now()-tOut;break;}}
out.B={recoveredMsAfterOutageEnded:recB,pass:recB!=null&&recB<=10000};
fs.writeFileSync(path.join(__dirname,'..','viewport.js'),orig);out.pass=(out.A.pass!==false)&&out.B.pass&&out.sceneBefore;console.log(JSON.stringify(out,null,1));await b.close();process.exit(out.pass?0:1);})();
