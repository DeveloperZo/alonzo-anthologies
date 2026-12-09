// Headless capture of the live Studio root + each POC in two scenarios. Read-only GETs against 4321.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = process.argv[2] || 'F:\\Programming\\alonzo-anthologies\\anthologies\\harness-engineering-series\\notes\\research\\R7-viewport-hud\\evidence\\poc';
const KEY = fs.readFileSync(path.join(process.env.USERPROFILE, '.studio', 'secrets', 'studio-key-4321'), 'utf8').trim();
const BASE = 'http://127.0.0.1:4321';
const shots = [
  ['root-selector', '/', null],
  ['A-busy', '/poc/A-factorio.html#s=busy&w=30', 'A'], ['A-premium', '/poc/A-factorio.html#s=premium&w=30', 'A'],
  ['B-busy', '/poc/B-hud.html#s=busy&w=30', 'B'], ['B-laptop', '/poc/B-hud.html#s=laptop&w=30', 'B'],
  ['C-busy', '/poc/C-flow.html#s=busy&w=30', 'C'], ['C-cinnamon', '/poc/C-flow.html#s=cinnamon&w=30', 'C'],
];
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({channel:'msedge'});
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1.25 });
  await ctx.addCookies([{ name: 'studio_k', value: KEY, domain: '127.0.0.1', path: '/', httpOnly: true }]);
  const report = [];
  // also prove /studio still serves the chat UI
  shots.push(['studio-chat', '/studio', null]);
  for (const [name, url, poc] of shots) {
    const page = await ctx.newPage();
    const errs = [];
    page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    page.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
    await page.goto(BASE + url, { waitUntil: 'load', timeout: 20000 });
    await page.waitForTimeout(poc ? 1600 : 1200);
    // frame-diff check: two captures of the animated canvas must differ
    let moved = null;
    if (poc) {
      const target = page.frameLocator ? page : page;
      const grab = async () => await page.evaluate(() => {
        const c = document.querySelector('canvas'); if (!c) return null;
        return c.toDataURL('image/png').length + ':' + c.toDataURL().slice(5000, 5120);
      });
      const a = await grab(); await page.waitForTimeout(900); const b = await grab();
      moved = a && b && a !== b;
    }
    await page.screenshot({ path: path.join(OUT, name + '.png') });
    report.push({ name, url, errors: errs, moved });
    await page.close();
  }
  // root selector drives the iframe: click B, confirm iframe src changes and hash updates
  const page = await ctx.newPage();
  await page.goto(BASE + '/', { waitUntil: 'load' });
  await page.click('[data-poc="B"]'); await page.waitForTimeout(600);
  const hash = await page.evaluate(() => location.hash);
  const src = await page.evaluate(() => document.getElementById('f').getAttribute('src'));
  await page.screenshot({ path: path.join(OUT, 'root-after-pick-B.png') });
  report.push({ name: 'root-pick-B', hash, iframeSrc: src });
  await page.close();
  await browser.close();
  fs.writeFileSync(path.join(OUT, 'shoot-report.json'), JSON.stringify(report, null, 1));
  console.log(JSON.stringify(report, null, 1));
})();
