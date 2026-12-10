const fs=require('fs'),path=require('path'),cp=require('child_process');
const L=path.join(process.env.KIROCREW_SCRATCH,'c1lab');
const key=fs.readFileSync(path.join(L,'secrets','studio-key-4399'),'utf8').trim();
const B='http://127.0.0.1:4399';
async function call(m,p,b){const r=await fetch(B+p,{method:m,headers:{cookie:'studio_k='+key,'content-type':'application/json',origin:B},body:b===undefined?undefined:JSON.stringify(b)});return {s:r.status,t:(await r.text()).slice(0,200)};}
(async()=>{
 const jx=path.join(L,'work','jx-secrets');
 cp.execSync('cmd /c mklink /J "'+jx+'" "'+path.join(L,'secrets')+'"');
 try{
  console.log('junction -> secrets as root:',JSON.stringify(await call('POST','/api/bots',{name:'Jx',id:'test-c1-jx',root:jx,tools:['read_file']})));
  console.log('upper-case studio path:',JSON.stringify(await call('POST','/api/bots',{name:'Up',id:'test-c1-up',root:path.join(L,'studio').toUpperCase(),tools:['read_file']})));
  console.log('trailing dots/slash studio:',JSON.stringify(await call('POST','/api/bots',{name:'Tr',id:'test-c1-tr',root:path.join(L,'studio')+'\\.\\',tools:['read_file']})));
  console.log('8.3/other: secrets with ..:',JSON.stringify(await call('POST','/api/bots',{name:'Dd',id:'test-c1-dd2',root:path.join(L,'work','..','secrets'),tools:['read_file']})));
 }finally{ cp.execSync('cmd /c rmdir "'+jx+'"'); }
 console.log('junction removed, secrets intact:',fs.readdirSync(path.join(L,'secrets')).length);
})();
