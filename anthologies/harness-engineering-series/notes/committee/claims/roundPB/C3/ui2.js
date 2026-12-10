const fs=require('fs'),os=require('os'),path=require('path');
const ST='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
process.env.PLAYWRIGHT_BROWSERS_PATH=ST+'/.browsers';
const {chromium}=require(ST+'/node_modules/playwright');
const OUT='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/notes/committee/claims/roundPB/C3';
const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
const KEY=rd('studio-key-4321'), B='http://127.0.0.1:4321', H={'x-studio-key':KEY}, NAME='test-c3-b1';
const res={};const log=(k,v)=>{res[k]=v;console.log(k,JSON.stringify(v));};
(async()=>{
 const get=async(u)=>await (await fetch(B+u,{headers:H})).json();
 const br=await chromium.launch(); const c0=await br.newContext(); await (await c0.newPage()).goto(rd('studio-login-4321.url')); const state=await c0.storageState(); await c0.close();
 const ctx=await br.newContext({storageState:state,viewport:{width:1500,height:950}}); const p=await ctx.newPage(); p.on('dialog',d=>d.accept().catch(()=>{}));
 await p.goto(B+'/#bots'); await p.waitForTimeout(3000); await p.screenshot({path:OUT+'/state-after-fail.png'});
 log('cards',await p.locator('.bv-card').count()); log('hash',await p.evaluate(()=>location.hash));
 log('testlink',await p.locator('#bv-tt').count());
 if(await p.locator('#bv-tt').count()){ log('tt_visible',await p.locator('#bv-tt').isVisible()); await p.evaluate(()=>document.querySelector('#bv-tt').click()); await p.waitForTimeout(800); }
 log('cards_after_show',await p.locator('.bv-card').count());
 await p.locator('.bv-card',{hasText:NAME}).first().click(); await p.waitForSelector('.bv-dhead',{timeout:15000});
 await p.waitForSelector('#bv-askq'); await p.fill('#bv-askq','Say hello.'); const t2=Date.now(); await p.click('#bv-askgo');
 await p.waitForFunction(()=>{const m=[...document.querySelectorAll('.bv-m.bot')].pop();return m&&m.textContent.trim().length>2&&!document.querySelector('.bv-tx:not([hidden])');},null,{timeout:180000}).catch(e=>log('askwait',e.message));
 log('B1_real_reply',{secs:(Date.now()-t2)/1000,reply:(await p.locator('.bv-m.bot').last().innerText().catch(()=>'')).replace(/\s+/g,' ').slice(0,200)}); await p.screenshot({path:OUT+'/talk.png'});
 const ths=await get('/api/threads?bot='+NAME); log('B1_threads',ths.map(x=>({id:x.id,state:x.state})));
 // T3
 await p.keyboard.press('Escape'); await p.waitForTimeout(500);
 const ok=await p.locator('.bv-dhead [data-cap=remember]').count(); log('capBtn',ok);
 if(ok){ const before=(await get('/api/bots')).find(b=>b.id===NAME).tools.join(','); const t3=Date.now(); await p.click('.bv-dhead [data-cap=remember]'); await p.waitForTimeout(1000);
  const after=(await get('/api/bots')).find(b=>b.id===NAME).tools.join(','); log('T3',{clicks:1,ms:Date.now()-t3,before,after,changed:before!==after}); await p.screenshot({path:OUT+'/ability.png'}); }
 // B4
 const mctx=await br.newContext({storageState:state,viewport:{width:390,height:844}}); const m=await mctx.newPage(); m.on('dialog',d=>d.accept().catch(()=>{}));
 await m.goto(B+'/#bots'); await m.waitForSelector('.bv-card',{timeout:20000});
 const ov1=await m.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));
 await m.screenshot({path:OUT+'/phone-gallery.png'});
 await m.locator('.bv-card').first().click(); await m.waitForSelector('.bv-dhead'); const ov2=await m.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));
 await m.screenshot({path:OUT+'/phone-botpage.png'});
 await m.click('#bv-talk'); await m.waitForTimeout(700); const talkEl=await m.evaluate(()=>{const e=document.querySelector('.bv-drawer');return e?{cls:e.className,on:e.classList.contains('on'),left:Math.round(e.getBoundingClientRect().left)}:null;});
 const ov3=await m.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth})); await m.screenshot({path:OUT+'/phone-talk-open.png'});
 await m.keyboard.press('Escape'); await m.waitForTimeout(700); const talkAfter=await m.evaluate(()=>{const e=document.querySelector('.bv-drawer');return e?{cls:e.className,on:e.classList.contains('on'),left:Math.round(e.getBoundingClientRect().left)}:null;});
 await m.goto(B+'/#bots'); await m.reload(); await m.waitForSelector('.bv-card');
 await m.evaluate(()=>document.activeElement&&document.activeElement.blur()); await m.keyboard.press('/'); const slash=await m.evaluate(()=>document.activeElement&&document.activeElement.id);
 await m.evaluate(()=>document.activeElement.blur()); await m.keyboard.press('c'); await m.waitForTimeout(600); const cc=await m.locator('#d-text').count();
 await m.goto(B+'/#bots'); await m.reload(); await m.waitForSelector('.bv-card'); await m.focus('.bv-card'); await m.keyboard.press('Enter'); await m.waitForTimeout(800); const ent=await m.locator('.bv-dhead').count();
 log('B4',{gallery:ov1,botpage:ov2,talkOpen:{talkEl,overflow:ov3},afterEsc:talkAfter,slashFocusedId:slash,cOpensCreate:cc>0,enterOpensCard:ent>0});
 await br.close(); fs.writeFileSync(OUT+'/ui2-result.json',JSON.stringify(res,null,1));
})().catch(e=>{console.error('FAILED',e.message,(e.stack||'').split('\n')[1]);process.exit(1);});


