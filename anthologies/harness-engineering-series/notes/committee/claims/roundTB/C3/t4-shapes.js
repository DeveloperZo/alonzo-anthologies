// T4 part 2: packet/card key shapes with real ids (GET live only).
const fs=require('fs'),http=require('http'),os=require('os'),path=require('path');
const key=fs.readFileSync(path.join(os.homedir(),'.studio','secrets','studio-key-4321'),'utf8').trim();
const get=(p)=>new Promise(r=>http.get({host:'127.0.0.1',port:4321,path:p,headers:{cookie:'studio_k='+key}},res=>{let b='';res.on('data',c=>b+=c);res.on('end',()=>{let j=null;try{j=JSON.parse(b)}catch{}r({s:res.statusCode,b,j})})}));
const ABS=/[A-Za-z]:[\\\/]|\\\\[A-Za-z]/;
(async()=>{const out=[];const log=l=>{out.push(l);console.log(l)};log('start '+new Date().toISOString());
const st=(await get('/api/factory/stories')).j;const list=Array.isArray(st)?st:st.stories;
for(const s of list){log('story '+s.id+' file='+s.file+' docs='+JSON.stringify(s.docs).slice(0,200));
 for(const d of (s.docs||[]).slice(0,3)){const nm=typeof d==='string'?d:d.name;const r=await get('/api/factory/packet?id='+encodeURIComponent(s.id)+'&name='+encodeURIComponent(nm));
  const nonText=r.j?JSON.stringify({...r.j,text:undefined}):r.b;log(` packet ${s.id}/${nm} -> ${r.s} keys=${r.j?Object.keys(r.j).join(','):''} absOutsideText=${ABS.test(nonText)} ${r.j&&r.j.error?r.j.error:''}`);}}
const belt=(await get('/api/factory/belt')).j;const ids=new Set();
(function walk(o,p){if(!o||typeof o!=='object')return;if(Array.isArray(o))return o.forEach(x=>walk(x,p));if(o.id&&(p==='cards'||/card/i.test(o.kind||o.type||o.lane||'')))ids.add(o.id);for(const [k,v] of Object.entries(o))walk(v,k);})(belt,'');
ids.clear();const items=(belt.lanes.cards&&belt.lanes.cards.packages)||[];log('card lane count '+items.length);
log('card lane item keys '+(items[0]?Object.keys(items[0]).join(','):'none'));
for(const it of items.slice(0,6))ids.add(it.id+'|'+(it.root||''));
let n=0;for(const x of ids){if(n++>=6)break;const [id,root]=x.split('|');const r=await get('/api/factory/card?id='+encodeURIComponent(id)+(root?'&root='+encodeURIComponent(root):''));const nd=r.j?JSON.stringify({...r.j,diff:undefined}):r.b;log(` card ${id} -> ${r.s} keys=${r.j?Object.keys(r.j).join(','):''} judge=${r.j&&r.j.judge?Object.keys(r.j.judge).join(','):'-'} absOutsideDiff=${ABS.test(nd)} ${r.j&&r.j.error?r.j.error:''}`);}
const vs=(await get('/api/viewport/factory/status')).j;log('viewport/factory/status keys '+Object.keys(vs).join(','));
log('end '+new Date().toISOString());fs.writeFileSync(__dirname+'\\T4-shapes-output.txt',out.join('\n'));})();
