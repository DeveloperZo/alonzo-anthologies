const fs=require('fs'),path=require('path'),os=require('os');
const key=fs.readFileSync(path.join(os.homedir(),'.studio','secrets','studio-key-4321'),'utf8').trim();
const B='http://127.0.0.1:4321',S='F:\\Programming\\alonzo-anthologies\\anthologies\\harness-engineering-series\\studio';
const g=async(p)=>{const r=await fetch(B+p,{headers:{cookie:'studio_k='+key}});return r.json();};
const dayKey=(ts)=>{const d=new Date(ts);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
(async()=>{
 console.log('time',new Date().toISOString());
 const bots=await g('/api/bots');console.log('live /api/bots ids',bots.map(b=>b.id));
 const files=fs.readdirSync(S+'\\bots');console.log('files',files);
 const ov=await g('/api/bots/overview');const ovAll=await g('/api/bots/overview?tests=1');
 const td=S+'\\data\\threads';const th=fs.readdirSync(td).map(f=>{try{return JSON.parse(fs.readFileSync(path.join(td,f),'utf8'));}catch{return null;}}).filter(t=>t&&t.id);
 console.log('threads total',th.length,'with bot',th.filter(t=>t.bot).length);
 const tf=JSON.parse(fs.readFileSync(S+'\\data\\test-threads.json','utf8')).ids;console.log('tagged ids',Object.keys(tf).length);
 const isT=(t)=>!!tf[t.id]||/^(qa-|zz-|test-)/i.test(String(t.bot));
 console.log('threads flagged test by rule',th.filter(isT).length,'real',th.filter(t=>t.bot&&!isT(t)).length);
 const dist={};for(const t of th){const w=(tf[t.id]||{}).why||'(not tagged)';dist[w.slice(0,40)]=(dist[w.slice(0,40)]||0)+1;}console.log('tag reasons',dist);
 const days=Array.from({length:7},(_,i)=>dayKey(Date.now()-(6-i)*86400000));
 for(const withTests of [false,true]){const list=withTests?ovAll:ov;
  for(const b of list){const mine=th.filter(t=>t.bot===b.id&&(withTests||!isT(t)));let tok=0;for(const t of mine)for(const u of t.usage||[])if(dayKey(u.ts)===days[6])tok+=(u.prompt||0)+(u.output||0);
   const wk=mine.filter(t=>Date.parse(t.updated)>=Date.now()-7*864e5);
   const mism=(tok!==b.today.tokens)||(mine.length!==b.threads);
   console.log(withTests?'ALL':'REAL',b.id,'api threads',b.threads,'mine',mine.length,'api today tok',b.today.tokens,'mine',tok,'week failed api',b.week7.failed,'mine',wk.filter(t=>t.state==='failed').length,'MISMATCH',mism);}}
 // Builder 7-day tokens
 for(const id of ['builder']){const mine=th.filter(t=>t.bot===id&&!isT(t));let tk=0,tk14=0;const since=Date.now()-7*864e5;for(const t of mine)for(const u of t.usage||[]){const v=(u.prompt||0)+(u.output||0);tk14+=v;if(Date.parse(u.ts)>=since)tk+=v;}
  console.log('builder real threads',mine.length,'failed 7d',mine.filter(t=>t.state==='failed'&&Date.parse(t.updated)>=since).length,'failed all',mine.filter(t=>t.state==='failed').length,'tokens 7d (usage ts)',tk,'tokens all',tk14);
  const api=ov.find(b=>b.id===id);console.log('builder api: threads',api.threads,'week7',JSON.stringify(api.week7),'week tokens sum',api.week.reduce((s,x)=>s+x.tokens,0),JSON.stringify(api.week));
  console.log('builder states',JSON.stringify(mine.map(t=>t.state+'|'+String(t.updated).slice(0,10))));}
 // top by tokens
 console.log('top by today tokens',JSON.stringify(ov.map(b=>[b.id,b.today.tokens,b.week.reduce((s,x)=>s+x.tokens,0)])));
})();
