const fs=require('fs'),os=require('os'),path=require('path');
const S='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(S,'.browsers');
const {chromium}=require(path.join(S,'node_modules','playwright'));
const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
const OUT=__dirname;
(async()=>{const b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
const p=await (await b.newContext({storageState:st,viewport:{width:1280,height:900}})).newPage();
await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(5000);const f=p.frames().find(x=>/layers\.html/.test(x.url()));const o={t:new Date().toISOString(),panels:{}};
const ids=['c-lemonpepper-claude','c-lemonpepper-kiro','c-lemonpepper-studio','c-lemonpepper-factory','res-home','res-items','p-cursor','p-openai','c-limesalt-claude'];
for(const id of ids){
  await f.evaluate(()=>{document.getElementById('infoScrim')&&(document.getElementById('infoScrim').hidden=true);document.getElementById('info').hidden=true;document.getElementById('drawer').hidden=true;});
  const ok=await f.evaluate(i=>{const n=document.getElementById(i);if(!n)return false;n.click();return true;},id);
  await p.waitForTimeout(1800);
  const r=await f.evaluate(()=>({infoOpen:!document.getElementById('info').hidden,drawerOpen:!document.getElementById('drawer').hidden,title:document.getElementById('iTitle').textContent,count:document.getElementById('iCount').textContent,hidden:document.getElementById('iCount').hidden,rows:document.querySelectorAll('#iReq .rq').length,more:[...document.querySelectorAll('#info button')].map(x=>x.textContent.trim()).filter(t=>/more|show/i.test(t)),foot:(document.getElementById('iReq').innerText||'').slice(-160)}));
  o.panels[id]={clicked:ok,...r};
  if(id==='c-lemonpepper-claude'||id==='c-lemonpepper-kiro'){await p.screenshot({path:path.join(OUT,'panel-'+id+'.png')});}
}
// Show 200 more on kiro
await f.evaluate(()=>{document.getElementById('info').hidden=true;});await f.evaluate(()=>document.getElementById('c-lemonpepper-kiro').click());await p.waitForTimeout(1800);
o.more=[];for(let i=0;i<4;i++){const btn=await f.$('#info button:text-matches("more","i")');if(!btn){o.more.push('no more button');break;}const t=(await btn.textContent()).trim();await btn.click();await p.waitForTimeout(1500);o.more.push({clicked:t,rows:await f.evaluate(()=>document.querySelectorAll('#iReq .rq').length),count:await f.textContent('#iCount')});}
// Whole day
await f.evaluate(()=>{document.getElementById('info').hidden=true;const s=document.getElementById('infoScrim');if(s)s.hidden=true;});
o.zoom={before:await f.textContent('#hZoom'),visible:await f.evaluate(()=>!document.getElementById('hZoom').hidden)};
await p.screenshot({path:path.join(OUT,'strip-default.png')});
await f.evaluate(()=>document.getElementById('hZoom').click());await p.waitForTimeout(800);o.zoom.after=await f.textContent('#hZoom');o.zoom.wholeFlag=await f.evaluate(()=>HS.whole);await p.screenshot({path:path.join(OUT,'strip-whole.png')});
fs.writeFileSync(path.join(OUT,'P4-panels.json'),JSON.stringify(o,null,1));console.log(JSON.stringify(o,null,1));await b.close();})().catch(e=>{console.error('FAIL',e.stack);process.exit(1)});
