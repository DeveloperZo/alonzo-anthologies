// After every save: load / signed in on live 4321, confirm the Viewport scene renders, 0 console errors, numbers present.
// Usage: node qa/render-check.js <out.png> [path]   Exit 1 on any failure.
const fs = require('fs'), os = require('os'), path = require('path');
process.env.PLAYWRIGHT_BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/qa', '..', '.browsers');
const { chromium } = require(path.join('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/qa', '..', 'node_modules', 'playwright'));
const rd = (f) => fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', f), 'utf8').trim(), [out = 'render.png', at = '/'] = process.argv.slice(2);
(async () => {
  const errs = [], b = await chromium.launch(), c0 = await b.newContext(); await (await c0.newPage()).goto(rd('studio-login-4321.url')); const state = await c0.storageState(); await c0.close();
  const p = await (await b.newContext({ storageState: state, viewport: { width: 1600, height: 1000 } })).newPage();
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text() + ' @ ' + (m.location().url || '')));
  p.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  p.on('response', (r) => r.status() >= 400 && errs.push(r.status() + ' ' + r.url()));
  await p.goto('http://127.0.0.1:4321' + at); await p.waitForTimeout(7000);
  const f = p.frames().find((x) => /layers\.html/.test(x.url()));
  const info = f ? await f.evaluate(() => ({ canvas: document.querySelectorAll('canvas').length, text: document.body.innerText.length, digits: (document.body.innerText.match(/\d[\d,.]*/g) || []).length, fault: (() => { const f = document.getElementById('fault'); return f && !f.hidden ? f.textContent : ''; })(), h: document.body.scrollHeight, sample: document.body.innerText.slice(0, 300) })) : null;
  await p.screenshot({ path: out });
  const res = { frame: !!f, info, errs, ok: !!(info && info.canvas > 0 && info.digits > 5 && !errs.length && !/not reaching this page/.test(info.fault)) };
  await b.close(); console.log(JSON.stringify(res, null, 1)); process.exit(res.ok ? 0 : 1);
})().catch((e) => { console.error('FAILED', e.stack); process.exit(1); });
