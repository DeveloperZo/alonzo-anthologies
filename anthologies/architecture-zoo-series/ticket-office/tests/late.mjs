// Ten minutes after the start: can a seat still be bought, and can the concert still be called off?
import { pathToFileURL } from 'node:url'; import path from 'node:path';
const { createApp } = await import(pathToFileURL(path.resolve(process.argv[2], 'app.mjs'))); const T0 = Date.parse('2027-01-01T12:00:00Z'); let t = T0; const back = [];
const app = createApp({ clock: { now: () => new Date(t) }, payments: { async charge() { return { chargeId: 'c' }; }, async refund(r) { back.push(r.amount); return { refundId: 'r' }; } } });
const go = (method, p, body = null, query = {}) => app.handle({ method, path: p, body, query });
const ev = (await go('POST', '/events', { name: 'Opera', startsAt: new Date(T0 + 36e5).toISOString(), seats: [{ id: 'A1', price: 5000 }, { id: 'A2', price: 5000 }] })).body.id;
const h = (await go('POST', '/holds', { eventId: ev, seatId: 'A1', buyer: 'ana' })).body.id; await go('POST', '/tickets', { holdId: h, cardToken: 'ok' });
t = T0 + 36e5 + 6e5;
const listed = (await go('GET', '/events')).body.length, hold = await go('POST', '/holds', { eventId: ev, seatId: 'A2', buyer: 'ben' });
const buy = hold.status === 201 ? (await go('POST', '/tickets', { holdId: hold.body.id, cardToken: 'ok' })).status : 'no hold', off = await go('POST', `/events/${ev}/cancel`);
console.log(JSON.stringify({ listed, hold: hold.status, buy, callOff: off.status, refunded: back.reduce((a, b) => a + b, 0) }));
