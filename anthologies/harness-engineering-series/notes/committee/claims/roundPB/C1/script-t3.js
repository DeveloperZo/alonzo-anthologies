const fs=require('fs'),path=require('path');
const L=path.join(process.env.KIROCREW_SCRATCH,'c1lab');
const key=fs.readFileSync(path.join(L,'secrets','studio-key-4399'),'utf8').trim();
const B='http://127.0.0.1:4399';
async function call(m,p,b){const r=await fetch(B+p,{method:m,headers:{cookie:'studio_k='+key,'content-type':'application/json',origin:B},body:b===undefined?undefined:JSON.stringify(b)});const t=await r.text();return {s:r.status,t:t.slice(0,300)};}
(async()=>{
 console.log('try POST (unsaved draft, no real bot)',JSON.stringify(await call('POST','/api/bots/draftzzz/try',{name:'Draft',instructions:'UNSAVED-TEXT',tools:['read_file']})));
 console.log('try POST on existing real bot',JSON.stringify(await call('POST','/api/bots/test-c1-ok/try',{instructions:'UNSAVED-EDIT'})));
 console.log('files in bots dir:',fs.readdirSync(path.join(L,'bots')).filter(f=>f.startsWith('zz-')));
 const sc=fs.readFileSync(path.join(L,'bots','zz-try-test-c1-ok.json'),'utf8');console.log('scratch has unsaved edit:',sc.includes('UNSAVED-EDIT'));
 console.log('real still has old:',!fs.readFileSync(path.join(L,'bots','test-c1-ok.json'),'utf8').includes('UNSAVED-EDIT'));
 const list=JSON.parse((await call('GET','/api/bots')).t.length<300?(await call('GET','/api/bots')).t:'[]');
 const r=await fetch(B+'/api/bots',{headers:{cookie:'studio_k='+key}});const all=await r.json();console.log('GET /api/bots ids with zz-:',all.filter(b=>b.id.startsWith('zz-')).map(b=>b.id),'total',all.length);
 const r2=await fetch(B+'/api/bots/overview',{headers:{cookie:'studio_k='+key}});const ov=await r2.json();console.log('overview zz-:',ov.filter(b=>b.id.startsWith('zz-')).length);
 console.log('DELETE try',JSON.stringify(await call('DELETE','/api/bots/test-c1-ok/try')),fs.existsSync(path.join(L,'bots','zz-try-test-c1-ok.json')));
})();
