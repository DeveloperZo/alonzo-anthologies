const fs=require('fs'),path=require('path');
const { chromium } = require(process.argv[2]+'/node_modules/playwright');
(async()=>{const t=process.argv[3];const key=fs.readFileSync(path.join(t,'sec','studio-key-4391'),'utf8').trim();
const b=await chromium.launch({executablePath:process.argv[4]});
const ctx=await b.newContext(); await ctx.addCookies([{name:'studio_k',value:key,url:'http://127.0.0.1:4391'}]); const pg=await ctx.newPage(); await pg.goto('http://127.0.0.1:4391/#viewport'); await pg.waitForTimeout(4000);
await ctx.clearCookies(); await ctx.addCookies([{name:'studio_k',value:'1'.repeat(48),url:'http://127.0.0.1:4391'}]); await pg.waitForTimeout(12000);
console.log('keyrefused',JSON.stringify(await pg.evaluate(()=>({fail:(document.querySelector('#vp-fail')||{}).innerText,hidden:(document.querySelector('#vp-fail')||{}).hidden,rp:(document.querySelector('#rp-msg')||{}).innerText}))));
await b.close();})().catch(e=>{console.error('ERR',e.message);process.exit(1)});
