// Auto-reload check on the live Studio: open the Viewport, change a server file, and the open page must come back by itself
// with the #viewport route kept and a new build hash. The change is a comment line that is removed again at the end.
// Usage: node qa/vp-reload.js <login-url-file> <out.json>
const fs = require('fs'), path = require('path');
process.env.PLAYWRIGHT_BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(__dirname, '..', '.browsers');
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
const [loginFile, outFile] = process.argv.slice(2), SRC = path.join(__dirname, '..', 'viewport.js');
(async () => {
  const login = fs.readFileSync(loginFile, 'utf8').trim(), base = new URL(login).origin, b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const res = { at: new Date().toISOString() };
  await p.goto(login); await p.goto(base + '/#viewport'); await p.waitForTimeout(4000);
  const build = () => p.evaluate(() => (document.querySelector('#vp-build') || {}).innerText || '');
  res.before = await build(); await p.evaluate(() => { window.__marker = 'same-page'; });
  const orig = fs.readFileSync(SRC, 'utf8'); fs.writeFileSync(SRC, orig + '\n// reload-test ' + Date.now() + '\n');
  let reloaded = false, t0 = Date.now();
  for (let i = 0; i < 60 && !reloaded; i++) { await p.waitForTimeout(1000); try { reloaded = (await p.evaluate(() => window.__marker)) === undefined; } catch { /* page is mid-reload */ } }
  res.reloadedAfterSec = reloaded ? Math.round((Date.now() - t0) / 1000) : null; await p.waitForTimeout(4000);
  res.after = await build(); res.hash = await p.evaluate(() => location.hash); res.sceneFail = await p.evaluate(() => { const e = document.querySelector('#vp-fail'); return e && !e.hidden ? e.innerText : null; });
  fs.writeFileSync(SRC, orig);   // put the file back; the server restarts once more and the page reloads again
  await p.waitForTimeout(8000); res.afterRestore = await build(); res.hashAfterRestore = await p.evaluate(() => location.hash);
  fs.writeFileSync(outFile, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res)); await b.close();
})().catch((e) => { console.error('FAILED', e.message); process.exit(1); });
