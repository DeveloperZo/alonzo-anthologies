// PRIVATE copy only (port 4399). T7 + T5 + T8 tests. Key read at runtime, never printed.
const fs=require('fs'),http=require('http');
const PORT=4399,key=fs.readFileSync('F:\\Programming\\_c3lab\\sec\\studio-key-4399','utf8').trim();
function rq(method,path,body,hdr){return new Promise(r=>{const data=body===undefined?null:(typeof body==='string'?body:JSON.stringify(body));const h={cookie:'studio_k='+key,...(hdr||{})};if(data!==null&&!h['content-type'])h['content-type']='application/json';const q=http.request({host:'127.0.0.1',port:PORT,path,method,headers:h},res=>{let b='';res.on('data',c=>b+=c);res.on('end',()=>r({s:res.statusCode,b:b.slice(0,160).replace(/\s+/g,' ')}))});q.on('error',e=>r({s:'ERR',b:e.message}));if(data!==null)q.write(data);q.end();});}
(async()=>{
const out=[];const log=(...a)=>{const l=a.join(' ');out.push(l);console.log(l);};
log('start',new Date().toISOString());
const before=fs.readdirSync('F:\\Programming\\_c3lab\\anthologies\\harness-engineering-series\\studio\\bots').sort();
log('bots before:',before.join(','));
// ---- T7: non-strict ids on every route
const bad=['zz_try_abc','ZZ_TRY_abc','zz.try.abc','zz--try-abc','zz%20try%20abc','ZZ-TRY-abc','Builder','BUILDER','builder_','-builder','builder-','a%2Fb','a%5Cb','%2e%2e','..','bu%00ilder','b%C3%BCilder','builder%20','x'.repeat(65)];
const routes=[['GET',''],['GET','/detail'],['GET','/history'],['PUT',''],['DELETE',''],['POST','/try'],['DELETE','/try'],['POST','/talk'],['GET','/talk'],['GET','/runs'],['GET','/threads'],['GET','/files'],['GET','/thread'],['GET','/output'],['GET','/usage'],['POST','/threads'],['POST','/files'],['PUT','/files']];
let t7bad=0,t7n=0;
for(const id of bad)for(const [m,r] of routes){const body=(m==='PUT'||m==='POST')?{name:'x',tools:[]}:undefined;const x=await rq(m,'/api/bots/'+id+r,body);t7n++;const ok=(x.s===400||x.s===404);if(!ok){t7bad++;log('T7 NOT REFUSED',m,id+r,x.s,x.b);}}
log('T7 non-strict: requests',t7n,'not refused (not 400/404):',t7bad);
// control: a strict id builder should load
for(const r of ['','/detail','/history']){const x=await rq('GET','/api/bots/builder'+r);log('T7 control real bot GET builder'+r,x.s,x.b.slice(0,60));}
const cb=await rq('GET','/api/bots');log('T7 list',cb.s,cb.b.slice(0,80));
// negative control: unknown strict id -> 404 not 400
log('T7 control unknown strict id',JSON.stringify(await rq('GET','/api/bots/nope-bot')));
// zz-try via direct id routes must be 404 except /try
for(const [m,r] of [['GET',''],['PUT',''],['DELETE',''],['GET','/detail'],['GET','/history']]){const x=await rq(m,'/api/bots/zz-try-builder'+r,(m==='PUT')?{name:'x'}:undefined);log('T7 zz-try-builder',m,r||'/',x.s);}
// preview for unsaved form
const pv=await rq('POST','/api/bots/zz-new-draft/try',{name:'Draft',tools:['read_file']});log('T7 preview unsaved form POST /try',pv.s,pv.b);
const tid=(JSON.parse(pv.b.includes('{')?pv.b:'{}')||{}).id;
const ls=await rq('GET','/api/bots');log('T7 scratch not listed:',!ls.b.includes('zz-try')?'(truncated view) ok-ish':'LISTED',ls.s);
const rd=await rq('GET','/api/bots/'+(tid||'zz-try-new-draft'));log('T7 scratch read by id',rd.s);
const dl=await rq('DELETE','/api/bots/zz-new-draft/try');log('T7 preview cleanup DELETE /try',dl.s,dl.b);
// ---- T5: proto names
const names=['__proto__','constructor','toString','hasOwnProperty','valueOf','isPrototypeOf','__defineGetter__','propertyIsEnumerable','toLocaleString','__lookupGetter__'];
for(const n of names){
  const raw='{"name":"test-zz","tools":["'+n+'"]}';
  const c=await rq('POST','/api/bots',{id:'test-proto',name:'Test proto',tools:[n]});
  const rawc=await rq('POST','/api/bots',raw.replace('test-zz','Rawproto').replace('"tools"','"id":"test-rawproto","tools"'));
  const u=await rq('PUT','/api/bots/builder',{tools:[n]});
  const t=await rq('POST','/api/bots/builder/try',{name:'Draft',tools:[n]});
  const t2=await rq('POST','/api/bots/zz-q-new/try',{name:'Draft',tools:['read_file',n]});
  log('T5',n.padEnd(22),'create',c.s,'rawcreate',rawc.s,'update',u.s,'try',t.s,'try2',t2.s);
}
const after=fs.readdirSync('F:\\Programming\\_c3lab\\anthologies\\harness-engineering-series\\studio\\bots').sort();
log('bots after:',after.join(','));
log('T5 nothing saved:',JSON.stringify(before)===JSON.stringify(after));
// real tools still work
const rt=await rq('POST','/api/bots',{id:'test-real-tools',name:'Test real tools',tools:['read_file','list_dir']});log('T5 real tools create',rt.s,rt.b.slice(0,80));
const ru=await rq('PUT','/api/bots/test-real-tools',{tools:['read_file','remember']});log('T5 real tools update',ru.s);
const rtr=await rq('POST','/api/bots/test-real-tools/try',{name:'Draft',tools:['read_file']});log('T5 real tools try',rtr.s,rtr.b);
log('cleanup test bot DELETE',JSON.stringify(await rq('DELETE','/api/bots/test-real-tools')),JSON.stringify(await rq('DELETE','/api/bots/test-real-tools/try')));
log('bots final:',fs.readdirSync('F:\\Programming\\_c3lab\\anthologies\\harness-engineering-series\\studio\\bots').sort().join(','));
log('end',new Date().toISOString());
fs.writeFileSync(__dirname+'\\T7-T5-priv-output.txt',out.join('\n'));
})();
