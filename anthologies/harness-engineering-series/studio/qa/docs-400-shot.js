// Live: System tab -> habanero node -> Read the doc (300 page) -> its 400 page. Screenshots inside the Studio shell.
// Usage: node qa/docs-400-shot.js <outDir>
const fs = require('fs'), path = require('path'), os = require('os');
process.env.PLAYWRIGHT_BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(__dirname, '..', '.browsers');
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
const out = process.argv[2] || '.';
(async () => {
  const key = fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', 'studio-key-4321'), 'utf8').trim();
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1400, height: 1100 } });
  await ctx.addCookies([{ name: 'studio_k', value: key, url: 'http://127.0.0.1:4321' }]);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto('http://127.0.0.1:4321/#system'); await p.waitForTimeout(4000);
  const f = p.frameLocator('iframe.vpf');
  await f.locator('#stage g[aria-label^="habanero"]').first().click(); await p.waitForTimeout(600);
  await f.locator('#panel a', { hasText: 'Read the doc' }).first().click(); await p.waitForTimeout(2500);
  let fr = p.frames().find((x) => x.url().includes('/docs/docs.html'));
  console.log('300 page', fr.url(), '| h1:', await fr.locator('h1').first().innerText(), '| images ok:', JSON.stringify(await fr.evaluate(() => [...document.images].map((i) => i.complete && i.naturalWidth > 0))));
  await p.screenshot({ path: path.join(out, 'doc-300-habanero.png') });
  await fr.locator('a', { hasText: '2111 llama.cpp config and slots' }).first().click(); await p.waitForTimeout(2000);
  fr = p.frames().find((x) => x.url().includes('/docs/docs.html'));
  console.log('400 page', fr.url(), '| h1:', await fr.locator('h1').first().innerText(), '| images ok:', JSON.stringify(await fr.evaluate(() => [...document.images].map((i) => i.complete && i.naturalWidth > 0))));
  await p.screenshot({ path: path.join(out, 'doc-400-llamacpp.png') });
  console.log('page errors', JSON.stringify(errs)); await b.close();
})();
