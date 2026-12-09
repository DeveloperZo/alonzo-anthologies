// Main conversation proof on live Studio: type into Main, see the pick + reason, the inline result and the Open thread link.
// Usage: node qa/core-chat-main.js <outdir> <width> <height> "<message>" ["<message>" ...]
const fs = require('fs'), path = require('path'), os = require('os');
process.env.PLAYWRIGHT_BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(__dirname, '..', '.browsers');
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
const [out, w, h, ...msgs] = process.argv.slice(2), key = fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', 'studio-key-4321'), 'utf8').trim();
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: +w || 1280, height: +h || 800 } });
  await c.addCookies([{ name: 'studio_k', value: key, url: 'http://127.0.0.1:4321' }]);
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://127.0.0.1:4321/#runs'); await p.waitForTimeout(2500);
  for (const m of msgs) {
    await p.locator('textarea').first().fill(m); await p.locator('textarea').first().press('Enter');
    const t0 = Date.now();
    while (Date.now() - t0 < 200000) { // approve anything that asks, wait until the newest entry has stopped working
      const ap = p.getByRole('button', { name: /^Approve once$/ }); if (await ap.count()) await ap.first().click().catch(() => {});
      const busy = await p.evaluate(() => !!document.querySelector('#flow .thinking, #flow .approval'));
      if (!busy && Date.now() - t0 > 4000) break; await p.waitForTimeout(1500);
    }
  }
  if (process.env.OPEN) { await p.locator('[data-openthread]').nth(+process.env.OPEN === 1 ? -1 : +process.env.OPEN).click().catch(() => {}); }
  await p.waitForTimeout(1500); await p.screenshot({ path: out }); console.log('errors', JSON.stringify(errs)); await b.close();
})().catch((e) => { console.error('FAILED', e.message); process.exit(1); });
