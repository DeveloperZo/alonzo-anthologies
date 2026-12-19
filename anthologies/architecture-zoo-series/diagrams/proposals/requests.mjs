// Which functions does each request run? Measured with V8 coverage, not judged by eye.
// Usage: node trace.mjs <program folder> <out.json>
import { Session } from 'node:inspector/promises'; import { pathToFileURL, fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path';
const dir = path.resolve(process.argv[2]); const s = new Session(); s.connect(); await s.post('Profiler.enable'); await s.post('Profiler.startPreciseCoverage', { callCount: true, detailed: false });
const { createApp } = await import(pathToFileURL(path.join(dir, 'app.mjs')));
let t = Date.parse('2027-01-01T12:00:00Z'), n = 0; const app = createApp({ clock: { now: () => new Date(t) }, payments: { async charge() { return { chargeId: 'c' + ++n }; }, async refund() { return {}; } } });
const runs = {}, ranges = {};
const take = async (name) => { for (const r of (await s.post('Profiler.takePreciseCoverage')).result) { if (!r.url.startsWith('file:')) continue; const f = path.relative(dir, fileURLToPath(r.url)).replaceAll('\\', '/'); if (f.startsWith('..')) continue; for (const fn of r.functions) if (name && fn.ranges[0].count && /^[a-z]\w*$/.test(fn.functionName) && !['createApp', 'handle'].includes(fn.functionName)) (runs[name] ??= new Set()).add(`${f.replace('.mjs', '')}.${fn.functionName}`); } };
await take(); // drop module loading and construction
const go = async (name, method, p, body, query = {}) => { const r = await app.handle({ method, path: p, body, query }); if (r.status >= 300) throw new Error(`${method} ${p} ${JSON.stringify(r)}`); await take(name); return r.body; };
const seats = ['A', 'B', 'C', 'D'].map((id) => ({ id, price: 5000 })), startsAt = '2027-02-01T12:00:00Z', ev = (await go('create event', 'POST', '/events', { name: 'Opera', startsAt, seats })).id;
const buy = async (seatId) => { const h = await go('hold', 'POST', '/holds', { eventId: ev, seatId, buyer: 'ana' }); return (await go('buy', 'POST', '/tickets', { holdId: h.id, cardToken: 'ok' })).id; };
const a = await buy('A'); await buy('B'); await go('list events', 'GET', '/events'); await go('seats', 'GET', `/events/${ev}/seats`); await go('ticket', 'GET', `/tickets/${a}`); await go('quote', 'GET', `/tickets/${a}/refund-quote`); await go('my tickets', 'GET', '/buyers/ana/tickets');
await go('report', 'GET', '/reports/sales', null, { eventId: ev }); await go('cancel ticket', 'POST', `/tickets/${a}/cancel`); await go('cancel event', 'POST', `/events/${ev}/cancel`);
// Releasing expired holds runs before every request, so it is listed once and not repeated.
for (const n in runs) console.log(n.padEnd(14), [...runs[n]].filter((f) => !/releaseExpired|hold\.findAll/.test(f)).join(' '));
fs.writeFileSync(process.argv[3], JSON.stringify(Object.fromEntries(Object.entries(runs).map(([k, v]) => [k, [...v]])), null, 1));
