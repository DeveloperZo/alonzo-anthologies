// Independent duplicate-pair count on the stale PC copy of the recorder file (read-only).
const fs = require('fs'), os = require('os'), path = require('path');
const f = path.join(os.homedir(), '.studio', 'history', 'requests-2026-12-08.jsonl');
const rq = fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
console.log('records', rq.length, 'tokens', rq.reduce((a, r) => a + r.prompt + r.gen, 0));
const pairs = [], used = new Set();
for (let i = 0; i < rq.length; i++) for (let j = i + 1; j < rq.length; j++) {
  const a = rq[i], b = rq[j]; let why = null;
  if (a.id && a.id === b.id) why = 'same-id';
  else if (a.task != null && a.task === b.task && a.slot === b.slot && Math.abs(a.t1 - b.t1) < 600) why = 'slot+task';
  else if (a.prompt === b.prompt && a.gen === b.gen && Math.abs((a.mts || a.t1) - (b.mts || b.t1)) <= 3 && (a.slot == null || b.slot == null)) why = 'prompt+gen<=3s';
  if (why) pairs.push({ i, j, why, a: a.how, b: b.how, tok: Math.min(a.prompt + a.gen, b.prompt + b.gen) });
}
const by = {}; for (const p of pairs) { const k = p.why + ' [' + [p.a, p.b].sort().join(' + ') + ']'; by[k] = by[k] || { n: 0, tok: 0 }; by[k].n++; by[k].tok += p.tok; }
console.log('pairs', pairs.length, 'extra tokens', pairs.reduce((a, p) => a + p.tok, 0));
console.log(JSON.stringify(by, null, 1));
const total = rq.reduce((a, r) => a + r.prompt + r.gen, 0);
console.log('share of file tokens', (pairs.reduce((a, p) => a + p.tok, 0) / total * 100).toFixed(2) + '%');
