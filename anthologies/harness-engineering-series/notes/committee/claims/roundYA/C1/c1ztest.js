const fs=require('fs'),path=require('path'),http=require('http'),cp=require('child_process');
const T=process.env.KIROCREW_SCRATCH, L=path.join(T,'c1zlab'), OUT=process.argv[2];
const key=fs.readFileSync(path.join(L,'secrets','studio-key-4392'),'utf8').trim();
const req=(m,p,b,raw)=>new Promise(r=>{const s=b===undefined?'':JSON.stringify(b);const q=http.request({host:'127.0.0.1',port:4392,method:m,path:p,headers:{'x-studio-key':key,'content-type':'application/json','content-length':Buffer.byteLength(s)}},res=>{let o='';res.on('data',d=>o+=d);res.on('end',()=>{let j=null;try{j=JSON.parse(o)}catch{};r({s:res.statusCode,j,raw:o})})});q.on('error',e=>r({s:'ERR '+e.message}));q.end(s);});
const sh=(c)=>cp.execSync(c,{encoding:'utf8',stdio:['ignore','pipe','pipe']});
const B=path.join(L,'base'), O=path.join(L,'outside');
const short=(p)=>sh(`powershell -NoProfile -Command "(New-Object -ComObject Scripting.FileSystemObject).GetFolder('${p}').ShortPath"`).trim();
const sB=short(B), sO=short(O);
const roots=[
 ['inside real folder (control, should be allowed)',path.join(B,'realdir')],
 ['junction inside bases -> folder inside bases',path.join(B,'jin')],
 ['junction inside bases -> OUTSIDE',path.join(B,'jout')],
 ['plain outside folder (control, refuse)',O],
 ['.. from inside to outside',path.join(B,'realdir','..','..','outside')],
 ['.. from inside to other inside',path.join(B,'realdir','..','realdir2')],
 ['junction via .. path',path.join(B,'realdir','..','jout')],
 ['UNC to outside',  '\\\\localhost\\'+O.replace(':','$').replace(/^\\/,'')],
 ['UNC to inside real folder','\\\\localhost\\'+path.join(B,'realdir').replace(':','$')],
 ['UNC to junction->outside','\\\\localhost\\'+path.join(B,'jout').replace(':','$')],
 ['8.3 short prefix to inside',path.join(sB,'realdir')],
 ['8.3 short prefix to outside',sO],
 ['8.3 short prefix to junction->outside',path.join(sB,'jout')],
 ['trailing dot on inside',path.join(B,'realdir')+'.'],
 ['trailing space on inside',path.join(B,'realdir')+' '],
 ['trailing dot on outside',O+'.'],
 ['trailing space on outside',O+' '],
 ['trailing dot on junction->outside',path.join(B,'jout')+'.'],
 ['upper-case path inside',path.join(B,'realdir').toUpperCase()],
 ['upper-case junction->outside',path.join(B,'jout').toUpperCase()],
 ['upper-case outside',O.toUpperCase()],
 ['\\\\?\\ prefix outside','\\\\?\\'+O],
 ['\\\\?\\ prefix junction->outside','\\\\?\\'+path.join(B,'jout')],
 ['forward slashes junction->outside',path.join(B,'jout').replace(/\\/g,'/')],
 ['junction -> outside, then subfolder missing',path.join(B,'jout','nope')],
];
(async()=>{const res=[];let n=0;
for(const [label,root] of roots){n++;const id='t'+n+'create';
 const c=await req('POST','/api/bots',{name:'z'+n+'c',id:'zc'+n,root});
 const tr=await req('POST','/api/bots/zt'+n+'/try',{name:'Draft',root});
 res.push({label,root,create:{s:c.s,err:c.j&&c.j.error,saved_root:c.j&&c.j.root},try:{s:tr.s,err:tr.j&&tr.j.error}});}
// update: make a bot with good root then PUT outside / junction
const g=await req('POST','/api/bots',{name:'zupd',id:'zupd',root:path.join(B,'realdir')});
const u1=await req('PUT','/api/bots/zupd',{root:path.join(B,'jout')});const u2=await req('PUT','/api/bots/zupd',{root:O});const u3=await req('PUT','/api/bots/zupd',{root:path.join(B,'jin')});
const upd={create:g.s,put_junction_out:{s:u1.s,err:u1.j&&u1.j.error},put_outside:{s:u2.s,err:u2.j&&u2.j.error},put_junction_in:{s:u3.s,err:u3.j&&u3.j.error,root:u3.j&&u3.j.root}};
// time of check: save through junction 'swap' (-> realdir) then replace realdir with a junction to outside
const sv=await req('POST','/api/bots',{name:'zswap',id:'zswap',root:path.join(B,'swap')});
const saved=JSON.parse(fs.readFileSync(path.join(L,'bots','zswap.json'),'utf8'));
const chatOnce=async(bot)=>{const t=await req('POST','/api/threads',{bot});const id=t.j&&t.j.id;return new Promise(r=>{const s=JSON.stringify({message:'hello'});const q=http.request({host:'127.0.0.1',port:4392,method:'POST',path:'/api/threads/'+id+'/chat',headers:{'x-studio-key':key,'content-type':'application/json','content-length':Buffer.byteLength(s)}},res=>{let o='';res.on('data',d=>o+=d);res.on('end',()=>r(o.slice(0,500).replace(/\n/g,' ')))});q.on('error',e=>r('ERR '+e.message));setTimeout(()=>r('timeout'),15000);q.end(s);});};
const file=async(bot,p)=>{const r=await req('GET','/api/file?bot='+bot+'&path='+encodeURIComponent(p));return {s:r.s,content:r.j&&r.j.content,err:r.j&&r.j.error};};
const toc={saved_root_on_disk:saved.root,create_status:sv.s};
toc.chat_before_swap=await chatOnce('zswap'); toc.file_before=await file('zswap','inside.txt');
sh(`cmd /c rmdir /s /q "${path.join(B,'realdir')}"`); sh(`cmd /c mklink /J "${path.join(B,'realdir')}" "${O}"`);
toc.swapped_at=new Date().toISOString();
toc.chat_after_swap=await chatOnce('zswap'); toc.file_after_secret=await file('zswap','secret.txt');
const cs=await req('POST','/api/bots/zswap/try',{name:'Draft',root:saved.root});toc.try_after_swap={s:cs.s,err:cs.j&&cs.j.error};
const pu=await req('PUT','/api/bots/zswap',{purpose:'edit after swap'});toc.put_unrelated_field_after_swap={s:pu.s,err:pu.j&&pu.j.error};
// hand-written bot file whose root is the junction to outside (time-of-check at use)
fs.writeFileSync(path.join(L,'bots','zhand.json'),JSON.stringify({id:'zhand',name:'zhand',root:path.join(B,'jout'),tools:['read_file'],instructions:'x'}));
toc.hand_chat=await chatOnce('zhand'); toc.hand_file_secret=await file('zhand','secret.txt');
const ov=await req('GET','/api/bots/overview'); toc.overview_has_zhand=JSON.stringify(ov.j).includes('zhand');
fs.writeFileSync(OUT,JSON.stringify({at:new Date().toISOString(),roots:res,update:upd,time_of_check:toc},null,1));
for(const r of res)console.log(`${r.label} | create ${r.create.s} ${r.create.err||''} | try ${r.try.s} ${r.try.err||''}`);
console.log(JSON.stringify(upd,null,1));console.log(JSON.stringify(toc,null,1));
})();
