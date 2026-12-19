// Does a ticket survive switching the program off? node restart.mjs <program>
// With TICKET_APP=<program> it stands in for app.mjs and gives every test its own empty folder.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const { createApp: make } = await import(pathToFileURL(path.resolve(process.env.TICKET_APP || process.argv[2], 'app.mjs')));
const empty = () => { process.env.TICKET_DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'ticket-office-')); };
export const createApp = (o) => { empty(); return make(o); };
if (!process.env.TICKET_APP) {
  empty(); const T0 = Date.parse('2027-01-01T12:00:00Z'), back = [];
  const start = () => make({ clock: { now: () => new Date(T0) }, payments: { async charge() { return { chargeId: 'c' }; }, async refund(r) { back.push(r.amount); return { refundId: 'r' }; } } });
  const go = (app, method, p, body = null) => app.handle({ method, path: p, body, query: {} });
  const first = start(), ev = (await go(first, 'POST', '/events', { name: 'Opera', startsAt: new Date(T0 + 48 * 36e5).toISOString(), seats: [{ id: 'A1', price: 5000 }] })).body.id;
  const hold = (await go(first, 'POST', '/holds', { eventId: ev, seatId: 'A1', buyer: 'ana' })).body.id, t = (await go(first, 'POST', '/tickets', { holdId: hold, cardToken: 'ok' })).body.id;
  const second = start(), found = await go(second, 'GET', `/tickets/${t}`), cancel = await go(second, 'POST', `/tickets/${t}/cancel`);
  console.log(JSON.stringify({ found: found.status, cancel: cancel.status, refunded: back[0] ?? null }));
}
