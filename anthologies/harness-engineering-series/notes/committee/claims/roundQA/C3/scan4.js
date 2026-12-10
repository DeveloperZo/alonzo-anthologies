const fs=require('fs');const d=JSON.parse(fs.readFileSync(__dirname+'/scan3.out.json','utf8'));
const rows=d.rows;console.log('rows',rows.length,'non-diff hits',rows.filter(r=>r.hits.some(h=>!h.startsWith('$.diff'))).length,'nonjson/non200',rows.filter(r=>r.code!==200).length);
console.log('codes',JSON.stringify([...new Set(rows.map(r=>r.code))]));
console.log('non200 sample',JSON.stringify(rows.filter(r=>r.code!==200).slice(0,2)));
