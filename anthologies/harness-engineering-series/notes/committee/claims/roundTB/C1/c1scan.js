// node c1scan.js file...  : walk JSON strings, report absolute-path-looking values
const fs = require('fs');
const re = /(?<![A-Za-z0-9])[A-Za-z]:[\\/]|\\\\[A-Za-z]|(?<![\w.])\/(Users|home|mnt|etc|var|opt|tmp)\//;
for (const f of process.argv.slice(2)) {
  let t = fs.readFileSync(f, 'utf8'); const i = t.indexOf(' '); const code = t.slice(0, i); let j;
  try { j = JSON.parse(t.slice(i + 1)); } catch { console.log(f, 'not JSON'); continue; }
  let n = 0, hits = [];
  (function w(v, p) { if (typeof v === 'string') { n++; if (re.test(v)) hits.push(p + ' = ' + v.slice(0, 100)); } else if (v && typeof v === 'object') for (const k in v) w(v[k], p + '.' + k); })(j, '');
  console.log(f, 'http', code, 'strings', n, 'hits', hits.length); hits.slice(0, 10).forEach(h => console.log('  ', h));
}
