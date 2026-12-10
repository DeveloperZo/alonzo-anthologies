const fs=require('fs'),path=require('path'),F='F:/Programming/williams-home-library/Factory/';
const num=s=>{const m=/^([\d.]+)(k?)$/i.exec(s);return m?Math.round(parseFloat(m[1])*(m[2]?1000:1)):0};
let res={},tot={n:0,out:{}},tin=0,tout=0,jin=0,jout=0,jcalls=0,jfiles=0,rootsN={};
for(const root of [F+'runs',F+'smoke/root/runs']){let n=0,dirs=0;for(const d of fs.readdirSync(root,{withFileTypes:true}).filter(x=>x.isDirectory())){dirs++;const rf=path.join(root,d.name,'result.json');if(!fs.existsSync(rf))continue;n++;
 const r=JSON.parse(fs.readFileSync(rf,'utf8'));const reason=String(r.reason||'');let o=r.outcome==='output'?'passed':'failed';if(o==='failed'&&/^(judge error|runner error)/.test(reason))o='blocked';tot.out[o]=(tot.out[o]||0)+1;tot.n++;
 const st=r.stages||{};for(const k of Object.keys(st)){if(/^attempt-\d+$/.test(k)){const m=/Tokens: ([\d.]+k?) sent, ([\d.]+k?) received/.exec(String((st[k].worker||{}).tail||''));if(m){tin+=num(m[1]);tout+=num(m[2])}}}
 const uf=path.join(root,d.name,'judge-usage.jsonl');if(fs.existsSync(uf)){jfiles++;for(const l of fs.readFileSync(uf,'utf8').split('\n').filter(x=>x.trim())){const u=JSON.parse(l);jcalls++;jin+=u.prompt_tokens||0;jout+=u.completion_tokens||0}}}
 rootsN[root]={dirs,withResult:n}}
console.log(JSON.stringify(rootsN),JSON.stringify(tot));console.log('worker tokens in/out',tin,tout,tin+tout);console.log('judge files',jfiles,'calls',jcalls,'in',jin,'out',jout,'sum',jin+jout);
const ev=3;const stories=374674,batch=5054515;console.log('home total',stories+(tin+tout)+batch);
const u=fs.readFileSync(F+'pipelines/runs/usage.jsonl','utf8').split('\n').filter(x=>x.trim()).map(JSON.parse);const days={};for(const r of u){const d=new Date(r.t1*1000);const k=d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();days[k]=(days[k]||0)+1;const d0=new Date(r.t0*1000);const k0='t0 '+d0.getFullYear()+'-'+(d0.getMonth()+1)+'-'+d0.getDate();days[k0]=(days[k0]||0)+1}console.log('local-day buckets',JSON.stringify(days));
console.log('first t0',new Date(Math.min(...u.map(r=>r.t0))*1000).toString(),'last t1',new Date(Math.max(...u.map(r=>r.t1))*1000).toString());
console.log('share', ((stories+tin+tout+batch)/ (stories+tin+tout+batch+jin+jout)*100).toFixed(1));
