const fs=require('fs'),os=require('os'),path=require('path');
const L=fs.readFileSync(path.join(os.homedir(),'.kiro','crew','usage','tokens','2026-12-08.jsonl'),'utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l));
const T=new Date('2026-12-08T20:25:00-06:00').getTime()/1000;let s=0,n=0;for(const j of L){if(typeof j.credits==='number'&&Date.parse(j.ts)/1000<=T){s+=j.credits;n++}}
console.log({T,credits:s,n,usd:s*0.02});
const c=new Date('2026-12-08T20:25:00-06:00').getTime()/1000;
// claude up to T
