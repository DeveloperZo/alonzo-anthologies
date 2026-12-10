const fs=require('fs'),os=require('os'),path=require('path');
const d=path.join(os.homedir(),'.kiro','crew','usage','tokens');
function cum(day,hhmm){let c=0;for(const l of fs.readFileSync(path.join(d,day+'.jsonl'),'utf8').split('\n')){if(!l.trim())continue;try{const j=JSON.parse(l);if(typeof j.credits!=='number')continue;const t=new Date(j.ts);const lt=j.ts.slice(0,10)+' '+j.ts.slice(11,16);if(lt<=day+' '+hhmm)c+=j.credits;}catch{}}return c;}
const r={};for(const [d1,h] of [['2026-12-08','20:25'],['2026-12-07','20:25'],['2026-12-09','03:54'],['2026-12-08','03:54'],['2026-12-08','23:00']]){const c=cum(d1,h);r[d1+' '+h]={credits:+c.toFixed(2),usd:+(c*0.02).toFixed(3)};}
console.log(JSON.stringify(r,null,1));
