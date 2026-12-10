const fs = require('fs'); const tag = process.argv[2] || 't1';
const J = (n) => JSON.parse(fs.readFileSync(`${tag}-${n}`, 'utf8'));
const rq = J('rec-requests.json').requests, sm = J('rec-samples.json'), meter = J('meter-api.json'), vp = J('studio-viewport.json'), fl = J('studio-flows.json');
const prom = {}; for (const l of fs.readFileSync(`${tag}-hab-metrics.txt`, 'utf8').split('\n')) { const m = l.match(/^([a-zA-Z_:][\w:]*)\s+([-+0-9.eE]+)\s*$/); if (m) prom[m[1]] = +m[2]; }
const lo = new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()).getTime() / 1000;
console.log('local midnight epoch', lo, new Date(lo * 1000).toString());
const sum = (a, f) => a.reduce((x, r) => x + f(r), 0);
const by = {}; for (const r of rq) { const k = (r.how || '?') + '/' + (r.caller || 'null'); const b = by[k] || (by[k] = { n: 0, p: 0, g: 0 }); b.n++; b.p += r.prompt; b.g += r.gen; }
console.log('RECORDER requests today', rq.length, 'prompt', sum(rq, (r) => r.prompt), 'gen', sum(rq, (r) => r.gen), 'total', sum(rq, (r) => r.prompt + r.gen));
console.log('  outside local day:', rq.filter((r) => r.t1 < lo).length); console.log('  by how/caller', JSON.stringify(by));
const dup = new Map(); for (const r of rq) dup.set(r.id, (dup.get(r.id) || 0) + 1); console.log('  duplicate ids', [...dup.values()].filter((v) => v > 1).length);
const nb = rq.filter((r) => r.how !== 'backfill'); console.log('  non-backfill', nb.length, sum(nb, (r) => r.prompt), sum(nb, (r) => r.gen), 'earliest t1', new Date(Math.min(...nb.map((r) => r.t1)) * 1000).toString());
const bf = rq.filter((r) => r.how === 'backfill'); console.log('  backfill', bf.length, sum(bf, (r) => r.prompt), sum(bf, (r) => r.gen), 'range', new Date(Math.min(...bf.map((r) => r.t1)) * 1000).toString(), new Date(Math.max(...bf.map((r) => r.t1)) * 1000).toString());
// samples
const s = sm.samples; console.log('samples', s.length, 'first', new Date(s[0][0] * 1000).toString(), 'last', new Date(s[s.length - 1][0] * 1000).toString());
let resets = []; for (let i = 1; i < s.length; i++) if (s[i][1] < s[i - 1][1] || s[i][2] < s[i - 1][2]) resets.push([s[i - 1][0], s[i][0], s[i - 1][1], s[i][1], s[i - 1][2], s[i][2]]);
console.log('counter resets', JSON.stringify(resets));
let dp = 0, dg = 0; for (let i = 1; i < s.length; i++) { const a = s[i][1] - s[i - 1][1], b = s[i][2] - s[i - 1][2]; dp += a < 0 ? s[i][1] : a; dg += b < 0 ? s[i][2] : b; }
console.log('counter delta over samples', 'prompt', dp, 'gen', dg, 'total', dp + dg, 'span', new Date(s[0][0] * 1000).toLocaleTimeString(), '->', new Date(s[s.length - 1][0] * 1000).toLocaleTimeString());
const lastS = s[s.length - 1]; console.log('last sample counters', lastS, ' live /metrics', prom['llamacpp:prompt_tokens_total'], prom['llamacpp:tokens_predicted_total']);
// meter
console.log('METER keys', Object.keys(meter)); console.log(JSON.stringify({ today: meter.today, all: meter.all_time, by: meter.by_caller_today }));
// viewport
const t = vp.totals; console.log('VIEWPORT observed today', JSON.stringify(t.observed.today), 'server', JSON.stringify({ p: t.server.prompt, g: t.server.gen }), 'meter', JSON.stringify(t.meter && { t: t.meter.today }), 'started', new Date(vp.started).toString());
console.log('FLOWS', JSON.stringify(fl.rows), JSON.stringify(fl.routes));
