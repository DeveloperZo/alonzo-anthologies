const fs = require('fs'), os = require('os'), path = require('path');
const S = 'F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(S, '.browsers');
const { chromium } = require(S + '/node_modules/playwright');
const rd = (f) => fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', f), 'utf8').trim();
(async () => {
  const b = await chromium.launch(), c0 = await b.newContext(); await (await c0.newPage()).goto(rd('studio-login-4321.url')); const st = await c0.storageState(); await c0.close();
  const p = await (await b.newContext({ storageState: st, viewport: { width: 1600, height: 1000 } })).newPage();
  const o = { at: new Date().toISOString() }; let api = null;
  p.on('response', async (r) => { if (/\/api\/viewport\/live$/.test(r.url()) && !api) { try { const j = await r.json(); api = Object.fromEntries((j.devices || []).map((d) => [d.id, { online: d.online, in_tailnet: d.in_tailnet, reason: d.reason, apps: Object.keys(d.apps || {}).length }])); } catch {} } });
  await p.goto('http://127.0.0.1:4321/'); await p.waitForTimeout(8000); const f = p.frame({ url: /layers\.html/ });
  o.api = api;
  o.dom = await f.evaluate(() => Object.fromEntries(DEVS.map((d) => { const e = el('dev-' + d.id); return [d.id, { off: e.classList.contains('off'), small: e.querySelector('small').textContent, visibleChips: [...e.querySelectorAll('.chip:not(.na)')].filter((c) => c.offsetParent).length, h: Math.round(e.getBoundingClientRect().height) }]; })));
  o.ydelta = await f.evaluate(() => el('ydelta').textContent); o.mode = await f.evaluate(() => S.mode);
  await p.screenshot({ path: path.join(process.argv[2], 'P6-live-devices.png') });
  console.log(JSON.stringify(o, null, 1)); await b.close();
})();
