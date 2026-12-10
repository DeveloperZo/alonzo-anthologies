const fs=require('fs'),os=require('os'),path=require('path');
const d=path.join(os.homedir(),'.kiro','crew','usage','tokens');
const out={time:new Date().toISOString(),days:{}};
for(const f of fs.readdirSync(d).filter(x=>/^2026-12-\d\d\.jsonl$/.test(x))){
 let c=0,n=0,bad=0;const byTsDay={};
 for(const l of fs.readFileSync(path.join(d,f),'utf8').split('\n')){if(!l.trim())continue;try{const j=JSON.parse(l);if(typeof j.credits==='number'){c+=j.credits;n++;const k=j.ts.slice(0,10);byTsDay[k]=(byTsDay[k]||0)+j.credits;}}catch{bad++}}
 out.days[f.slice(0,10)]={credits:+c.toFixed(2),lines:n,bad,byTsDay};
}
// claude
const P={in:4,cw5:5,cw1h:8,cr:0.2,out:20};let tot={i:0,o:0,cw:0,cr:0,msgs:0},files=0;
const root=path.join(os.homedir(),'.claude','projects');const seen=new Set();
function walk(p){for(const e of fs.readdirSync(p,{withFileTypes:true})){const q=path.join(p,e.name);if(e.isDirectory())walk(q);else if(e.name.endsWith('.jsonl')){files++;for(const l of fs.readFileSync(q,'utf8').split('\n')){if(!l.includes('"usage"'))continue;try{const j=JSON.parse(l);const u=j.message&&j.message.usage;if(!u||!j.timestamp)continue;const t=new Date(j.timestamp);const ld=new Date(t.getTime()-t.getTimezoneOffset()*60000).toISOString().slice(0,10);if(ld<'2026-12-06'||ld>'2026-12-08')continue;const id=(j.message.id||'')+(j.requestId||'');if(id&&seen.has(id))continue;seen.add(id);tot.msgs++;tot.i+=u.input_tokens||0;tot.o+=u.output_tokens||0;tot.cw+=u.cache_creation_input_tokens||0;tot.cr+=u.cache_read_input_tokens||0;}catch{}}}}}
try{walk(root)}catch(e){out.claudeErr=e.message}
out.claude={files,...tot,sumIO:tot.i+tot.o,sumAll:tot.i+tot.o+tot.cw+tot.cr,usdIfAll5m:+((tot.i*P.in+tot.o*P.out+tot.cw*P.cw5+tot.cr*P.cr)/1e6).toFixed(3)};
console.log(JSON.stringify(out,null,1));

