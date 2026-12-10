// Kiro orbs + replay on live 4321, signed in. Counts kiro packets seen over 40 s and compares with kiro events from the API.
const fs = require('fs'), os = require('os'), path = require('path');
process.env.PLAYWRIGHT_BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/qa', '..', '.browsers');
const { chromium } = require(path.join('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/qa', '..', 'node_modules', 'playwright'));
const rd = (f) => fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', f), 'utf8').trim();
(async () => {
  const errs = [], b = await chromium.launch(), c0 = await b.newContext(); await (await c0.newPage()).goto(rd('studio-login-4321.url')); const state = await c0.storageState(); await c0.close();
  const p = await (await b.newContext({ storageState: state, viewport: { width: 1600, height: 1000 } })).newPage();
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  p.on('response', (r) => r.status() >= 400 && errs.push(r.status() + ' ' + r.url()));
  await p.goto('http://127.0.0.1:4321/'); await p.waitForTimeout(3000);
  const f = p.frames().find((x) => /layers\.html/.test(x.url()));
  await f.evaluate(() => { window.__k = 0; const o = takeEvents; window.takeEvents = takeEvents = function (e) { window.__k += e.filter((x) => x.app === 'kiro').length; return o(e); }; });
  let seen = 0; for (let i = 0; i < 40; i++) { await p.waitForTimeout(1000); seen = Math.max(seen, await f.evaluate(() => S.packets.filter((x) => /kiro/.test(x.from + x.to + (x.app || ''))).length)); }
  const kev = await f.evaluate(() => window.__k);
  console.log(JSON.stringify({ kiroEventsDelivered: kev, maxKiroPacketsOnScreen: seen, errs }, null, 1));
  await b.close();
})();
