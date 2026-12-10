// T4: GET-only scan of live Factory APIs for absolute paths; packet/card key shapes; bad ids. Key read at runtime, never printed.
const fs=require('fs'),http=require('http'),os=require('os'),path=require('path');
const key=fs.readFileSync(path.join(os.homedir(),'.studio','secrets','studio-key-4321'),'utf8').trim();
const get=(p)=>new Promise(r=>http.get({host:'127.0.0.1',port:4321,path:p,headers:{cookie:'studio_k='+key}},res=>{let b='';res.on('data',c=>b+=c);res.on('end',()=>{let j=null;try{j=JSON.parse(b)}catch{}r({s:res.statusCode,b,j})})}).on('error',e=>r({s:'ERR',b:e.message})));
const ABS=/(?:[A-Za-z]:[\\\/]|\\\\[A-Za-z]|(?:^|["\s(])\/(?:Users|home|mnt|var|tmp|etc|opt)\/)/;
function scan(o,where,hits,skip){if(o==null)return;if(typeof o==='string'){if(ABS.test(o))hits.push(where+': '+o.slice(0,140));return;}if(Array.isArray(o)){o.forEach((x,i)=>scan(x,where+'['+i+']',hits,skip));return;}if(typeof o==='object')for(const k of Object.keys(o)){if(skip&&skip(k,where))continue;scan(o[k],where+'.'+k,hits,skip);}}
(async()=>{const out=[];const log=l=>{out.push(l);console.log(l)};log('start '+new Date().toISOString());
const stories=await get('/api/factory/stories');const sj=stories.j;const list=Array.isArray(sj)?sj:(sj&&(sj.stories||sj.items))||[];
log('stories '+stories.s+' count '+list.length+' first keys '+(list[0]?Object.keys(list[0]).join(','):''));
const belt=await get('/api/factory/belt');const bj=belt.j||{};
const cards=[].concat(bj.cards||[],bj.packages||[]).filter(x=>x&&x.kind!=='job');
log('belt '+belt.s+' top keys '+Object.keys(bj).join(','));
const eps=['/api/factory/status','/api/factory/stories','/api/factory/belt','/api/factory/floor','/api/viewport/factory/status','/api/viewport/factory/jobs','/api/viewport/factory/output'];
// days for floor
for(const d of ['2026-12-08','2026-12-02','2026-11-23'])eps.push('/api/factory/floor?day='+d);
// packets: try first stories' docs
const sids=list.slice(0,6).map(s=>s.id).filter(Boolean);
for(const id of sids){eps.push('/api/factory/packet?id='+encodeURIComponent(id));}
const cardIds=[];(function walk(o){if(!o||typeof o!=='object')return;if(Array.isArray(o))return o.forEach(walk);if(o.id&&/card/i.test(String(o.kind||o.type||'')))cardIds.push(o.id);Object.values(o).forEach(walk);})(bj);
for(const id of [...new Set(cardIds)].slice(0,5))eps.push('/api/factory/card?id='+encodeURIComponent(id));
const shapes={};
for(const e of eps){const r=await get(e);const hits=[];
  // file contents are allowed: packet .text, card .diff
  scan(r.j,'$',hits,(k)=>k==='text'||k==='diff');
  if(r.j==null&&r.s===200)scan(r.b,'$raw',hits);
  log(`GET ${e} -> ${r.s} bytes=${r.b.length} absPaths=${hits.length}`+(hits.length?'\n   '+hits.slice(0,4).join('\n   '):''));
  if(/packet|card/.test(e)&&r.j)shapes[e]={keys:Object.keys(r.j),judge:r.j.judge&&typeof r.j.judge==='object'?Object.keys(r.j.judge):undefined,docs:Array.isArray(r.j.docs)?Object.keys(r.j.docs[0]||{}):undefined};
}
log('shapes '+JSON.stringify(shapes));
// packet with a doc name
for(const id of sids.slice(0,2)){const r=await get('/api/factory/packet?id='+encodeURIComponent(id));const docs=r.j&&(r.j.docs||r.j.files);if(Array.isArray(docs)&&docs[0]){const nm=docs[0].name||docs[0];const d=await get('/api/factory/packet?id='+encodeURIComponent(id)+'&name='+encodeURIComponent(nm));const hits=[];scan(d.j,'$',hits,k=>k==='text');log(`packet doc ${id}/${nm} -> ${d.s} keys=${d.j?Object.keys(d.j).join(','):''} absPaths=${hits.length}`);}}
// bad ids
const bad=['..','.','','%2e%2e','%2E%2E%2F','..%2F..%2Fsecrets','a%5Cb','..\\x','C%3A%5CWindows','%2FUsers%2Fawill','/etc/passwd','F:/Programming','\\\\host\\share','a/../b','%00'];
for(const ep of ['packet','card'])for(const b of bad){const r=await get(`/api/factory/${ep}?id=${b.replace(/\\/g,'%5C').replace(/ /g,'%20')}`);log(`bad ${ep} id=${JSON.stringify(b)} -> ${r.s} ${r.b.slice(0,80)}`);}
// name param on a real id
if(sids[0])for(const b of ['..','..%2F..%2Fx','C%3A%5Cx','%5Cx']){const r=await get(`/api/factory/packet?id=${encodeURIComponent(sids[0])}&name=${b}`);log(`bad packet name=${b} -> ${r.s} ${r.b.slice(0,80)}`);}
// root param on card
{const r=await get('/api/factory/card?id=x&root=C%3A%5CWindows');log('card root=C:\\Windows -> '+r.s+' '+r.b.slice(0,80));}
log('control (should find abs path): '+(ABS.test('F:\\Programming\\x')&&!ABS.test('williams-home-library\\Factory')));
log('end '+new Date().toISOString());fs.writeFileSync(__dirname+'\\T4-scan-output.txt',out.join('\n'));})();
