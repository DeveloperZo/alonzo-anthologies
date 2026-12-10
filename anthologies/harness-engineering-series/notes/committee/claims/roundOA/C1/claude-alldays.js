const fs=require('fs'),os=require('os'),path=require('path');
const P=JSON.parse(fs.readFileSync('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/data/prices.json','utf8'));
const msgs=new Map();const days={};
const walk=(d,dep)=>{let es;try{es=fs.readdirSync(d,{withFileTypes:true})}catch{return}for(const e of es){const p=path.join(d,e.name);if(e.isDirectory()){if(dep<4)walk(p,dep+1);continue}
if(!e.name.endsWith('.jsonl'))continue;for(const l of fs.readFileSync(p,'utf8').split('\n')){if(!l.includes('"usage"'))continue;let j;try{j=JSON.parse(l)}catch{continue}const m=j.message,u=m&&m.usage;if(!u||!m.model||m.model==='<synthetic>')continue;const k=(m.id||'')+(j.requestId||''),cw=u.cache_creation||{};
const v=[u.input_tokens||0,u.cache_read_input_tokens||0,u.cache_creation_input_tokens||0,u.output_tokens||0,cw.ephemeral_1h_input_tokens||0,cw.ephemeral_5m_input_tokens||0];const o=msgs.get(k);msgs.set(k,{model:m.model,ts:j.timestamp,v:o?o.v.map((x,i)=>Math.max(x,v[i])):v})}}};
walk(path.join(os.homedir(),'.claude','projects'),0);
let tot=0,cr=0,cost=0;for(const{model,ts,v}of msgs.values()){const d=new Date(ts).toLocaleDateString('sv-SE');const p=P.models[model];const t=v[0]+v[1]+v[2]+v[3];let c=0;if(p){const w1=v[4],w5=v[5]||Math.max(0,v[2]-w1);c=(v[0]*p.in+v[1]*p.cache_read+w5*p.cache_write_5m+w1*p.cache_write_1h+v[3]*p.out)/1e6}
days[d]=days[d]||{msgs:0,tok:0,cacheRead:0,usd:0,models:{}};days[d].msgs++;days[d].tok+=t;days[d].cacheRead+=v[1];days[d].usd+=c;days[d].models[model]=1;tot+=t;cr+=v[1];cost+=c}
console.log(JSON.stringify({allDays:days,totalTok:tot,cacheReadShare:cr/tot,usd:cost},null,1));
