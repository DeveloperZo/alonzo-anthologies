const fs=require('fs'),os=require('os'),path=require('path');
const led=path.join(os.homedir(),'.kiro','crew','usage','tokens');
for(const f of fs.readdirSync(led).filter(x=>/^\d{4}-\d\d-\d\d\.jsonl$/.test(x)).sort()){
  const L=fs.readFileSync(path.join(led,f),'utf8').split('\n').filter(Boolean);let n=0,cr=0,bad=0,nc=0;
  for(const l of L){try{const j=JSON.parse(l);n++;if(typeof j.credits==='number')cr+=j.credits;else nc++;}catch{bad++}}
  console.log(f,'lines',L.length,'parsed',n,'credit-sum',cr.toFixed(1),'no-credit-lines',nc,'bad',bad);}
// claude: all jsonl anywhere under projects, any depth, with usage, per local day, dedupe by msgid+reqid
const msgs=new Map();let files=0,deep=0;
const walk=(d,dep)=>{for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory()){walk(p,dep+1);continue;}
 if(!e.name.endsWith('.jsonl'))continue;if(fs.statSync(p).mtimeMs<Date.now()-5*864e5)continue;files++;if(dep>3)deep++;
 for(const l of fs.readFileSync(p,'utf8').split('\n')){if(!l.includes('"usage"'))continue;let j;try{j=JSON.parse(l)}catch{continue}const m=j.message,u=m&&m.usage;if(!u||!m.model||m.model==='<synthetic>')continue;
  const k=(m.id||'')+(j.requestId||'');const v=(u.input_tokens||0)+(u.cache_read_input_tokens||0)+(u.cache_creation_input_tokens||0)+(u.output_tokens||0);const o=msgs.get(k);if(!o||o.v<v)msgs.set(k,{ts:j.timestamp,model:m.model,v});}}};
walk(path.join(os.homedir(),'.claude','projects'),0);
const by={};for(const x of msgs.values()){const d=new Date(x.ts).toLocaleDateString('sv-SE');const key=d+' '+x.model;by[key]=(by[key]||0)+x.v;}
console.log('claude files(5d)',files,'deeper than 3:',deep);console.log(by);
