const fs=require('fs'),path=require('path'),http=require('http');
const L=path.join(process.env.KIROCREW_SCRATCH,'c1lab');
const key=fs.readFileSync(path.join(L,'secrets','studio-key-4391'),'utf8').trim();
const post=(p,ct,b,hdr)=>new Promise(r=>{const h={'x-studio-key':key,...(ct?{'content-type':ct}:{}),'content-length':Buffer.byteLength(b||'')};
 const q=http.request({host:'localhost',port:4391,method:'POST',path:p,headers:h},res=>{let o='';res.on('data',d=>o+=d);res.on('end',()=>r({s:res.statusCode,b:o.slice(0,160)}))});q.on('error',e=>r({s:'ERR '+e.message}));q.end(b||'');});
(async()=>{const out=[];
const cases=[['malformed JSON','application/json','{"confirm":'],['JSON null','application/json','null'],['non-JSON type (text/plain)','text/plain','confirm=start'],['non-JSON type w/ valid json text','text/plain','{"confirm":"__W__"}'],['no confirm word {}','application/json','{}'],['wrong confirm word','application/json','{"confirm":"nope"}'],['JSON array','application/json','[1]'],['JSON string','application/json','"start"'],['empty body, json type','application/json',''],['no content-type, empty body','','']];
for(const w of ['start','stop'])for(const [n,ct,b] of cases){const r=await post('/api/factory/'+w,ct,b.replace('__W__',w));out.push({at:new Date().toISOString(),route:w,case:n,http:r.s,body:r.b});}
// one accepted press per route on the PRIVATE copy (stub scripts only write a marker)
for(const w of ['start','stop']){const r=await post('/api/factory/'+w,'application/json',JSON.stringify({confirm:w}));out.push({at:new Date().toISOString(),route:w,case:'valid confirm (stub script)',http:r.s,body:r.b});}
fs.writeFileSync(path.join(L,'y2-results.json'),JSON.stringify(out,null,1));
for(const o of out)console.log(`${o.route} | ${o.case} | ${o.http} | ${o.body}`);})();
