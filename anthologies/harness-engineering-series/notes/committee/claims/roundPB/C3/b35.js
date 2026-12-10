const fs=require('fs'),path=require('path');
const D='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/data';
const th=fs.readdirSync(D+'/threads').map(f=>{try{return JSON.parse(fs.readFileSync(D+'/threads/'+f,'utf8'))}catch{return null}}).filter(Boolean);
console.log('threads total (files with id&bot):',th.filter(t=>t.id&&t.bot).length,'files:',fs.readdirSync(D+'/threads').length);
const tt=JSON.parse(fs.readFileSync(D+'/test-threads.json','utf8')).ids||{};
console.log('test-threads.json ids:',Object.keys(tt).length);
const isT=t=>!!tt[t.id]||/^(qa-|zz-|test-)/i.test(String(t.bot));
const all=th.filter(t=>t.id&&t.bot);
console.log('tagged as test by overview rule:',all.filter(isT).length,'of',all.length);
const b=all.filter(t=>t.bot==='builder');
console.log('builder threads all:',b.length,'non-test:',b.filter(t=>!isT(t)).length);
const since=Date.now()-7*864e5;
for(const [lab,set] of [['all',b],['nontest',b.filter(t=>!isT(t))]]){
 const w=set.filter(t=>Date.parse(t.updated)>=since);
 const tok=w.reduce((s,t)=>s+(t.usage||[]).reduce((a,u)=>a+(u.prompt||0)+(u.output||0),0),0);
 const tokAll=set.reduce((s,t)=>s+(t.usage||[]).reduce((a,u)=>a+(u.prompt||0)+(u.output||0),0),0);
 console.log(lab,'7d threads',w.length,'failed7d',w.filter(t=>t.state==='failed').length,'tokens7d',tok,'tokensAllTime',tokAll);
}
console.log('builder states',JSON.stringify(b.filter(t=>!isT(t)).map(t=>[t.id,t.state,t.updated])));
console.log('reasons sample',JSON.stringify(Object.values(tt).map(x=>x.why).reduce((m,w)=>(m[w]=(m[w]||0)+1,m),{})));
