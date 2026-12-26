// Produces the numbers in lesson 1 by running the real ticket office with every
// combination of the three edited files.
// Usage: node specimen.mjs <path to architecture-zoo-series/ticket-office>
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const office = path.resolve(process.argv[2]), files = ['ticket', 'report', 'event'];
const HOUR = 3600e3, T0 = Date.parse('2027-01-01T12:00:00Z');

async function world(createApp, hours) {
  let paid = 0, n = 0;
  const app = createApp({
    clock: { now: () => new Date(T0) },
    payments: { charge: async () => ({ chargeId: 'c' + ++n }), refund: async (r) => { paid += r.amount; return { refundId: 'r' }; } },
  });
  const go = async (method, p, body, query = {}) => {
    const r = await app.handle({ method, path: p, body, query });
    if (r.status >= 400) throw new Error(`${method} ${p}: ${JSON.stringify(r)}`);
    return r.body;
  };
  const ev = (await go('POST', '/events', { name: 'Opera', startsAt: new Date(T0 + hours * HOUR).toISOString(), seats: [{ id: 'A1', price: 5000 }] })).id;
  const hold = await go('POST', '/holds', { eventId: ev, seatId: 'A1', buyer: 'ana' });
  const ticket = (await go('POST', '/tickets', { holdId: hold.id, cardToken: 'ok' })).id;
  return { go, ev, ticket, paid: () => paid, report: () => go('GET', '/reports/sales', null, { eventId: ev }) };
}

const out = {};
for (let mask = 0; mask < 8; mask++) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'office-'));
  fs.cpSync(path.join(office, 'csr'), dir, { recursive: true });
  const edited = files.filter((_, i) => mask & (1 << i));
  for (const f of edited) fs.copyFileSync(path.join(office, 'csr-change-1/services', f + '.mjs'), path.join(dir, 'services', f + '.mjs'));
  const { createApp } = await import(pathToFileURL(path.join(dir, 'app.mjs')));
  const b = await world(createApp, 72); await b.go('POST', `/tickets/${b.ticket}/cancel`);
  const o = await world(createApp, 72); await o.go('POST', `/events/${o.ev}/cancel`);
  const show = async (w) => { const r = await w.report(); return { sent: w.paid(), refunded: String(r.refunded), net: String(r.net) }; };
  out[edited.join('+') || 'none'] = { buyer: await show(b), organizer: await show(o) };
  fs.rmSync(dir, { recursive: true });
}
console.log(JSON.stringify(out, null, 1));
