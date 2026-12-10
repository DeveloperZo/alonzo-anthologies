// live GET helper: node lget.js <port> <path...>; reads key at runtime, never prints it
const fs=require('fs'),http=require('http'),os=require('os'),path=require('path');
const port=+process.argv[2];
const key=fs.readFileSync(path.join(port===4399?'F:\\Programming\\_c3lab\\sec':path.join(os.homedir(),'.studio','secrets'),'studio-key-'+port),'utf8').trim();
(async()=>{for(const p of process.argv.slice(3)){await new Promise(r=>{http.get({host:'127.0.0.1',port,path:p,headers:{cookie:'studio_k='+key}},res=>{let b='';res.on('data',c=>b+=c);res.on('end',()=>{console.log('### GET '+p+' -> '+res.statusCode+' @'+new Date().toISOString());console.log(b.slice(0,+process.env.MAXB||3000));r();});}).on('error',e=>{console.log('ERR '+e.message);r();});});}})();
