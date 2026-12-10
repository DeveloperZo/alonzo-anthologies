const fs=require('fs');
const D='F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/data/threads';
const rows=[];
for(const f of fs.readdirSync(D)){const t=JSON.parse(fs.readFileSync(D+'/'+f,'utf8'));if(t.bot!=='repo-summariser')continue;
 const u=(t.messages||[]).find(m=>m.role==='user'),a=[...(t.messages||[])].reverse().find(m=>m.role==='assistant'&&String(m.content||'').trim().length>2);
 const dt=u&&a&&u.ts&&a.ts?((Date.parse(a.ts)-Date.parse(u.ts))/1000):null;
 rows.push({id:t.id,created:t.created,state:t.state,first:String((u||{}).content||'').slice(0,40),secs:dt,model:(t.usage||[])[0]&&t.usage[0].model,ms:(t.usage||[]).reduce((s,x)=>s+(x.ms||0),0)/1000,reply:a?String(a.content).slice(0,70).replace(/\s+/g,' '):''});
}
rows.sort((a,b)=>String(a.created).localeCompare(String(b.created)));
for(const r of rows)console.log(JSON.stringify(r));
const secs=rows.filter(r=>r.secs!=null&&r.state==='finished').map(r=>r.secs).sort((a,b)=>a-b);
console.log('n finished',secs.length,'min',secs[0],'median',secs[Math.floor(secs.length/2)],'max',secs[secs.length-1]);
console.log('models',[...new Set(rows.map(r=>r.model))].join(','));
