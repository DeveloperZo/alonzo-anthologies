const fs=require('fs'),path=require('path'),os=require('os');
const mid=new Date();mid.setHours(0,0,0,0);const M=mid.getTime()/1000;
const root=path.join(os.homedir(),'.claude','projects');const seen=new Map();let files=0,maxdepth=0;let turns=0;
function walk(d,dep){let es=[];try{es=fs.readdirSync(d,{withFileTypes:true})}catch{return}for(const e of es){const p=path.join(d,e.name);if(e.isDirectory())walk(p,dep+1);else if(e.name.endsWith('.jsonl')){const s=fs.statSync(p);if(s.mtimeMs/1000<M)continue;files++;maxdepth=Math.max(maxdepth,dep);
for(const l of fs.readFileSync(p,'utf8').split('\n')){ if(l.includes('"type":"user"')){try{const j=JSON.parse(l);const m=j.message;if(j.timestamp&&m&&typeof m.content==='string'&&!j.isMeta&&Date.parse(j.timestamp)/1000>=M)turns++}catch{}continue}
if(!l.includes('"usage"'))continue;let j;try{j=JSON.parse(l)}catch{continue}const m=j.message,u=m&&m.usage;if(!u||!j.timestamp||!m.model||m.model==='<synthetic>')continue;const t=Date.parse(j.timestamp)/1000;if(t<M)continue;
const r=[u.input_tokens||0,u.cache_read_input_tokens||0,u.cache_creation_input_tokens||0,u.output_tokens||0];const k=(m.id||'')+(j.requestId||'')||p+t;const o=seen.get(k);if(!o)seen.set(k,r);else for(let i=0;i<4;i++)o[i]=Math.max(o[i],r[i]);}}}}
walk(root,0);let i=0,out=0;for(const r of seen.values()){i+=r[0]+r[1]+r[2];out+=r[3]}
console.log(JSON.stringify({files,maxdepth,msgs:seen.size,tokens_in:i,tokens_out:out,total:i+out,turns,at:new Date().toISOString()}));
