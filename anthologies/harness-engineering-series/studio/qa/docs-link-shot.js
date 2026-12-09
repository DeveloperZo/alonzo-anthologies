// Live check of the System docs link-up on :4321. Signs in with the key file (never printed).
// Usage: node qa/docs-link-shot.js <outDir>
const fs = require('fs'), path = require('path'), os = require('os');
process.env.PLAYWRIGHT_BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(__dirname, '..', '.browsers');
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
const out = process.argv[2] || '.';
(async () => {
  const key = fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', 'studio-key-4321'), 'utf8').trim();
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1400, height: 900 } });
  await ctx.addCookies([{ name: 'studio_k', value: key, url: 'http://127.0.0.1:4321' }]);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto('http://127.0.0.1:4321/#system'); await p.waitForTimeout(4000);
  const f = p.frameLocator('iframe.vpf');
  await f.locator('#docs').waitFor({ timeout: 8000 });
  await p.screenshot({ path: path.join(out, 'sys-header.png') });
  await f.locator('#stage g[aria-label^="Relay"]').first().click();
  await p.waitForTimeout(800);
  const link = f.locator('#panel a', { hasText: 'Read the doc' });
  console.log('read-the-doc link count', await link.count());
  await p.screenshot({ path: path.join(out, 'sys-node-panel.png') });
  await link.first().click(); await p.waitForTimeout(2500);
  const fr = p.frames().find((x) => x.url().includes('/docs/docs.html'));
  console.log('docs frame url', fr && fr.url());
  const imgs = await fr.evaluate(() => [...document.images].map((i) => i.complete && i.naturalWidth > 0));
  console.log('images loaded', JSON.stringify(imgs), 'h1', await fr.locator('h1').first().innerText());
  await p.screenshot({ path: path.join(out, 'docs-260.png') });
  await fr.locator('a', { hasText: 'System docs home' }).click(); await p.waitForTimeout(1500);
  await p.screenshot({ path: path.join(out, 'docs-100.png'), fullPage: false });
  console.log('page errors', JSON.stringify(errs));
  await b.close();
})();
