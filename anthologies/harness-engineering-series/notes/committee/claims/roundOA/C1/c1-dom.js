const fs = require('fs'), os = require('os'), path = require('path');
const S = 'F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(S, '.browsers');
const { chromium } = require(S + '/node_modules/playwright');
const rd = (f) => fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', f), 'utf8').trim();
const D = process.argv[2];
(async () => {
  const b = await chromium.launch(), c0 = await b.newContext(); await (await c0.newPage()).goto(rd('studio-login-4321.url')); const st = await c0.storageState(); await c0.close();
  const p = await (await b.newContext({ storageState: st, viewport: { width: 1600, height: 1000 } })).newPage();
  await p.goto('http://127.0.0.1:4321/'); await p.waitForTimeout(5000);
  const f = p.frames().find((x) => /layers\.html/.test(x.url()));
  const o = await f.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return s.display !== 'none' && r.height > 0; };
    const devs = [...document.querySelectorAll('.dev')].map((e) => ({ id: e.id, cls: e.className, h: Math.round(e.getBoundingClientRect().height), small: e.querySelector('small') && e.querySelector('small').textContent, title: e.title, laneVisible: e.querySelector('.lane') ? vis(e.querySelector('.lane')) : null,
      chips: [...e.querySelectorAll('.chip')].map((c) => ({ id: c.id, cls: c.className, vis: vis(c), text: c.innerText.replace(/\n/g, ' / '), title: (c.dataset.note || c.title || '').slice(0, 140) })) }));
    const prov = [...document.querySelectorAll('.prov')].map((e) => ({ id: e.id, cls: e.className, text: e.innerText.replace(/\n/g, ' / '), title: (e.dataset.note || e.title || '').slice(0, 200) }));
    return { devs, prov, ydelta: document.getElementById('ydelta').textContent, results: [...document.querySelectorAll('.card.res')].map((e) => e.id + ': ' + e.innerText.replace(/\n/g, ' / ')) };
  });
  console.log(JSON.stringify(o, null, 1)); await p.screenshot({ path: path.join(D, 'live-view.png') }); await b.close();
})();
