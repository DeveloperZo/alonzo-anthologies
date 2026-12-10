const fs=require('fs');
const D='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/data';
const have=new Set(fs.readdirSync(D+'/threads').map(f=>f.replace(/\.json$/,'')));
for(const f of ['runs.jsonl','ollama-log.jsonl','opencode-events.jsonl']){
  const ids=new Set(); let n=0, first='';
  for(const l of fs.readFileSync(D+'/'+f,'utf8').split('\n')){ if(!l.trim())continue; try{const j=JSON.parse(l); n++; const t=j.thread||j.threadId||j.tid; if(t) ids.add(t);}catch{} }
  const missing=[...ids].filter(t=>!have.has(t));
  console.log(f,'lines',n,'distinct thread ids',ids.size,'missing thread files',missing.length, missing.slice(0,8).join(','));
}
const bots=new Set(fs.readdirSync('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/bots').map(f=>f.replace(/\.json$/,'')));
const by={}; for(const id of have){ const t=JSON.parse(fs.readFileSync(D+'/threads/'+id+'.json','utf8')); by[t.bot]=(by[t.bot]||0)+1;} console.log(JSON.stringify(by));
console.log('memory dir',fs.readdirSync(D+'/memory').length, fs.readdirSync(D+'/memory').slice(0,10).join(','));
