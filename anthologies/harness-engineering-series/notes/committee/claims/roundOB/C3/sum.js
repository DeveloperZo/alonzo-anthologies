const fs=require('fs'),os=require('os'),path=require('path');
const d=path.join(os.homedir(),'.kiro','crew','usage','tokens');
const o='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/notes/committee/claims/roundOB/C3/';
const live=JSON.parse(fs.readFileSync(o+'V11-live.json','utf8').replace(/^\uFEFF/,''));
console.log('now',new Date().toISOString(),'live.day',live.day,'t',live.t);
for(const day of ['2026-12-07','2026-12-08','2026-12-09']){
  const f=path.join(d,day+'.jsonl'); if(!fs.existsSync(f)){console.log(day,'missing');continue;}
  const L=fs.readFileSync(f,'utf8').split('\n').filter(Boolean); let c=0; const bys={}; let first,last;
  for(const l of L){const r=JSON.parse(l); c+=r.credits||0; bys[r.surface]=(bys[r.surface]||0)+(r.credits||0); first??=r.ts; last=r.ts;}
  console.log(day,'lines',L.length,'credits',c.toFixed(3),'usd@0.02',(c*0.02).toFixed(3),first,last);
  console.log(' by surface',JSON.stringify(Object.fromEntries(Object.entries(bys).map(([k,v])=>[k,+v.toFixed(2)]))));
}
console.log('live cost',JSON.stringify(live.results.cost.kiro_usd), 'credits=',live.results.cost.kiro_usd/0.02);
console.log('sources',JSON.stringify(live.sources).slice(0,1500));
console.log('day_total',JSON.stringify(live.day_total).slice(0,600));
