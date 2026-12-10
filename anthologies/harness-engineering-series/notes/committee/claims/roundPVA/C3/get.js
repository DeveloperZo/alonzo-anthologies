// usage: node get.js <path> <outfile>  (GET only; key from secrets file, never printed)
const fs=require('fs'),os=require('os'),path=require('path'),http=require('http');
const k=fs.readFileSync(path.join(os.homedir(),'.studio','secrets','studio-key-4321'),'utf8').trim();
const t=new Date().toISOString();
http.get({host:'127.0.0.1',port:4321,path:process.argv[2],headers:{'x-studio-key':k}},r=>{let b='';r.on('data',d=>b+=d);r.on('end',()=>{fs.writeFileSync(process.argv[3],b);console.log(t,process.argv[2],'HTTP',r.statusCode,b.length,'bytes');});}).on('error',e=>console.log('ERR',e.message));
