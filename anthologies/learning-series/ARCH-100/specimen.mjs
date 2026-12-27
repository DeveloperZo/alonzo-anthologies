// The small program behind lesson 1, and the numbers it gives.
// Each of the three parts has an old and a new version. This runs all eight combinations.
// Usage: node specimen.mjs
const orders = {
  old: { cancel(o, pay) { pay(o.total); o.status = 'cancelled'; } },
  new: { cancel(o, pay) { o.refunded = o.total / 2; pay(o.refunded); o.status = 'cancelled'; } },
};
const support = {
  old: { cancel(o, pay) { pay(o.total); o.status = 'cancelled'; } },
  new: { cancel(o, pay) { o.refunded = o.total; pay(o.refunded); o.status = 'cancelled'; } },
};
const report = {
  old: (records) => records.filter((o) => o.status === 'cancelled').reduce((sum, o) => sum + o.total, 0),
  new: (records) => records.filter((o) => o.status === 'cancelled').reduce((sum, o) => sum + o.refunded, 0),
};

const run = (part, reportVersion) => {
  const record = { total: 100, status: 'paid' }; let sent = 0;
  part.cancel(record, (amount) => { sent += amount; });
  return `sent back ${sent}, report says ${report[reportVersion]([record])}`;
};
for (let m = 0; m < 8; m++) {
  const v = (bit) => (m & bit ? 'new' : 'old'), edited = ['Orders', 'Report', 'Support'].filter((_, i) => m & (1 << i));
  console.log(`${(edited.join(', ') || 'nothing')} edited\n  customer cancels: ${run(orders[v(1)], v(2))}\n  staff cancel:     ${run(support[v(4)], v(2))}`);
}
