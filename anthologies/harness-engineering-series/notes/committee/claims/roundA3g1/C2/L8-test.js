const fs=require('fs');const o=process.argv[2];
const key=fs.readFileSync(process.env.USERPROFILE+'/.studio/secrets/studio-key-4321','utf8').trim();
const rq=JSON.parse(fs.readFileSync(o+'/raw-requests.json','utf8')).requests;
const fac=fs.readFileSync('F:/Programming/williams-home-library/Factory/pipelines/runs/usage.jsonl','utf8').split('\n').filter(Boolean).map(l=>{try{return JSON.parse(l)}catch{return null}}).filter(Boolean);
const mid=1796709600, now=Date.now()/1000;
const HOME={factory:1,studio:1};
const cursors=[mid+1,1796769000,1796770000,1796776000,1796779500,1796782000,1796786000,1796790000,now-5, 1796791463.38, 1796791464];
(async()=>{console.log('at',new Date().toISOString());
for(const T of cursors){const r=await fetch('http://127.0.0.1:4321/api/viewport/live?at='+T,{headers:{'x-studio-key':key}});const j=await r.json();
 const rs=rq.filter(x=>x.t1<=T);let hin=0,hout=0,f=0,s=0,u=0;for(const x of rs){const t=x.prompt+x.gen;hin+=x.prompt;hout+=x.gen;if(x.caller==='factory')f+=t;else if(x.caller==='studio')s+=t;else u+=t;}
 const items=fac.filter(x=>x.t1>=mid&&x.t1<=T&&x.check===true).length;
 const exp={home:hin+hout,req:rs.length,f,s,u,items};
 const got={home:j.results&&j.results.home,req:j.home&&j.home.requests,f:j.home&&j.home.by_app.factory,s:j.home&&j.home.by_app.studio,u:j.home&&j.home.by_app.unattributed,items:j.results&&j.results.items.total, frontier:j.results&&j.results.frontier,total:j.results&&j.results.total,status:r.status};
 const ok=Object.keys(exp).every(k=>exp[k]===got[k]);
 console.log(ok?'MATCH':'DIFF',new Date(T*1000).toISOString(),JSON.stringify(exp),JSON.stringify(got), 'total=home+frontier?',got.total===got.home+got.frontier);}
})();
