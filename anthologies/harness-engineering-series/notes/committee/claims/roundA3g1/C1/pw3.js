const { chromium } = require('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/node_modules/playwright');
const fs=require('fs'),os=require('os'); const key=fs.readFileSync(os.homedir()+'/.studio/secrets/studio-key-4321','utf8').trim(); const out=process.argv[2];
(async()=>{ const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1440,height:900}}); await ctx.addCookies([{name:'studio_k',value:key,url:'http://127.0.0.1:4321'}]);
const p=await ctx.newPage(); await p.goto('http://127.0.0.1:4321/poc/layers.html',{waitUntil:'networkidle'}); await p.waitForTimeout(4000);
const vis=async()=>p.evaluate(()=>{const v=e=>e&&e.offsetParent!==null&&getComputedStyle(e).display!=='none'; const ctl=document.getElementById('ctl'); return {badge:document.getElementById('badge').textContent,liveOn:document.getElementById('modeLive').classList.contains('on'),ctlVisible:v(ctl),ctlText:ctl&&ctl.innerText.replace(/\s+/g,' ').slice(0,200),modeBtns:[...document.querySelectorAll('.mode button')].map(b=>b.textContent+':'+v(b))}});
const live=await vis(); await p.screenshot({path:out+'/l2-live.png'});
await p.click('#modeSim'); await p.waitForTimeout(1500); const sim=await vis(); await p.screenshot({path:out+'/l2-sim.png'});
await p.click('#modeLive'); await p.waitForTimeout(1500); const back=await vis();
// L7: strip, ticks, play buttons, day picker
const l7=await p.evaluate(()=>({strip:!!document.getElementById('strip'),stripSvgOrCanvas:document.getElementById('strip')&&document.getElementById('strip').innerHTML.length,playBtns:[...document.querySelectorAll('button')].map(b=>b.textContent.trim()).filter(t=>/^(Play|1x|10x|60x|600x|Live)$/.test(t)),dayInput:[...document.querySelectorAll('input,select')].map(e=>e.id+':'+e.type).slice(0,10),html:document.getElementById('strip')?document.getElementById('strip').outerHTML.slice(0,600):null}));
fs.writeFileSync(out+'/l2-l7.json',JSON.stringify({live,sim,back,l7},null,1)); await b.close(); })();
