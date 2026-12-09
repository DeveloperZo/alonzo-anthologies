// node shot.js <outdir> : screenshots the mockups (file://) with the real snapshot. Usage of studio's playwright.
const path = require('path'), fs = require('fs');
const S = 'F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(S, '.browsers');
const { chromium } = require(S + '/node_modules/playwright');
const out = process.argv[2] || 'shots'; fs.mkdirSync(out, { recursive: true });
const url = (q) => 'file:///' + path.resolve(__dirname, 'system.html').replace(/\\/g, '/') + '?snap=1&notour=1&' + q;
const jobs = [
  ['A-topology', 'dir=A', 1280, 800], ['A-before', 'dir=A&step=7', 1280, 800], ['A-cognee-joining', 'dir=A&step=7.6', 1280, 800],
  ['B-topology', 'dir=B', 1280, 800], ['B-before', 'dir=B&step=7', 1280, 800], ['C-topology', 'dir=C', 1280, 800], ['C-before', 'dir=C&step=7', 1280, 800],
  ['A-blast-habanero', 'dir=A&lens=blast&sel=habanero', 1280, 800], ['A-blast-lemonpepper', 'dir=A&lens=blast&sel=lemonpepper', 1280, 800],
  ['A-spof', 'dir=A&lens=spof', 1280, 800], ['A-capacity', 'dir=A&lens=capacity', 1280, 800], ['A-loops', 'dir=A&lens=loops', 1280, 800], ['A-stores', 'dir=A&lens=stores', 1280, 800],
  ['A-detail-cognee', 'dir=A&sel=cognee', 1280, 800],
  ['phone-A', 'dir=A', 390, 844], ['phone-A-before', 'dir=A&step=7', 390, 844], ['phone-B', 'dir=B', 390, 844],
];
(async () => {
  const b = await chromium.launch(), errs = [];
  for (const [n, q, w, h] of jobs) {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage();
    p.on('pageerror', (e) => errs.push(n + ': ' + e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(n + ': ' + m.text()));
    await p.goto(url(q)); await p.waitForTimeout(900);
    await p.screenshot({ path: path.join(out, n + '.png'), fullPage: w < 600 });
    await p.close();
  }
  await b.close(); console.log(errs.length ? errs.join('\n') : 'no console errors');
})();
