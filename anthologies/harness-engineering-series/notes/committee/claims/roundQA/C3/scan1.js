const fs=require('fs'),os=require('os'),path=require('path'),http=require('http');
const key=fs.readFileSync(path.join(os.homedir(),'.studio','secrets','studio-key-4321'),'utf8').trim();
const out=__dirname;
function get(p){return new Promise(r=>{http.get({host:'127.0.0.1',port:4321,path:p,headers:{'x-studio-key':key}},res=>{let b='';res.on('data',d=>b+=d);res.on('end',()=>r({code:res.statusCode,body:b}))}).on('error',e=>r({code:0,body:String(e)}))})}
const re=[/[A-Za-z]:[\\\/]/,/\\\\[\w.$-]+\\/,/\\Users\\/i,/\/Users\//,/(^|[\s"'(=:])\/(home|etc|var|usr|opt|mnt|tmp|Volumes)\//];
function scan(v,p,hits){if(typeof v==='string'){for(const x of re) if(x.test(v)){hits.push(p+' => '+v.slice(0,120));break}} else if(Array.isArray(v)) v.forEach((e,i)=>scan(e,p+'['+i+']',hits)); else if(v&&typeof v==='object') for(const k in v){ if(/^\/|^[A-Za-z]:[\\\/]/.test(k)) hits.push(p+' KEY '+k); scan(v[k],p+'.'+k,hits)}}
(async()=>{
 const log=[];const t=new Date().toISOString();
 const base=['/api/factory/status','/api/factory/belt','/api/factory/floor','/api/factory/stories'];
 for(const p of base){const r=await get(p);let j;try{j=JSON.parse(r.body)}catch{}const h=[];if(j)scan(j,'$',h);fs.writeFileSync(path.join(out,p.split('/').pop()+'.json'),r.body);log.push({p,code:r.code,len:r.body.length,hits:h});if(p.endsWith('stories')&&j){log.push({shape:Object.keys(j).slice(0,10),sample:JSON.stringify(j).slice(0,600)})}}
 console.log(t);console.log(JSON.stringify(log,null,1));
})();
