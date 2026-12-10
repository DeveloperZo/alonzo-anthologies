const fs=require('fs'),path=require('path');
const S='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(S,'.browsers');
const {chromium}=require(path.join(S,'node_modules','playwright'));
const T=process.argv[2],O=process.argv[3]; const key=fs.readFileSync(path.join(T,'sec','studio-key-4391'),'utf8').trim(); const res={};
const txt=async p=>await p.evaluate(()=>{const e=document.querySelector('.vp');return e?e.innerText.replace(/\n+/g,' | ').slice(0,900):document.body.innerText.slice(0,300)});
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1440,height:900}}); await ctx.addCookies([{name:'studio_k',value:key,url:'http://127.0.0.1:4391'}]);
 const p=await ctx.newPage(); await p.goto('http://127.0.0.1:4391/#viewport'); await p.waitForTimeout(7000);
 res.habaneroAndRecorderDown=await txt(p); await p.screenshot({path:O+'/C1-habanero-down.png'});
 await ctx.clearCookies(); await ctx.addCookies([{name:'studio_k',value:'0'.repeat(48),url:'http://127.0.0.1:4391'}]); await p.waitForTimeout(12000);
 res.keyRefused=await txt(p); await p.screenshot({path:O+'/C1-key-refused.png'});
 await b.close(); fs.writeFileSync(O+'/C1-faults.json',JSON.stringify(res,null,1)); console.log(JSON.stringify(res,null,1));
})().catch(e=>{console.error('FAILED',e.message);process.exit(1)});
