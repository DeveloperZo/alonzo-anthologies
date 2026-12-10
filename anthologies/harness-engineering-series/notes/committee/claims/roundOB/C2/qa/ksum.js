const fs=require('fs'),os=require('os'),path=require('path');
const dir=path.join(os.homedir(),'.kiro','crew','usage','tokens');
function sum(d){const p={chats:0,workers:0,subagents:0,background:0};let n=0,out=0,bad=0,nonnum=0;
 for(const l of fs.readFileSync(path.join(dir,d+'.jsonl'),'utf8').split('\n')){if(!l.trim())continue;let j;try{j=JSON.parse(l)}catch{bad++;continue}
  if(typeof j.credits!=='number'){nonnum++;continue}n++;const ld=new Date(j.ts);const day=ld.toLocaleDateString('sv-SE');if(day!==d)out++;
  const slot=String(j.slot||''),part=j.surface==='subagent'?'subagents':/^bg:/.test(j.surface||'')?'background':/^chat-/.test(slot)?'workers':'chats';p[part]+=j.credits;}
 const t=p.chats+p.workers+p.subagents+p.background;const r=x=>Math.round(x*100)/100;return {day:d,n,out,bad,nonnum,total:r(t),chats:r(p.chats),workers:r(p.workers),subagents:r(p.subagents),background:r(p.background)};}
console.log(JSON.stringify(sum(process.argv[2]||new Date().toLocaleDateString('sv-SE'))));
if(process.argv[3]==='all')for(const f of fs.readdirSync(dir))if(/jsonl$/.test(f))console.log(JSON.stringify(sum(f.replace('.jsonl',''))));
