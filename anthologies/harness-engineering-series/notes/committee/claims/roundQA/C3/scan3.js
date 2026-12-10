const fs=require('fs'),os=require('os'),path=require('path'),http=require('http');
const key=fs.readFileSync(path.join(os.homedir(),'.studio','secrets','studio-key-4321'),'utf8').trim();
const out=__dirname;
function get(p){return new Promise(r=>{http.get({host:'127.0.0.1',port:4321,path:p,headers:{'x-studio-key':key}},res=>{let b='';res.on('data',d=>b+=d);res.on('end',()=>r({code:res.statusCode,body:b}))}).on('error',e=>r({code:0,body:String(e)}))})}
const re=[/[A-Za-z]:[\\\/]/,/\\\\[\w.$-]+\\/,/\\Users\\/i,/\/Users\//,/(^|[\s"'(=:])\/(home|etc|var|usr|opt|mnt|tmp|Volumes)\//];
function scan(v,p,hits){if(typeof v==='string'){for(const x of re) if(x.test(v)){hits.push(p+' => '+v.slice(0,160));break}} else if(Array.isArray(v)) v.forEach((e,i)=>scan(e,p+'['+i+']',hits)); else if(v&&typeof v==='object') for(const k in v){scan(v[k],p+'.'+k,hits)}}
(async()=>{
 const b=JSON.parse(fs.readFileSync(path.join(out,'belt.json'),'utf8'));
 const cards=[];(function w(v){if(Array.isArray(v))v.forEach(w);else if(v&&typeof v==='object'){if(v.source==='card'&&v.id)cards.push({id:v.id,root:v.root});Object.values(v).forEach(w)}})(b);
 const seen=new Set();const rows=[];let all=[];
 for(const c of cards){const k=c.id+'|'+c.root;if(seen.has(k))continue;seen.add(k);
  for(const q of ['/api/factory/card?id='+encodeURIComponent(c.id)+'&root='+encodeURIComponent(c.root||''),'/api/factory/card?id='+encodeURIComponent(c.id)]){
   const r=await get(q);let j;try{j=JSON.parse(r.body)}catch{};const h=[];if(j)scan(j,'$',h);rows.push({id:c.id,withRoot:q.includes('root='),code:r.code,keys:j?Object.keys(j):null,hits:h.slice(0,4)});}}
 const summary={t:new Date().toISOString(),uniqueCards:seen.size,withHits:rows.filter(r=>r.hits.length),code200:rows.filter(r=>r.code===200).length,sample200:rows.find(r=>r.code===200)};
 fs.writeFileSync(path.join(out,'scan3.out.json'),JSON.stringify({summary,rows},null,1));
 console.log(JSON.stringify(summary,null,1));
 const r1=rows.find(r=>r.code===200);if(r1){const rr=await get('/api/factory/card?id='+encodeURIComponent(r1.id)+'&root='+encodeURIComponent(cards.find(c=>c.id===r1.id).root||''));const j=JSON.parse(rr.body);console.log(JSON.stringify(j).slice(0,900))}
})();
