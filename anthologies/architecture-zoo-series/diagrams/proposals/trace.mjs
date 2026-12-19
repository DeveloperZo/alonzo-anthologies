// Which functions run for commands (POST) and which for queries (GET)? Measured with V8 coverage, not judged by eye.
// Usage: node trace.mjs <program folder> <out.json>
import { Session } from 'node:inspector/promises'; import { pathToFileURL, fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path';
const dir = path.resolve(process.argv[2]); const s = new Session(); s.connect(); await s.post('Profiler.enable'); await s.post('Profiler.startPreciseCoverage', { callCount: true, detailed: false });
const { createApp } = await import(pathToFileURL(path.join(dir, 'app.mjs')));
let t = Date.parse('2027-01-01T12:00:00Z'), n = 0; const app = createApp({ clock: { now: () => new Date(t) }, payments: { async charge() { return { chargeId: 'c' + ++n }; }, async refund() { return {}; } } });
const seen = { POST: {}, GET: {} }, ranges = {};
const take = async (m) => { for (const r of (await s.post('Profiler.takePreciseCoverage')).result) { if (!r.url.startsWith('file:')) continue; const f = path.relative(dir, fileURLToPath(r.url)).replaceAll('\\', '/'); if (f.startsWith('..')) continue; for (const fn of r.functions) { const g = fn.ranges[0], k = `${f}:${g.startOffset}:${g.endOffset}`; ranges[k] = [f, g.startOffset, g.endOffset, fn.functionName]; if (m && g.count) seen[m][k] = 1; } } };
await take(); // drop module loading and construction
const go = async (method, p, body, query = {}) => { const r = await app.handle({ method, path: p, body, query }); if (r.status >= 300) throw new Error(`${method} ${p} ${JSON.stringify(r)}`); await take(method); return r.body; };
const seats = ['A', 'B', 'C', 'D'].map((id) => ({ id, price: 5000 })), startsAt = '2027-02-01T12:00:00Z', ev = (await go('POST', '/events', { name: 'Opera', startsAt, seats })).id;
const buy = async (seatId) => { const h = await go('POST', '/holds', { eventId: ev, seatId, buyer: 'ana' }); return (await go('POST', '/tickets', { holdId: h.id, cardToken: 'ok' })).id; };
const a = await buy('A'), b = await buy('B'); await go('POST', '/holds', { eventId: ev, seatId: 'C', buyer: 'bo' }); t += 700e3;
for (const p of ['/events', `/events/${ev}/seats`, `/tickets/${a}`, `/tickets/${a}/refund-quote`, '/buyers/ana/tickets']) await go('GET', p);
await go('GET', '/reports/sales', null, { eventId: ev }); await go('POST', `/tickets/${a}/cancel`); await go('POST', `/events/${ev}/cancel`);
const out = {}; const files = [...new Set(Object.values(ranges).map((r) => r[0]))].sort();
for (const f of files) { const src = fs.readFileSync(path.join(dir, f), 'utf8'), lines = src.replace(/\n$/, '').split('\n'); let at = 0;
  // Only class methods and handle() count as units. Inline callbacks belong to the method around them.
  const fns = Object.entries(ranges).filter(([, r]) => r[0] === f && r[3] && !/^(createApp|constructor|[A-Z].*)$/.test(r[3]) && /^\s+(async )?\w+\(/.test(src.slice(src.lastIndexOf('\n', r[1]) + 1, src.indexOf('\n', r[1]))));
  out[f] = lines.map((text) => { const mid = at + text.length - text.trimStart().length; at += text.length + 1; const own = fns.filter(([, r]) => r[1] <= mid && mid < r[2] && text.trim()).sort((x, y) => (x[1][2] - x[1][1]) - (y[1][2] - y[1][1]))[0];
    const c = own && seen.POST[own[0]], q = own && seen.GET[own[0]]; return { text, fn: own ? own[1][3] : '', use: c && q ? 'both' : c ? 'command' : q ? 'query' : own ? 'never' : 'shared' }; }); }
fs.writeFileSync(process.argv[3], JSON.stringify(out)); const by = {}; for (const f in out) for (const l of out[f]) if (l.fn) (by[l.use] ??= new Set()).add(`${f}:${l.fn}`); for (const k in by) console.log(k, [...by[k]].join(' ')); const c = {}; for (const f in out) for (const l of out[f]) c[l.use] = (c[l.use] || 0) + 1; console.log(c);
