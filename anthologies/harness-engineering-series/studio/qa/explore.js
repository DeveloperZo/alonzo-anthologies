// Exploratory pass: for each viewport/theme, load site, click every visible control, record effects. Usage: node qa/explore.js
const path = require('path'), fs = require('fs');
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(__dirname, '..', '.browsers');
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
const BASE = 'http://127.0.0.1:4321';
const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const out = path.join(__dirname, 'runs', ts); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(); const log = [];
  for (const [w, h, vp] of [[1440, 900, 'desktop'], [390, 844, 'mobile']]) for (const scheme of ['dark', 'light']) {
    const tag = `${vp}-${scheme}`;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, recordHar: { path: path.join(out, `${tag}.har`) } });
    const pg = await ctx.newPage(); const errs = [], reqs = [];
    pg.on('pageerror', e => errs.push('PAGEERROR ' + e.message)); pg.on('console', m => m.type() === 'error' && errs.push('console ' + m.text()));
    pg.on('request', r => r.url().includes('/api/') && reqs.push(r.method() + ' ' + r.url().replace(BASE, '')));
    await pg.goto(BASE + '/'); await pg.waitForTimeout(1500);
    await pg.screenshot({ path: path.join(out, `${tag}-load.png`) });
    const ctrls = pg.locator('button:visible, a:visible, select:visible, textarea:visible, summary:visible');
    const n = await ctrls.count(); pg.setDefaultTimeout(3000);
    for (let i = 0; i < n; i++) {
      const c = ctrls.nth(i); if (i >= await ctrls.count()) break; let label0; try { label0 = 1; } catch {} const label = (await c.evaluate(e => (e.getAttribute('aria-label') || e.textContent || e.id || e.tagName).trim().slice(0, 30))) + ' #' + (await c.evaluate(e => e.id));
      const before = await pg.evaluate(() => document.body.innerHTML.length + '|' + document.querySelector('#app')?.dataset.view + '|' + location.hash);
      reqs.length = 0; const e0 = errs.length;
      try { await c.click({ timeout: 2000 }); await pg.waitForTimeout(400); } catch (e) { log.push({ tag, label, result: 'CLICK-FAIL ' + e.message.split('\n')[0] }); continue; }
      const after = await pg.evaluate(() => document.body.innerHTML.length + '|' + document.querySelector('#app')?.dataset.view + '|' + location.hash);
      log.push({ tag, label, domChanged: before !== after, requests: [...reqs], newErrors: errs.slice(e0) });
      await pg.keyboard.press('Escape');
    }
    await pg.screenshot({ path: path.join(out, `${tag}-after-clicks.png`) });
    log.push({ tag, allErrors: errs });
    await ctx.close();
  }
  await b.close(); fs.writeFileSync(path.join(out, 'explore.json'), JSON.stringify(log, null, 1));
  for (const l of log) console.log(JSON.stringify(l));
  console.log('OUT', out);
})();

