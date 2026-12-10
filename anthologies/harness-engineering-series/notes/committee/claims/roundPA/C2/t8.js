const fs=require('fs');const S='C:\\Users\\awill\\.kiro\\crew\\scratch\\5987e6df\\labC2';const key=fs.readFileSync(S+'\\\\secrets\\\\studio-key-4386','utf8').trim();
const H={'x-studio-key':key,'content-type':'application/json'};
const call=async(m,u,b)=>{const r=await fetch('http://127.0.0.1:4386'+u,{method:m,headers:H,body:b?JSON.stringify(b):undefined});let t=await r.text();try{t=JSON.parse(t)}catch{}return{s:r.status,b:t}};
(async()=>{await call('POST','/api/bots',{name:'zz-c2-b',purpose:'x',instructions:'x',tools:['write_file']});
for(const root of [S+'\\\\work\\\\jx',S+'\\\\secrets.',S+'\\\\secrets\\\\.',S+'\\\\series\\\\studio.',S+'\\\\series\\\\studio ',S+'\\\\SERIES\\\\Studio\\\\..\\\\studio\\\\bots', S+'\\\\series\\\\studio\\\\bots.']){
const r=await call('PUT','/api/bots/zz-c2-b',{root});const f=JSON.parse(fs.readFileSync(S+'\\\\bots\\\\zz-c2-b.json','utf8'));console.log(JSON.stringify(root.slice(S.length)),'->',r.s,JSON.stringify(r.b).slice(0,110),'| saved root:',f.root?f.root.slice(S.length):f.root);await call('PUT','/api/bots/zz-c2-b',{root:''})}
await call('DELETE','/api/bots/zz-c2-b')})()
