const fs = require('fs'), path = require('path');
const F = 'F:\\Programming\\williams-home-library\\Factory';
const ev = (id) => fs.readFileSync(path.join(F, 'packets', id, 'events.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const m = ev('M-MONO-016-s1');
// W5: lines 30-47 step/result
console.log('W5 lines 33-47:'); m.slice(32).forEach((e, i) => console.log(33 + i, e.loop, e.step, e.item, e.result, e.passed, e.failed, e.total, e.started, e.finished));
console.log('W5 failures by line', m.map((e, i) => (e.result === 'fail' ? (i + 1) + ':' + e.step : null)).filter(Boolean).join(' '));
// W7: define/judge token fields
for (const id of ['M-MONO-016-s1', 'entitlements-relational']) { const e = ev(id); const dj = e.filter((x) => x.step === 'define' || x.step === 'judge'); console.log('W7', id, 'define/judge lines', dj.length, 'with tokens_in', dj.filter((x) => x.tokens_in != null).length, 'with tokens_out', dj.filter((x) => x.tokens_out != null).length); }
// W6: cards worker tokens from belt
const b = JSON.parse(fs.readFileSync(path.join(__dirname, 'live-belt.json'), 'utf8'));
const L = b.lanes;
console.log('W6 cards.home', JSON.stringify(L.cards.home), 'cards.frontier', JSON.stringify(L.cards.frontier), 'jobs.home', JSON.stringify(L.jobs.home), 'stories.home', JSON.stringify(L.stories.home), 'stories.frontier', JSON.stringify(L.stories.frontier));
const home = [L.cards.home, L.jobs.home, L.stories.home].reduce((a, x) => a + x.tokens_in + x.tokens_out, 0);
const fr = [L.cards.frontier, L.jobs.frontier, L.stories.frontier].reduce((a, x) => a + x.tokens_in + x.tokens_out, 0);
console.log('home', home, 'frontier', fr, 'home share', (home / (home + fr) * 100).toFixed(2));
// W6 independent: cards worker tokens from logs
const cards = JSON.parse(fs.readFileSync(path.join(__dirname, 'cards.json'), 'utf8')).filter((c) => c.j);
const num = (s) => { const k = /^([\d.]+)(k?)$/i.exec(s); return k ? Math.round(parseFloat(k[1]) * (k[2] ? 1000 : 1)) : 0; };
let tin = 0, tout = 0, n = 0, logs = 0, nolog = 0;
for (const c of cards) { const st = c.j.stages || {}; const atts = (st.worker && st.worker.attempts) || null; const s = JSON.stringify(c.j); const ms = [...s.matchAll(/Tokens: ([\d.]+k?) sent, ([\d.]+k?) received/g)]; if (ms.length) logs++; else nolog++; for (const x of ms) { tin += num(x[1]); tout += num(x[2]); n++; } }
console.log('W6 raw result.json regex Tokens matches', n, tin, tout, tin + tout, 'cards with', logs, 'without', nolog);
// W9
const U = fs.readFileSync(path.join(F, 'pipelines', 'runs', 'usage.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const days = {}; for (const u of U) { const d = new Date(u.t1 * 1000), k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); days[k] = (days[k] || 0) + 1; }
const days0 = {}; for (const u of U) { const k = new Date(u.t0 * 1000).toISOString().slice(0, 10); days0[k] = (days0[k] || 0) + 1; }
console.log('W9 local-day by t1', days, 'utc-day by t0', days0, 'first t0', new Date(Math.min(...U.map((u) => u.t0)) * 1000).toISOString(), 'last t1', new Date(Math.max(...U.map((u) => u.t1)) * 1000).toISOString());
let has = 0, miss = [], missFail = 0; for (const u of U) { const f = path.join(F, 'pipelines', 'out', u.kind, u.id + '.md'); if (fs.existsSync(f)) has++; else { miss.push(u.id); if (u.check !== true) missFail++; } }
console.log('W9 out files exist', has, 'missing', miss.length, 'missing among failed', missFail, 'failed total', U.filter((u) => u.check !== true).length, 'kinds', [...new Set(U.map((u) => u.kind))]);
console.log('W9 dup ids', U.length - new Set(U.map((u) => u.kind + '/' + u.id)).size);
