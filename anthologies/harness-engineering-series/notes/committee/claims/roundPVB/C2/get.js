// GET-only helper: node get.js <path>... ; signs in via the login url file (never printed), prints status + short body
const fs=require('fs'),os=require('os'),path=require('path');
const rd=f=>fs.readFileSync(path.join(os.homedir(),'.studio','secrets',f),'utf8').trim();
(async()=>{
  const r0=await fetch(rd('studio-login-4321.url'),{redirect:'manual'});
  const ck=(r0.headers.getSetCookie?r0.headers.getSetCookie():[]).map(c=>c.split(';')[0]).join('; ');
  for(const p of process.argv.slice(2)){
    const t=Date.now();const r=await fetch('http://127.0.0.1:4321'+p,{headers:{cookie:ck}});const b=await r.text();
    let j;try{j=JSON.parse(b)}catch{}
    const out={path:p,status:r.status,at:new Date().toISOString(),ms:Date.now()-t,len:b.length};
    if(j){out.keys=Object.keys(j).slice(0,40);out._stale=j._stale||null;if(j.minutes!=null)out.minutes=j.minutes;if(j.coverage)out.coverage=j.coverage;}
    else out.body=b.slice(0,200);
    console.log(JSON.stringify(out));
    if(process.env.SAVE)fs.writeFileSync(process.env.SAVE,b);
  }
})();
