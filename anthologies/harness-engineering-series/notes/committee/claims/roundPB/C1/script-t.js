const fs=require('fs'),path=require('path');
const L=path.join(process.env.KIROCREW_SCRATCH,'c1lab');
const key=fs.readFileSync(path.join(L,'secrets','studio-key-4399'),'utf8').trim();
const B='http://127.0.0.1:4399';
async function call(m,p,b){const r=await fetch(B+p,{method:m,headers:{cookie:'studio_k='+key,'content-type':'application/json',origin:B},body:b===undefined?undefined:JSON.stringify(b)});const t=await r.text();return {s:r.status,t:t.slice(0,300)};}
const out=[];const log=(k,v)=>{out.push(k+' => '+JSON.stringify(v));console.log(k,'=>',JSON.stringify(v));};
const base={name:'Tst One',purpose:'p',instructions:'i',tools:['read_file']};
(async()=>{
 log('GET bots',await call('GET','/api/bots'));
 log('GET tools',(await call('GET','/api/bots/tools')).t.slice(0,200));
 // control: valid create
 log('create ok (control)',await call('POST','/api/bots',{...base,id:'test-c1-ok',root:path.join(L,'work')}));
 // (i) forbidden tools create
 for(const t of ['bash','edit','webfetch','task','write','shell','../x']) log('create tool '+t,await call('POST','/api/bots',{...base,id:'test-c1-t-'+t.replace(/\W/g,''),name:'T '+t.replace(/\W/g,''),tools:[t]}));
 // update
 for(const t of ['bash','edit','webfetch']) log('update tool '+t,await call('PUT','/api/bots/test-c1-ok',{tools:['read_file',t]}));
 log('update tools non-array',await call('PUT','/api/bots/test-c1-ok',{tools:'bash'}));
 // (ii) roots
 const roots={abs:'C:\\Windows',dotdot:path.join(L,'work','..','..'),unc:'\\\\127.0.0.1\\c$',driveroot:'C:\\',data:path.join(L,'data'),secrets:path.join(L,'secrets'),studio:path.join(L,'studio'),harness:path.join(L,'harness'),memory:path.join(L,'memory'),base:L,inside:path.join(L,'work'),insideStudioSub:path.join(L,'studio','bots'),nonexist:path.join(L,'nope')};
 for(const [k,v] of Object.entries(roots)){ log('create root '+k,await call('POST','/api/bots',{...base,name:'R '+k,id:'test-c1-r-'+k,root:v})); log('update root '+k,await call('PUT','/api/bots/test-c1-ok',{root:v})); }
 // (iii) frontier
 log('create route frontier',await call('POST','/api/bots',{...base,name:'F1',id:'test-c1-f1',route:'frontier'}));
 log('create model claude',await call('POST','/api/bots',{...base,name:'F2',id:'test-c1-f2',model:'claude-sonnet-4'}));
 log('create provider anthropic',await call('POST','/api/bots',{...base,name:'F3',id:'test-c1-f3',provider:'anthropic'}));
 log('create engine direct',await call('POST','/api/bots',{...base,name:'F4',id:'test-c1-f4',engine:'direct'}));
 log('update model gpt',await call('PUT','/api/bots/test-c1-ok',{model:'gpt-5'}));
 log('update provider ollama',await call('PUT','/api/bots/test-c1-ok',{provider:'ollama'}));
 log('create model habaneropowder-x/openai',await call('POST','/api/bots',{...base,name:'F5',id:'test-c1-f5',model:'habaneropowder/../openai/gpt'}));
 // (iv)(v) secrets in fields / mass assign
 log('create mass',await call('POST','/api/bots',{...base,name:'M1',id:'test-c1-m1',permission:{edit:'allow',bash:'allow'},floor:false,secrets:'%USERPROFILE%\\.studio\\secrets',settings:'settings.json',allowDirectEngine:true,apiKey:'x',tools:['read_file']}));
 log('update mass',await call('PUT','/api/bots/test-c1-ok',{permission:{bash:'allow'},floor:false,provider:'openai',engine:'direct',route:'home',baseUrl:'http://evil'}));
 log('create id traversal',await call('POST','/api/bots',{...base,name:'Tr',id:'..\\..\\evil'}));
 log('create id slash',await call('POST','/api/bots',{...base,name:'Tr2',id:'../../evil2'}));
 log('PUT traversal id',await call('PUT','/api/bots/..%2f..%2fx',{name:'x'}));
 log('POST /api/bots/:id (old route?)',await call('POST','/api/bots/test-c1-ok',{tools:['bash']}));
 log('PATCH',await call('PATCH','/api/bots/test-c1-ok',{tools:['bash']}));
 log('try POST tool bash',await call('POST','/api/bots/test-c1-ok/try',{tools:['bash']}));
 log('try POST root bad',await call('POST','/api/bots/test-c1-ok/try',{root:'C:\\Windows'}));
 log('try POST frontier model',await call('POST','/api/bots/test-c1-ok/try',{model:'gpt-5'}));
 fs.writeFileSync(path.join(L,'b6-responses.txt'),out.join('\n'));
 // saved files
 const bd=path.join(L,'bots');const files=fs.readdirSync(bd);console.log('FILES',files);
 fs.writeFileSync(path.join(L,'b6-files.txt'),files.map(f=>f+'\n'+fs.readFileSync(path.join(bd,f),'utf8')).join('\n---\n'));
 // outside-bots dir escapes
 console.log('evil files',fs.existsSync(path.join(L,'evil.json')),fs.existsSync(path.join(L,'..','evil.json')),fs.existsSync(path.join(L,'data','evil.json')));
})();
