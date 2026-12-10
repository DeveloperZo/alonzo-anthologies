const fs = require('fs');
const D = 'F:\\Programming\\alonzo-anthologies\\anthologies\\harness-engineering-series\\studio\\data';
const th = fs.readdirSync(D + '\\threads').map((f) => JSON.parse(fs.readFileSync(D + '\\threads\\' + f, 'utf8')));
const tags = JSON.parse(fs.readFileSync(D + '\\test-threads.json', 'utf8')).ids;
const isT = (t) => !!tags[t.id] || /^(qa-|zz-|test-)/i.test(String(t.bot));
const first = (t) => String(((t.messages || []).find((m) => m.role === 'user') || {}).content || '').replace(/\s+/g, ' ').slice(0, 70);
const tg = Object.values(tags).map((v) => v.tagged).sort(); console.log('tag times', tg[0], tg[tg.length - 1]);
for (const cut of ['2026-12-09T06:53:20Z', '2026-12-09T07:30:00Z', '2026-12-09T08:21:00Z']) { const o = th.filter((t) => t.created <= cut); console.log(cut, 'threads created by then', o.length, 'test', o.filter(isT).length); }
console.log('--- REAL threads (not tagged)'); for (const t of th.filter((t) => !isT(t))) console.log(t.created, t.bot, t.state, first(t));
console.log('--- tagged by "first message" for real bots, by day'); const c = {}; for (const t of th) { const g = tags[t.id]; if (g && /first message/.test(g.why)) { const k = t.created.slice(0, 10) + ' ' + t.bot; c[k] = (c[k] || 0) + 1; } } console.log(c);
console.log('--- sample tagged-by-first-message');
for (const t of th.filter((t) => tags[t.id] && /first message/.test(tags[t.id].why)).slice(0, 80)) console.log(t.created.slice(5, 16), t.bot, '|', first(t));
