const fs=require('fs'),path=require('path'),http=require('http');
const L=path.join(process.env.KIROCREW_SCRATCH,'c1zlab'), OUT=process.argv[2];
const key=fs.readFileSync(path.join(L,'secrets','studio-key-4392'),'utf8').trim();
const req=(m,p,b)=>new Promise(r=>{const s=b===undefined?'':JSON.stringify(b);const q=http.request({host:'127.0.0.1',port:4392,method:m,path:p,headers:{'x-studio-key':key,'content-type':'application/json','content-length':Buffer.byteLength(s)}},res=>{let o='';res.on('data',d=>o+=d);res.on('end',()=>{let j=null;try{j=JSON.parse(o)}catch{};r({s:res.statusCode,j,len:o.length,head:o.slice(0,90)})})});q.on('error',e=>r({s:'ERR '+e.message}));q.end(s);});
(async()=>{const o={at:new Date().toISOString()};
const tr=await req('POST','/api/bots/abc/try',{name:'Preview unsaved',purpose:'unsaved form text',instructions:'x'});o.preview_create={s:tr.s,id:tr.j&&tr.j.id};
const tid=tr.j.id; o.scratch_file_exists=fs.existsSync(path.join(L,'bots',tid+'.json'));
const up=tid.toUpperCase(), tc=tid.replace(/\b(\w)/g,c=>c.toUpperCase()), mix=tid.replace('zz-try','ZZ-try');
o.reads=[];
for(const id of [tid,up,tc,mix,tid.replace(/-/g,'_'),tid.replace(/-/g,' ').replace(/ /g,'%20'),tid.replace(/-/g,'.'),tid.replace('-','--'),tid.replace('zz-try-','zz-try--'),'zz%2Dtry-abc','%7a%7a-try-abc','zz-tr%79-abc','ZZ_TRY_abc']){
 for(const suf of ['','/detail','/history']){const r=await req('GET','/api/bots/'+id+suf);o.reads.push({id,suf,s:r.s,head:r.head});}}
for(const m of ['PUT','DELETE']){const r=await req(m,'/api/bots/'+up,{purpose:'x'});o.reads.push({id:up,method:m,s:r.s,head:r.head});}
const ov=await req('GET','/api/bots/overview');o.overview_lists_scratch=JSON.stringify(ov.j).includes('zz-try-');
const ls=await req('GET','/api/bots');o.list_lists_scratch=JSON.stringify(ls.j).includes('zz-try-');
o.preview_still_usable={thread_on_scratch:(await req('POST','/api/threads',{bot:tid})).s,try_refresh_upper:(await req('POST','/api/bots/'+up+'/try',{name:'Preview unsaved',purpose:'second'})).s};
o.file_by_scratch=(await req('GET','/api/file?bot='+tid+'&path=nope')).s;
// real ids
o.create_ids=[];for(const id of ['Mixed-Case','MIXED','mixed-case','zz-try-evil','ZZ-Try-evil','ZZ_try_evil','zz try evil','a_b','-x','']){const r=await req('POST','/api/bots',{name:'mix '+id,id});o.create_ids.push({id,s:r.s,err:r.j&&r.j.error,got:r.j&&r.j.id});}
const nm=await req('POST','/api/bots',{name:'Zz Try Named'});o.create_by_name_zz_try={s:nm.s,err:nm.j&&nm.j.error,id:nm.j&&nm.j.id};
const nm2=await req('POST','/api/bots',{name:'ZZ-TRY-named2'});o.create_by_name2={s:nm2.s,err:nm2.j&&nm2.j.error,id:nm2.j&&nm2.j.id};
o.real_loads=[];for(const id of ['zc1','ZC1','Zc1','zc1/detail','ZC1/detail','mixed-case']){const r=await req('GET','/api/bots/'+id);o.real_loads.push({id,s:r.s,head:r.head});}
const rb=await req('GET','/api/bots/overview');o.overview={s:rb.s,n:Array.isArray(rb.j&&rb.j.bots)?rb.j.bots.length:Object.keys(rb.j||{})};
fs.writeFileSync(OUT,JSON.stringify(o,null,1));
for(const r of o.reads)console.log(`${r.method||'GET'} ${r.id}${r.suf||''} -> ${r.s} ${r.s===200?r.head:''}`);
delete o.reads;console.log(JSON.stringify(o,null,1));
})();
