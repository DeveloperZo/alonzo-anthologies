const fs=require('fs'),os=require('os'),path=require('path');const S='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';process.env.PLAYWRIGHT_BROWSERS_PATH=S+'/.browsers';
const {chromium}=require(S+'/node_modules/playwright');const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
(async()=>{const b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
const p=await (await b.newContext({storageState:st,viewport:{width:1600,height:1000}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(6000);const f=p.frames().find(x=>/layers\.html/.test(x.url()));const o={};
const read=async()=>f.evaluate(()=>({title:el('iTitle').textContent,count:el('iCount').textContent,hiddenCount:el('iCount').hidden,rows:el('iReq').querySelectorAll('.rq').length,more:!!el('iReq').querySelector('.more'),infoOpen:!el('info').hidden,drawerOpen:!el('drawer').hidden,kindsHidden:el('iKinds').hidden}));
const close=async()=>{await f.evaluate(()=>{el('info').hidden=true;var sc=document.getElementById('infoScrim');if(sc)sc.hidden=true;try{closeDrawer()}catch(e){}});};
for(const id of ['c-lemonpepper-claude','c-lemonpepper-kiro','c-lemonpepper-factory','c-lemonpepper-studio','c-lemonpepper-cursor','c-lemonpepper-openai','p-claude','p-kiro','p-cursor','p-openai','rt-home','res-total','res-home','res-prem','c-limesalt-claude','c-cinnamonsugar-claude']){
  const ex=await f.evaluate(i=>{const e=document.getElementById(i);if(!e)return 'missing';const r=e.getBoundingClientRect();return r.width>0?'visible':'hidden(w=0)';},id);
  if(ex!=='visible'){o[id]={element:ex};
    // reachable by code path anyway?
    try{await f.evaluate(i=>openInfo(i),id);await p.waitForTimeout(1500);o[id].viaOpenInfo=await read();}catch(e){o[id].err=e.message}await close();continue;}
  try{await f.click('#'+id,{timeout:3000});}catch(e){o[id]={err:'click: '+e.message.split('\n')[0]};continue}
  await p.waitForTimeout(2000);o[id]=await read();await close();}
// paging + filter on Kiro today (429 rows) and home Dec 8
await f.click('#p-kiro');await p.waitForTimeout(2000);o.kiro_p1=await read();
for(let i=0;i<3;i++){const has=await f.$('#iReq .more');if(!has)break;await f.click('#iReq .more');await p.waitForTimeout(1500);o['kiro_more'+(i+1)]=await read();}
await f.fill('#iQ','zzzz-no-such');await p.waitForTimeout(1200);o.kiro_filter_none=await read();
await f.fill('#iQ','');await p.waitForTimeout(1200);
// Dec 8 home: 1811 rows -> cap 500
await f.evaluate(async()=>{el('hDay').value='2026-12-08';await loadStrip('2026-12-08');});await p.waitForTimeout(1500);await close();
await f.click('#rt-home');await p.waitForTimeout(2000);o.d8_home1=await read();
for(let i=0;i<4;i++){const has=await f.$('#iReq .more');if(!has)break;await f.click('#iReq .more');await p.waitForTimeout(1500);o['d8_home_more'+(i+1)]=await read();}
o.d8_home_final_text=await f.evaluate(()=>el('iReq').innerText.slice(-200));
await f.fill('#iQ','studio');await p.waitForTimeout(1500);o.d8_home_filter_studio=await read();
o.errs=errs;console.log(JSON.stringify(o,null,1));await b.close();})();

