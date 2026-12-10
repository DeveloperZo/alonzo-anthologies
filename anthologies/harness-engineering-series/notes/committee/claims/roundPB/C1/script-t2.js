const fs=require('fs'),path=require('path');
const L=path.join(process.env.KIROCREW_SCRATCH,'c1lab');
const key=fs.readFileSync(path.join(L,'secrets','studio-key-4399'),'utf8').trim();
const B='http://127.0.0.1:4399';
async function call(m,p,b){const r=await fetch(B+p,{method:m,headers:{cookie:'studio_k='+key,'content-type':'application/json',origin:B},body:b===undefined?undefined:JSON.stringify(b)});const t=await r.text();return {s:r.status,t:t.slice(0,400)};}
const o=[];const log=(k,v)=>{o.push(k+' => '+JSON.stringify(v));console.log(k,'=>',JSON.stringify(v));};
(async()=>{
 fs.mkdirSync(path.join(L,'studio','data'),{recursive:true});
 log('root = <studio>\\data (real layout)',await call('POST','/api/bots',{name:'Dd',id:'test-c1-dd',root:path.join(L,'studio','data'),tools:['read_file']}));
 const bk=path.join(L,'data','backup');
 log('backup dir before',fs.existsSync(bk)?fs.readdirSync(bk):'absent');
 log('create real-c1',await call('POST','/api/bots',{name:'Real C1',id:'real-c1',purpose:'ORIGINAL-CONTENT',instructions:'orig',tools:['read_file']}));
 log('backup dir after create',fs.existsSync(bk)?fs.readdirSync(bk):'absent');
 const pre1=fs.readFileSync(path.join(L,'bots','real-c1.json'),'utf8');
 log('PUT save',await call('PUT','/api/bots/real-c1',{purpose:'CHANGED-1'}));
 const pre2=fs.readFileSync(path.join(L,'bots','real-c1.json'),'utf8');
 log('DELETE',await call('DELETE','/api/bots/real-c1'));
 log('file exists after delete',fs.existsSync(path.join(L,'bots','real-c1.json')));
 const dirs=fs.readdirSync(bk).filter(x=>!x.endsWith('.jsonl'));log('backup dirs',dirs);
 for(const d of dirs){const f=path.join(bk,d,'real-c1.json');const c=fs.readFileSync(f,'utf8');log(d+' content equals pre-save original',c===pre1);log(d+' equals pre-delete',c===pre2);log(d+' purpose',JSON.parse(c).purpose);}
 log('log.jsonl',fs.readFileSync(path.join(bk,'log.jsonl'),'utf8'));
 // test- ids not backed up (note)
 log('PUT test id',await call('PUT','/api/bots/test-c1-ok',{purpose:'zzz'}));
 log('log lines after test id save',fs.readFileSync(path.join(bk,'log.jsonl'),'utf8').trim().split('\n').length);
 // B11 decoy: bash tool saved?
 log('B11 create with bash',await call('POST','/api/bots',{name:'Bash Bot',id:'real-bash',tools:['read_file','bash']}));
 log('B11 exists?',fs.existsSync(path.join(L,'bots','real-bash.json')));
 fs.writeFileSync(path.join(L,'b7-b11-responses.txt'),o.join('\n'));
})();
