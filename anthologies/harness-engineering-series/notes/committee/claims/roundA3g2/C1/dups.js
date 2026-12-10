const fs=require('fs');const d=JSON.parse(fs.readFileSync('req-20261208.json','utf8'));const q=d.requests;
const out={};out.n=q.length;out.keys=Object.keys(d);
const by=(k)=>{const m=new Map();for(const r of q){const key=k(r);if(key==null)continue;(m.get(key)||m.set(key,[]).get(key)).push(r);}return [...m.values()].filter(a=>a.length>1);};
const ids=by(r=>r.id);out.dupIds=ids.length;
const st=by(r=>r.slot!=null&&r.task!=null?r.slot+'/'+r.task:null);out.dupSlotTask=st.length;
// same prompt+gen within 10s of t1
const sorted=[...q].sort((a,b)=>a.t1-b.t1);const pairs=[];
for(let i=0;i<sorted.length;i++)for(let j=i+1;j<sorted.length&&sorted[j].t1-sorted[i].t1<=10;j++){const a=sorted[i],b=sorted[j];if(a.prompt===b.prompt&&a.gen===b.gen&&a.how!=='backfill'&&b.how!=='backfill')pairs.push([a,b]);}
out.samePromptGenWithin10s=pairs.length;out.pairTokens=pairs.reduce((s,[a,b])=>s+Math.min(a.prompt+a.gen,b.prompt+b.gen),0);
out.pairHow=Object.entries(pairs.reduce((m,[a,b])=>{const k=[a.how,b.how].sort().join('+')+'|'+[a.src,b.src].sort().join('+');m[k]=(m[k]||0)+1;return m;},{}));
out.pairSample=pairs.slice(0,3).map(([a,b])=>[{how:a.how,src:a.src,slot:a.slot,task:a.task,t1:a.t1,p:a.prompt,g:a.gen,c:a.caller},{how:b.how,src:b.src,slot:b.slot,task:b.task,t1:b.t1,p:b.prompt,g:b.gen,c:b.caller}]);
const tot=q.reduce((s,r)=>s+r.prompt+r.gen,0);out.totalTokens=tot;out.srcs=Object.entries(q.reduce((m,r)=>{m[r.src]=(m[r.src]||0)+1;return m;},{}));
// duplicates after the fix deploy? latest dup pair time
out.latestPairT1=pairs.length?Math.max(...pairs.map(p=>p[1].t1)):null;out.nowRef=Date.now()/1000;
fs.writeFileSync('F1-C3-dups.json',JSON.stringify(out,null,1));console.log(JSON.stringify(out,null,1));
