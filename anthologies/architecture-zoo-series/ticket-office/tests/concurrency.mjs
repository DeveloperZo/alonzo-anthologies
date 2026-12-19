// A separately runnable invariant check. It is expected to fail on the first specimen.
// Usage: node tests/concurrency.mjs csr-change-1/app.mjs
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const { createApp } = await import(pathToFileURL(path.resolve(process.argv[2])));
let releaseFirst, firstChargeEntered;
const firstCharge = new Promise(resolve => { firstChargeEntered = resolve; });
const firstPaymentCanFinish = new Promise(resolve => { releaseFirst = resolve; });
const charges = [];
const app = createApp({
  clock: { now: () => new Date('2027-01-01T12:00:00Z') },
  payments: {
    async charge(request) {
      const number = charges.push(request);
      if (number === 1) {
        firstChargeEntered();
        await firstPaymentCanFinish;
      }
      return { chargeId: 'c' + number };
    },
    async refund() { return { refundId: 'r1' }; }
  }
});
const go = (method, path, body, query = {}) => app.handle({ method, path, body, query });
const event = await go('POST', '/events', {
  name: 'Opera', startsAt: '2027-02-01T12:00:00Z',
  seats: [{ id: 'A1', price: 5000 }]
});
assert.equal(event.status, 201);
const hold = await go('POST', '/holds', { eventId: event.body.id, seatId: 'A1', buyer: 'ana' });
assert.equal(hold.status, 201);
const body = { holdId: hold.body.id, cardToken: 'ok' };
const first = go('POST', '/tickets', body);
await firstCharge;
const second = go('POST', '/tickets', body);
// Allow the second request to run while the first payment remains in flight.
await new Promise(resolve => setImmediate(resolve));
releaseFirst();
const results = await Promise.all([first, second]);
const report = await go('GET', '/reports/sales', null, { eventId: event.body.id });
assert.equal(report.status, 200);
const successes = results.filter(result => result.status === 201).length;
console.log(JSON.stringify({ statuses: results.map(result => result.status),
  chargeCount: charges.length, sold: report.body.sold, gross: report.body.gross }));
assert.equal(successes, 1, 'Only one request may purchase the hold');
assert.equal(charges.length, 1, 'Only one payment may be initiated');
assert.equal(report.body.sold, 1, 'Only one sale may be counted');
assert.equal(report.body.gross, 5500);
