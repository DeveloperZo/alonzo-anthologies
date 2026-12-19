// One 50.00 seat, bought 30 days ahead and cancelled 2 days before the event.
// Usage: node figures.mjs <app folder> [organizer]   Prints what the buyer got back and what the report says.
import { pathToFileURL } from 'node:url'; import path from 'node:path';
const { createApp } = await import(pathToFileURL(path.resolve(process.argv[2], 'app.mjs')));
const day = 864e5, T0 = Date.parse('2027-01-01T12:00:00Z'); let t = T0; const back = [];
const app = createApp({ clock: { now: () => new Date(t) }, payments: { async charge() { return { chargeId: 'c1' }; }, async refund(r) { back.push(r.amount); return { refundId: 'r1' }; } } });
const go = async (method, path, body = null, query = {}) => { const r = await app.handle({ method, path, body, query }); if (r.status >= 400) throw new Error(path + ' ' + r.status); return r.body; };
const ev = await go('POST', '/events', { name: 'Opera', startsAt: new Date(T0 + 30 * day).toISOString(), seats: [{ id: 'A1', price: 5000 }] });
const hold = await go('POST', '/holds', { eventId: ev.id, seatId: 'A1', buyer: 'ana' });
const tk = await go('POST', '/tickets', { holdId: hold.id, cardToken: 'ok' });
t = T0 + 28 * day;
const quote = process.argv[3] ? null : await go('GET', `/tickets/${tk.id}/refund-quote`).catch((e) => e.message);
await go('POST', process.argv[3] ? `/events/${ev.id}/cancel` : `/tickets/${tk.id}/cancel`);
console.log(JSON.stringify({ paid: tk.total, quote, givenBack: back.reduce((a, b) => a + b, 0), report: await go('GET', '/reports/sales', null, { eventId: ev.id }) }));
