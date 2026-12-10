const fs = require('fs'), path = require('path');
const S = 'F:\\Programming\\alonzo-anthologies\\anthologies\\harness-engineering-series\\studio';
const L = path.join(process.env.KIROCREW_SCRATCH, 'c1lab');
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(S, '.browsers');
const { chromium } = require(path.join(S, 'node_modules', 'playwright'));
const login = fs.readFileSync(path.join(L, 'secrets', 'studio-login-4399.url'), 'utf8').trim();
(async () => {
  const res = { console: [], steps: [] }, b = await chromium.launch(), c0 = await b.newContext(); await (await c0.newPage()).goto(login); const state = await c0.storageState(); await c0.close();
  const p = await (await b.newContext({ storageState: state, viewport: { width: 390, height: 800 } })).newPage();
  p.on('console', (m) => m.type() === 'error' && res.console.push(m.text())); p.on('pageerror', (e) => res.console.push('pageerror: ' + e.message));
  const sw = async (n) => res.steps.push(n + ' sideways: ' + JSON.stringify(await p.evaluate(() => ({ page: (() => { const pg = document.querySelector('#page'); return pg ? [pg.scrollWidth, pg.clientWidth] : null; })(), doc: [document.documentElement.scrollWidth, innerWidth] }))));
  await p.goto('http://127.0.0.1:4399/#bots'); await p.waitForSelector('.bv-card'); await p.waitForTimeout(500); await sw('gallery');
  await p.screenshot({ path: path.join(L, 'ui-390-gallery.png') });
  await p.locator('.bv-card h3').first().click(); await p.waitForSelector('.bv-tabs'); await sw('detail');
  await p.click('[data-t=edit]'); await p.waitForSelector('.bv-chat'); await sw('edit'); await p.screenshot({ path: path.join(L, 'ui-390-edit.png') });
  await p.setViewportSize({ width: 1500, height: 950 });
  await p.click('.bv-link'); await p.waitForSelector('.bv-card');
  // control: pressing "c" while typing in the search must NOT open create
  await p.keyboard.press('/'); const f1 = await p.evaluate(() => document.activeElement && document.activeElement.id); res.steps.push('"/" focus id = ' + f1);
  await p.keyboard.type('c'); res.steps.push('typing c in search opens create? ' + (await p.locator('#d-text').count() > 0) + ' (control, expect false)');
  await p.keyboard.press('Escape'); await p.evaluate(() => document.activeElement.blur());
  await p.keyboard.press('c'); await p.waitForSelector('#d-text', { timeout: 3000 }).catch(() => {}); res.steps.push('"c" opens create: ' + (await p.locator('#d-text').count() > 0) + ' focused ' + await p.evaluate(() => document.activeElement.id));
  await p.click('.bv-link').catch(() => {}); await p.waitForSelector('.bv-card');
  await p.locator('.bv-card').first().focus(); await p.keyboard.press('Enter'); const opened = await p.waitForSelector('.bv-tabs', { timeout: 3000 }).then(() => true).catch(() => false); res.steps.push('Enter opens card page: ' + opened);
  await p.click('.bv-link'); await p.waitForSelector('.bv-card'); await p.click('[data-talk]'); await p.waitForSelector('.bv-drawer.on'); res.steps.push('drawer open: ' + (await p.locator('.bv-drawer.on').count()));
  await p.keyboard.press('Escape'); await p.waitForTimeout(300); res.steps.push('drawer count after Escape: ' + await p.locator('.bv-drawer').count() + ' on: ' + await p.locator('.bv-drawer.on').count());
  await b.close(); fs.writeFileSync(path.join(L, 'b4-result.json'), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res, null, 1));
})().catch((e) => { console.error('FAILED', e.message); process.exit(1); });
