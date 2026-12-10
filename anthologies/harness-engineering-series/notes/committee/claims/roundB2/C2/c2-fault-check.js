const fs=require('fs'),path=require('path');
const { chromium } = require(process.argv[2]+'/node_modules/playwright');
(async()=>{const t=process.argv[3];const key=fs.readFileSync(path.join(t,'sec','studio-key-4391'),'utf8').trim();
const b=await chromium.launch({executablePath:process.argv[4]});
const rd=(pg)=>pg.evaluate(()=>({fail:(document.querySelector('#vp-fail')||{}).innerText,failHidden:(document.querySelector('#vp-fail')||{}).hidden,stage:(document.querySelector('#vp-stage')||{}).innerText&&1,build:(document.querySelector('#vp-build')||{}).innerText}));
// bad key
let ctx=await b.newContext(); await ctx.addCookies([{name:'studio_k',value:'0'.repeat(48),url:'http://127.0.0.1:4391'}]); let pg=await ctx.newPage(); await pg.goto('http://127.0.0.1:4391/#viewport'); await pg.waitForTimeout(5000);
console.log('badkey',JSON.stringify(await rd(pg)), 'url',pg.url());
// good key then wait
ctx=await b.newContext(); await ctx.addCookies([{name:'studio_k',value:key,url:'http://127.0.0.1:4391'}]); pg=await ctx.newPage(); await pg.goto('http://127.0.0.1:4391/#viewport'); await pg.waitForTimeout(4000);
console.log('ok',JSON.stringify(await rd(pg)));
fs.writeFileSync(path.join(t,'kill.flag'),'1'); await pg.waitForTimeout(9000);
console.log('down',JSON.stringify(await rd(pg)));
await pg.screenshot({path:process.argv[5]}); await b.close();})().catch(e=>{console.error('ERR',e.message);process.exit(1)});
