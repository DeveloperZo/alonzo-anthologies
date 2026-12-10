const fs=require('fs'),os=require('os'),path=require('path'),http=require('http');
const key=fs.readFileSync(path.join(os.homedir(),'.studio','secrets','studio-key-4321'),'utf8').trim();
const out=__dirname;
function get(p){return new Promise(r=>{http.get({host:'127.0.0.1',port:4321,path:p,headers:{'x-studio-key':key}},res=>{let b='';res.on('data',d=>b+=d);res.on('end',()=>r({code:res.statusCode,body:b}))}).on('error',e=>r({code:0,body:String(e)}))})}
const re=[/[A-Za-z]:[\\\/]/,/\\\\[\w.$-]+\\/,/\\Users\\/i,/\/Users\//,/(^|[\s"'(=:])\/(home|etc|var|usr|opt|mnt|tmp|Volumes)\//];
function scan(v,p,hits){if(typeof v==='string'){for(const x of re) if(x.test(v)){hits.push(p+' => '+v.slice(0,120));break}} else if(Array.isArray(v)) v.forEach((e,i)=>scan(e,p+'['+i+']',hits)); else if(v&&typeof v==='object') for(const k in v){scan(v[k],p+'.'+k,hits)}}
(async()=>{
 const res=[];const t=new Date().toISOString();
 const st=JSON.parse(fs.readFileSync(path.join(out,'stories.json'),'utf8'));
 const ids=st.stories.map(s=>s.id);
 let n=0,hitsAll=[];
 // every story: packet for each doc, card
 for(const s of st.stories){
  for(const d of (s.docs||[])){const r=await get('/api/factory/packet?id='+encodeURIComponent(s.id)+'&name='+encodeURIComponent(d));n++;let j;try{j=JSON.parse(r.body)}catch{}const h=[];if(j)scan(j,'$',h);else h.push('nonjson '+r.body.slice(0,80));if(h.length)hitsAll.push({id:s.id,d,code:r.code,h:h.slice(0,3)});if(r.code!==200)hitsAll.push({id:s.id,d,code:r.code,note:'non200'})}
  const r=await get('/api/factory/card?id='+encodeURIComponent(s.id));n++;let j;try{j=JSON.parse(r.body)}catch{}const h=[];if(j)scan(j,'$',h);if(h.length)hitsAll.push({id:s.id,card:r.code,h:h.slice(0,3)});
 }
 res.push({t,storiesCount:ids.length,requests:n,hitsAll:hitsAll.slice(0,20),hitCount:hitsAll.length});
 const q5=await get('/api/factory/packet?id=M-MONO-016-s1&name=story.md');
 let j5;try{j5=JSON.parse(q5.body)}catch{}
 res.push({q5:{code:q5.code,keys:j5?Object.keys(j5):null,hasPath:j5?('path' in j5):null,body:q5.body.slice(0,300)}});
 const bad=['..','.','','%2e%2e','%2e','..%2f..','a%2f..%2fb','a\\b','C:%5Cx','%00'];
 const edge=[];
 for(const b of bad){for(const route of ['packet','card']){const q='/api/factory/'+route+'?id='+b+(route==='packet'?'&name=story.md':'');const r=await get(q);edge.push({q,code:r.code,body:r.body.slice(0,100)})}}
 for(const nm of ['../story.md','..','x.txt','events.jsonl','%2e%2e%2fstory.md','','C:%5Cwindows%5Cwin.ini']){const r=await get('/api/factory/packet?id='+encodeURIComponent(ids[0])+'&name='+nm);edge.push({q:'packet id0 name='+nm,code:r.code,body:r.body.slice(0,100)})}
 const cr=await get('/api/factory/card?id='+encodeURIComponent(ids[0])+'&root=C:%5CUsers');edge.push({q:'card root=C:\\Users',code:cr.code,body:cr.body.slice(0,150)});
 const c1=await get('/api/factory/card?id='+encodeURIComponent(ids[0]));fs.writeFileSync(path.join(out,'card0.json'),c1.body);
 res.push({edge});
 res.push({card0keys:Object.keys(JSON.parse(c1.body)),code:c1.code});
 fs.writeFileSync(path.join(out,'scan2.out.json'),JSON.stringify(res,null,1));
 console.log(JSON.stringify(res,null,1));
})();
