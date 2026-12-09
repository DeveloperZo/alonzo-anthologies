// Factory tab check on LIVE 4321, signed in like a user: node qa/factory-check.js <out-prefix> [viewportWidth]
const { chromium } = require('playwright'); const { studioAuth } = require('./auth');
(async () => {
  const base = 'http://127.0.0.1:4321', A = studioAuth(base), pre = process.argv[2] || 'factory', w = Number(process.argv[3]) || 1440;
  const b = await chromium.launch({ channel: 'msedge' }).catch(() => chromium.launch());
  const p = await (await b.newContext({ viewport: { width: w, height: 900 } })).newPage(); const errs = [], bad = [];
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push(String(e))); p.on('requestfailed', (r) => bad.push(r.url()));
  p.on('response', (r) => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
  await A.login(p, '/#factory'); await p.waitForTimeout(3500);
  await p.screenshot({ path: pre + '-page.png' });
  const rail = await p.$eval('#rail', (e) => e.innerText.replace(/\s+/g, ' '));
  const badge = await p.$eval('#n-factory', (e) => e.textContent + ' | ' + e.title);
  const f = p.frameLocator('iframe.vpf'); const state = await f.locator('#state').innerText(); const rows = await f.locator('#ev tbody tr').count(); const jobs = await f.locator('.job').count();
  let out = 'no job opened';
  const first = f.locator('.job:not([disabled])').first(); if (await first.count()) { await first.click(); await p.waitForTimeout(800); out = (await f.locator('#ohead').innerText()).slice(0, 160); await p.screenshot({ path: pre + '-output.png' }); }
  console.log(JSON.stringify({ rail, badge, state, evidence_rows: rows, jobs, out, errors: errs, failed: bad }, null, 1));
  await b.close();
})();
