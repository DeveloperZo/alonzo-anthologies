const fs = require('fs');
const lo = new Date(2026, 11, 8).getTime() / 1000, rs = new Date('2026-12-08T18:20:40-06:00').getTime() / 1000, cut = 1796784617;
const rows = fs.readFileSync('F:/Programming/williams-home-library/Factory/pipelines/runs/usage.jsonl', 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const w = (a, b) => { const x = rows.filter((r) => r.t1 >= a && r.t1 < b); return { n: x.length, p: x.reduce((s, r) => s + r.prompt, 0), c: x.reduce((s, r) => s + r.completion, 0), reasoning: x.reduce((s, r) => s + (r.reasoning || 0), 0), passed: x.filter((r) => r.check === true).length }; };
console.log('usage.jsonl rows', rows.length, 'first', new Date(rows[0].t1 * 1000).toString(), 'last', new Date(rows[rows.length - 1].t1 * 1000).toString());
console.log('midnight->restart(18:20:40)', JSON.stringify(w(lo, rs)));
console.log('restart->snapshot', JSON.stringify(w(rs, cut)));
console.log('midnight->snapshot', JSON.stringify(w(lo, cut)));
const hrs = {}; for (const r of rows.filter((r) => r.t1 >= lo)) { const h = new Date(r.t1 * 1000).getHours(); hrs[h] = (hrs[h] || 0) + 1; } console.log('rows per hour today', JSON.stringify(hrs));
// recorder duplicates + overlap
const rq = JSON.parse(fs.readFileSync('t1-rec-requests.json', 'utf8')).requests;
const m = new Map(); for (const r of rq) (m.get(r.id) || m.set(r.id, []).get(r.id)).push(r);
const d = [...m.values()].filter((v) => v.length > 1); console.log('dup ids', d.length, 'extra prompt', d.reduce((s, v) => s + v.slice(1).reduce((a, r) => a + r.prompt, 0), 0), 'extra gen', d.reduce((s, v) => s + v.slice(1).reduce((a, r) => a + r.gen, 0), 0));
console.log('example dup', JSON.stringify(d[0].map((r) => ({ id: r.id, how: r.how, src: r.src, caller: r.caller, t1: r.t1, p: r.prompt, g: r.gen }))));
const uniq = [...m.values()].map((v) => v[0]); console.log('unique recorder requests', uniq.length, 'prompt', uniq.reduce((s, r) => s + r.prompt, 0), 'gen', uniq.reduce((s, r) => s + r.gen, 0));
// recorder window restart->snapshot, dedup by id
const win = uniq.filter((r) => r.t1 >= rs && r.t1 < cut); console.log('recorder uniq restart->snapshot', win.length, win.reduce((s, r) => s + r.prompt, 0), win.reduce((s, r) => s + r.gen, 0));
const pre = uniq.filter((r) => r.t1 < rs); console.log('recorder uniq before 18:20:40', pre.length, pre.reduce((s, r) => s + r.prompt, 0), pre.reduce((s, r) => s + r.gen, 0), 'hows', JSON.stringify(pre.reduce((a, r) => (a[r.how] = (a[r.how] || 0) + 1, a), {})));
// Studio ollama log
try { const s = fs.readFileSync('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/data/ollama-log.jsonl', 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); const t = s.filter((r) => Date.parse(r.ts) / 1000 >= lo);
  console.log('studio ollama-log rows today', t.length, 'p', t.reduce((a, r) => a + (r.prompt_eval_count || 0), 0), 'g', t.reduce((a, r) => a + (r.eval_count || 0), 0), 'since restart', t.filter((r) => Date.parse(r.ts) / 1000 >= rs).length); } catch (e) { console.log('studio log', e.message); }
