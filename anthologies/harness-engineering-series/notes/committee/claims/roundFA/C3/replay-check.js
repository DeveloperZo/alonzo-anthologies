const fs=require('fs');const F='F:/Programming/williams-home-library/Factory/packets/entitlements-relational/events.jsonl';
const ev=fs.readFileSync(F,'utf8').split('\n').filter(x=>x.trim()).map(JSON.parse);
for(const T of ['2026-12-03T04:45:00Z','2026-12-03T04:45:59Z','2026-12-03T04:46:00Z']){const t=Date.parse(T);const c={};for(const e of ev){if(e.step!=='execute')continue;if(Date.parse(e.finished)<=t){c[e.result]=(c[e.result]||0)+1}}console.log(T,JSON.stringify(c))}
console.log(ev.filter(e=>e.step==='execute'&&e.result==='fail').map(e=>e.finished).slice(10,14));
