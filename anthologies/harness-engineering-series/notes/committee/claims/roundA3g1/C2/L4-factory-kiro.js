const fs=require('fs');const o=process.argv[2];
const rq=JSON.parse(fs.readFileSync(o+'/raw-requests.json','utf8')).requests.filter(r=>r.caller==='factory');
const fac=fs.readFileSync('F:/Programming/williams-home-library/Factory/pipelines/runs/usage.jsonl','utf8').split('\n').filter(Boolean).map(l=>{try{return JSON.parse(l)}catch{return null}}).filter(Boolean).filter(u=>u.t1>=1796709600);
const used=new Set();let un=[],m=0;
for(const r of rq){const u=fac.find(x=>!used.has(x)&&x.prompt===r.prompt&&x.completion===r.gen&&Math.abs(x.t1-r.t1)<30);if(u){used.add(u);m++}else un.push(r)}
const sum=a=>a.reduce((s,r)=>s+r.prompt+r.gen,0);
console.log('factory records',rq.length,'usage rows',fac.length,'matched',m,'unmatched records',un.length,'tokens',sum(un),'unmatched usage rows',fac.filter(x=>!used.has(x)).length);
const g={};for(const r of un){const k=r.how+'/'+(r.prompt<200?'tiny':'big');g[k]=(g[k]||0)+1}console.log(JSON.stringify(g));
console.log(JSON.stringify(un.slice(0,3)));
const hows={};for(const r of rq)hows[r.how]=(hows[r.how]||0)+1;console.log(JSON.stringify(hows));
// kiro credits
const path=require('path'),os=require('os');const root=path.join(os.homedir(),'.kiro','crew','crew-log','sessions');let cr=0,n=0;for(const d of fs.readdirSync(root)){const p=path.join(root,d,'log.jsonl');let s;try{s=fs.statSync(p)}catch{continue}if(s.mtimeMs/1000<1796709600)continue;for(const l of fs.readFileSync(p,'utf8').split('\n')){if(!l.includes('"type":"turn/completed"'))continue;try{const j=JSON.parse(l);if(j.time/1000>=1796709600&&typeof j.data.credits==='number'){cr+=j.data.credits;n++}}catch{}}}
console.log('kiro credits today',cr.toFixed(2),'turns',n,new Date().toISOString());
