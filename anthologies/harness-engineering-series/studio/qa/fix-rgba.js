const fs = require('fs');
const f = process.argv[2];
let t = fs.readFileSync(f, 'utf8');
const fixes = [
  "`rgba(${col},${(.35+.5*a).toFixed(2)})`",
  "`rgba(${g.col},${((1-g.t)*.6).toFixed(2)})`",
  "`rgba(${p.home?HC:PC},${(.28-j*.04).toFixed(2)})`"
];
let i = 0;
t = t.replace(/\r?gba\(,\)/g, () => fixes[i++] || 'null');
fs.writeFileSync(f, t);
console.log('fixed', i);
