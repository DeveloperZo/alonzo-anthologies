const fs=require('fs'),os=require('os'),path=require('path');
const S='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(S,'.browsers');
const {chromium}=require(path.join(S,'node_modules','playwright'));
const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
const OUT=__dirname;
(async()=>{const b=await chromium.launch(),c0=await b.newContext();await (await c0.newPage()).goto(rd('studio-login-4321.url'));const st=await c0.storageState();await c0.close();
const p=await (await b.newContext({storageState:st,viewport:{width:1280,height:900}})).newPage();
await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(6000);const f=p.frames().find(x=>/layers\.html/.test(x.url()));const o={t:new Date().toISOString()};
await p.screenshot({path:path.join(OUT,'landing.png')});
o.nodes=await f.evaluate(()=>[...document.querySelectorAll('*')].filter(n=>n.children.length<4&&/cursor|openai/i.test(n.textContent||'')&&(n.textContent||'').length<260).map(n=>({id:n.id,cls:n.className&&n.className.baseVal===undefined?n.className:'',text:n.textContent.trim().slice(0,200),title:n.title||n.getAttribute('data-tip')||n.getAttribute('aria-label')||'',vis:!!(n.offsetWidth||n.offsetHeight)})).slice(0,40));
o.frontierBig=await f.evaluate(()=>{const r=[];document.querySelectorAll('#res-frontier,#res-total,[id^=res-]').forEach(n=>r.push({id:n.id,text:n.innerText.replace(/\n+/g,' | ').slice(0,200)}));return r;});
o.tab=await p.evaluate(()=>[...document.querySelectorAll('*')].filter(n=>/Total/.test(n.textContent||'')&&n.children.length<3&&(n.textContent||'').length<80).map(n=>n.textContent.trim()).slice(0,10));
o.hovers={};
for(const sel of ['#res-frontier']){const e=await f.$(sel);if(e){await e.hover();await p.waitForTimeout(600);o.hovers[sel]=await f.evaluate(()=>{const r=document.getElementById('rich');return r&&!r.hidden?r.innerText:null;});await p.screenshot({path:path.join(OUT,'hover-frontier.png')});}}
fs.writeFileSync(path.join(OUT,'dom.json'),JSON.stringify(o,null,1));console.log(JSON.stringify(o,null,1).slice(0,6000));await b.close();})().catch(e=>{console.error('FAIL',e.stack);process.exit(1)});
