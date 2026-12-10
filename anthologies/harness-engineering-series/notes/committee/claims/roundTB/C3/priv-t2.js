// PRIVATE copy only (4399). T2: malformed bodies on /api/factory/start|stop. Never sends a valid confirm.
const fs=require('fs'),http=require('http');
const key=fs.readFileSync('F:\\Programming\\_c3lab\\sec\\studio-key-4399','utf8').trim();
const rq=(path,body,ct,extra)=>new Promise(r=>{const h={cookie:'studio_k='+key,...(extra||{})};if(ct)h['content-type']=ct;const q=http.request({host:'127.0.0.1',port:4399,path,method:'POST',headers:h},res=>{let b='';res.on('data',c=>b+=c);res.on('end',()=>r(res.statusCode+' '+b.slice(0,120)))});q.on('error',e=>r('ERR '+e.message));if(body!==null)q.write(body);q.end();});
(async()=>{const out=[];const log=l=>{out.push(l);console.log(l)};log('start '+new Date().toISOString());
const J='application/json';
const cases=[['malformed JSON','{"confirm":',J],['malformed JSON 2','not json at all',J],['JSON null','null',J],['JSON array','[]',J],['JSON string','"start"',J],['JSON number','5',J],['empty object','{}',J],['wrong confirm','{"confirm":"nope"}',J],['other word (stop on start)','{"confirm":"stop"}',J],['confirm word wrong type','{"confirm":["start"]}',J],['non-JSON ct text/plain','{"confirm":"start"}','text/plain'],['non-JSON ct form','confirm=start','application/x-www-form-urlencoded'],['no ct with body','{"confirm":"start"}',null],['empty body json ct','',J],['empty body no ct',null,null]];
for(const which of ['start','stop'])for(const [n,b,ct] of cases){
  const bd=(which==='stop'&&n==='other word (stop on start)')?'{"confirm":"start"}':(which==='stop'?(b&&b.replace('"start"','"stop"')):b);
  // never send a body that would be a valid confirm: skip any case where the JSON would equal the confirm word with JSON ct
  if(bd&&ct===J&&bd.replace(/\s/g,'')==='{"confirm":"'+which+'"}'){log(which+' '+n+': SKIPPED (would be a valid confirm)');continue;}
  log(`POST /api/factory/${which} [${n}] ct=${ct} -> `+await rq('/api/factory/'+which,bd,ct));}
// the non-JSON content-type cases above with confirm word text: they do not parse as JSON so cannot run. Safe.
log('no-key control: '+await new Promise(r=>{const q=http.request({host:'127.0.0.1',port:4399,path:'/api/factory/start',method:'POST',headers:{'content-type':J}},res=>{let b='';res.on('data',c=>b+=c);res.on('end',()=>r(res.statusCode+' '+b.slice(0,80)))});q.write('{}');q.end();}));
log('end '+new Date().toISOString());fs.writeFileSync(__dirname+'\\T2-priv-output.txt',out.join('\n'));})();
