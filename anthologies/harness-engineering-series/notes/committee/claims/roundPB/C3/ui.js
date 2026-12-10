// C3 user-proxy run on live 4321 via headless Playwright (browser tool needed a manual Allow). Never prints the key.
const fs=require('fs'),os=require('os'),path=require('path');
const ST='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
process.env.PLAYWRIGHT_BROWSERS_PATH=ST+'/.browsers';
const {chromium}=require(ST+'/node_modules/playwright');
const OUT='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/notes/committee/claims/roundPB/C3';
fs.mkdirSync(OUT,{recursive:true});
const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
const KEY=rd('studio-key-4321'), B='http://127.0.0.1:4321', H={'x-studio-key':KEY};
const res={console:[],t0:new Date().toISOString(),steps:{}};
const log=(k,v)=>{res.steps[k]=v;console.log(k,JSON.stringify(v));};
(async()=>{
 const get=async(u)=>await (await fetch(B+u,{headers:H})).json();
 const pre=(await get('/api/bots')).map(b=>b.id); log('bots_before',pre);
 if(pre.some(i=>/^test-/.test(i))){log('ABORT','test- bot exists');process.exit(2);}
 const br=await chromium.launch(); const c0=await br.newContext(); await (await c0.newPage()).goto(rd('studio-login-4321.url')); const state=await c0.storageState(); await c0.close();
 const ctx=await br.newContext({storageState:state,viewport:{width:1500,height:950}}); const p=await ctx.newPage();
 p.on('console',m=>m.type()==='error'&&res.console.push(m.text())); p.on('pageerror',e=>res.console.push('pageerror '+e.message)); p.on('dialog',d=>d.accept().catch(()=>{}));
 let clicks=0; const click=async(sel)=>{clicks++;await p.click(sel);};
 // T2: top token user on arrival (0 clicks)
 let t=Date.now(); await p.goto(B+'/#bots'); await p.waitForSelector('.bv-card'); await p.waitForSelector('.bv-fleet .bv-k');
 const fleet=await p.locator('#bv-fleet').innerText(); log('T2_fleet_text',{ms:Date.now()-t,text:fleet.replace(/\s+/g,' ').slice(0,300),clicks:0});
 await p.screenshot({path:OUT+'/gallery-arrival.png'});
 const ov=await get('/api/bots/overview'); log('T2_api_week_tokens',ov.map(o=>[o.id,o.week.reduce((s,x)=>s+x.tokens,0),o.today.tokens]));
 // T1/B1/B2: describe it -> draft -> rename -> edit unsaved -> test -> create
 const NAME='test-c3-b1'; t=Date.now(); clicks=0;
 await click('#bv-new'); await p.waitForSelector('#d-text');
 await p.fill('#d-text','a bot that reads a code folder and writes me a one-page summary'); // typing, not a click
 await click('#d-go'); await p.waitForSelector('#f-name',{timeout:60000}); const drafted=await p.inputValue('#f-name'); const dtools=await p.locator('.bv-tool input:checked').evaluateAll(e=>e.map(x=>x.value));
 log('B1_drafted',{ms:Date.now()-t,name:drafted,tools:dtools});
 await p.fill('#f-name',NAME); await p.fill('#f-ins','You are a test bot. Whatever the user says, reply with exactly one word: PINEAPPLE.'); await p.fill('#f-ex','Say hello.');
 const mid=await get('/api/bots'); log('B2_before_test_list',mid.map(b=>b.id));
 await click('#bv-psave'); // Test it now
 await p.waitForFunction(()=>{const m=[...document.querySelectorAll('.bv-chat .bv-m.bot')].pop();return m&&m.textContent.trim().length>2&&!document.querySelector('.bv-chat .bv-tx:not([hidden])');},null,{timeout:180000});
 const prevReply=(await p.locator('.bv-chat .bv-m.bot').last().innerText()).replace(/\s+/g,' ').slice(0,200);
 const mid2=await get('/api/bots'); const rawTry=fs.readdirSync(ST+'/bots').filter(f=>/^zz-try/.test(f));
 log('B2_preview',{reply:prevReply,hasPINEAPPLE:/PINEAPPLE/i.test(prevReply),apiBotsAfterPreview:mid2.map(b=>b.id),scratchFilesOnDisk:rawTry,savedExists:mid2.some(b=>b.id===NAME)});
 await p.screenshot({path:OUT+'/preview-unsaved.png'});
 await click('#bv-psave'); // Create bot
 await p.waitForFunction(()=>location.hash!==''&&document.querySelector('.bv-dhead'),null,{timeout:30000}).catch(()=>{});
 await p.waitForTimeout(1500);
 const mk=(await get('/api/bots')).find(b=>b.id===NAME); log('B1_created',{clicks,ms:Date.now()-t,bot:mk&&{id:mk.id,provider:mk.provider,model:mk.model,engine:mk.engine,tools:mk.tools}});
 await p.screenshot({path:OUT+'/created.png'});
 // ask via bot page
 if(mk){
  const t2=Date.now(); await p.goto(B+'/#bots'); await p.waitForSelector('.bv-card'); await p.locator('.bv-card',{hasText:NAME}).first().click().catch(()=>{});
  await p.waitForSelector('#bv-askq',{timeout:15000}).catch(()=>{});
  if(await p.locator('#bv-askq').count()){ await p.fill('#bv-askq','Say hello.'); await p.click('#bv-askgo');
   await p.waitForFunction(()=>{const m=[...document.querySelectorAll('.bv-m.bot')].pop();return m&&m.textContent.trim().length>2&&!document.querySelector('.bv-tx:not([hidden])');},null,{timeout:180000}).catch(()=>{});
   const rep=(await p.locator('.bv-m.bot').last().innerText().catch(()=>'')).replace(/\s+/g,' ').slice(0,200); log('B1_real_reply',{secs:(Date.now()-t2)/1000,reply:rep}); await p.screenshot({path:OUT+'/talk.png'}); }
  const ths=await get('/api/threads?bot='+NAME); log('B1_threads',ths.map(x=>({id:x.id,state:x.state})));
 }
 res.createdId=mk&&mk.id;
 // T3: change ability (1 click) on the test bot
 if(mk){ await p.goto(B+'/#bots'); await p.waitForSelector('.bv-card'); await p.locator('.bv-card',{hasText:NAME}).first().click(); await p.waitForSelector('.bv-dhead');
  const before=(await get('/api/bots')).find(b=>b.id===NAME).tools.join(','); const t3=Date.now(); await p.click('.bv-dhead [data-cap=remember]'); await p.waitForTimeout(1000);
  const after=(await get('/api/bots')).find(b=>b.id===NAME).tools.join(','); log('T3',{clicks:1,ms:Date.now()-t3,before,after,changed:before!==after}); await p.screenshot({path:OUT+'/ability.png'}); }
 // B4 phone width + keys
 const mctx=await br.newContext({storageState:state,viewport:{width:390,height:844}}); const m=await mctx.newPage(); m.on('dialog',d=>d.accept().catch(()=>{}));
 await m.goto(B+'/#bots'); await m.waitForSelector('.bv-card');
 const ov1=await m.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,bsw:document.body.scrollWidth}));
 await m.screenshot({path:OUT+'/phone-gallery.png'});
 await m.locator('.bv-card').first().click(); await m.waitForSelector('.bv-dhead'); const ov2=await m.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));
 await m.screenshot({path:OUT+'/phone-botpage.png'});
 await m.goto(B+'/#bots'); await m.reload(); await m.waitForSelector('.bv-card');
 await m.evaluate(()=>document.activeElement&&document.activeElement.blur()); await m.keyboard.press('/'); const slash=await m.evaluate(()=>document.activeElement&&document.activeElement.id);
 await m.evaluate(()=>document.activeElement.blur()); await m.keyboard.press('c'); await m.waitForTimeout(500); const cc=await m.locator('#d-text').count();
 await m.goto(B+'/#bots'); await m.reload(); await m.waitForSelector('.bv-card'); await m.focus('.bv-card'); await m.keyboard.press('Enter'); await m.waitForTimeout(800); const ent=await m.locator('.bv-dhead').count();
 // Escape closes Talk drawer
 await m.click('#bv-talk'); await m.waitForTimeout(600); const open1=await m.evaluate(()=>!!document.querySelector('.bv-talk, .bv-drawer, [class*=drawer]:not([hidden])'));
 const hadTx=await m.locator('.bv-talk:visible, .bv-drawer:visible').count(); await m.screenshot({path:OUT+'/phone-talk-open.png'});
 await m.keyboard.press('Escape'); await m.waitForTimeout(600); const hadTx2=await m.locator('.bv-talk:visible, .bv-drawer:visible').count();
 const ov3=await m.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));
 log('B4',{gallery:ov1,botpage:ov2,slashFocusedId:slash,cOpensCreate:cc>0,enterOpensCard:ent>0,drawerVisibleBefore:hadTx,drawerVisibleAfterEsc:hadTx2,afterEsc:ov3});
 res.consoleErrors=res.console; res.t1=new Date().toISOString();
 await br.close(); fs.writeFileSync(OUT+'/ui-result.json',JSON.stringify(res,null,1));
})().catch(e=>{console.error('FAILED',e.message,(e.stack||'').split('\n')[1]);fs.writeFileSync(OUT+'/ui-fail.txt',e.message+'\n'+e.stack);process.exit(1);});
