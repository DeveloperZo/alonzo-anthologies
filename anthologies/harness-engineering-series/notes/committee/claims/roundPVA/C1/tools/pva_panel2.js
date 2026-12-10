const fs=require('fs'),os=require('os'),path=require('path');
const S='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
process.env.PLAYWRIGHT_BROWSERS_PATH=S+'/.browsers';const {chromium}=require(S+'/node_modules/playwright');
const key=fs.readFileSync(path.join(os.homedir(),'.studio','secrets','studio-key-4321'),'utf8').trim();
(async()=>{
 const b=await chromium.launch();const c=await b.newContext({viewport:{width:1280,height:900}});
 await c.addCookies([{name:'studio_k',value:key,domain:'127.0.0.1',path:'/'}]);
 const p=await c.newPage();await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(4000);const f=p.frames().find(x=>/layers\.html/.test(x.url()));
 const o={time:new Date().toISOString(),p:{}};
 const rd=()=>f.evaluate(()=>({infoOpen:!document.getElementById('info').hidden,count:document.getElementById('iCount').textContent,rows:document.querySelectorAll('#iReq .rq').length,reqVisible:!!document.getElementById('iReq').offsetParent,sample:[...document.querySelectorAll('#iReq .rq')].slice(0,2).map(e=>e.innerText.replace(/\s+/g,' ')),text:document.getElementById('info').innerText.replace(/\s+/g,' ').slice(0,300)}));
 for(const id of ['c-lemonpepper-studio','c-lemonpepper-claude','c-lemonpepper-kiro','c-lemonpepper-cursor']){await f.click('#'+id);await p.waitForTimeout(1200);o.p[id]=await rd();await p.keyboard.press('Escape');await p.waitForTimeout(250);}
 await f.click('#c-lemonpepper-factory');await p.waitForTimeout(1500);
 o.factory=await f.evaluate(()=>({open:!document.getElementById('drawer').hidden,rows:document.querySelectorAll('#drawer .rq, #drawer tr, #drawer li, #drawer .irow').length,text:document.getElementById('drawer').innerText.replace(/\s+/g,' ').slice(0,1200)}));
 const hd=await f.$('#dev-limesalt');if(hd){await hd.click();await p.waitForTimeout(800);o.limesalt=await rd();}
 console.log(JSON.stringify(o,null,1));await b.close();})();
