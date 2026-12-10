const fs=require('fs');const F='F:/Programming/williams-home-library/Factory/';
const L=fs.readFileSync(F+'pipelines/runs/usage.jsonl','utf8').split('\n');
console.log('rawsplit',L.length,'nonblank',L.filter(x=>x.trim()).length);
let n=0,p=0,f=0,tp=0,tc=0,tr=0,bad=0,ids=new Set(),ck={};
for(const l of L){if(!l.trim())continue;let r;try{r=JSON.parse(l)}catch(e){bad++;continue}n++;ids.add(r.id);ck[String(r.check)]=(ck[String(r.check)]||0)+1;if(r.check===true)p++;else f++;tp+=r.prompt||0;tc+=r.completion||0;tr+=r.reasoning||0}
console.log({n,p,f,bad,uniqueIds:ids.size,ck,prompt:tp,completion:tc,reasoning:tr,p_plus_c:tp+tc,all3:tp+tc+tr});
