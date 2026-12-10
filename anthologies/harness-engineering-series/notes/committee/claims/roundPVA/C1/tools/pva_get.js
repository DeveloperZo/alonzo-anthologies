// usage: node pva_get.js <path> <outfile>   GET only, key from secrets file, never printed
const fs=require('fs'),http=require('http'),os=require('os'),path=require('path');
const key=fs.readFileSync(path.join(os.homedir(),'.studio','secrets','studio-key-4321'),'utf8').trim();
const [p,out]=process.argv.slice(2);
http.get({host:'127.0.0.1',port:4321,path:p,headers:{'x-studio-key':key}},r=>{let b='';r.on('data',d=>b+=d);r.on('end',()=>{
 const t=new Date().toISOString(); if(out)fs.writeFileSync(out,JSON.stringify({time:t,path:p,status:r.statusCode})+'\n'+b);
 console.log(t,r.statusCode,b.length);});}).on('error',e=>console.log('ERR',e.message));
