// PRIVATE copy (4399) now isolated (whlDir -> lab stubs that only echo). T2 re-check: content-type handling with and without content-length.
const fs=require('fs'),http=require('http');
const key=fs.readFileSync('F:\\Programming\\_c3lab\\sec\\studio-key-4399','utf8').trim();
const rq=(path,body,ct,cl)=>new Promise(r=>{const h={cookie:'studio_k='+key};if(ct)h['content-type']=ct;if(cl&&body!=null)h['content-length']=Buffer.byteLength(body);const q=http.request({host:'127.0.0.1',port:4399,path,method:'POST',headers:h},res=>{let b='';res.on('data',c=>b+=c);res.on('end',()=>r(res.statusCode+' '+b.slice(0,110)))});q.on('error',e=>r('ERR '+e.message));if(body!=null)q.write(body);q.end();});
(async()=>{const out=[];const log=l=>{out.push(l);console.log(l)};log('start '+new Date().toISOString());
for(const w of ['start','stop']){const good='{"confirm":"'+w+'"}';
for(const [n,b,ct,cl] of [['text/plain + content-length',good,'text/plain',1],['text/plain chunked',good,'text/plain',0],['no content-type + content-length',good,null,1],['no content-type chunked',good,null,0],['form + content-length','confirm='+w,'application/x-www-form-urlencoded',1],['malformed JSON + content-length','{"confirm":','application/json',1],['JSON null + content-length','null','application/json',1],['no confirm + content-length','{}','application/json',1]])
 log(`POST /api/factory/${w} [${n}] -> `+await rq('/api/factory/'+w,b,ct,cl));}
log('end '+new Date().toISOString());fs.writeFileSync(__dirname+'\\T2b-priv-output.txt',out.join('\n'));})();
