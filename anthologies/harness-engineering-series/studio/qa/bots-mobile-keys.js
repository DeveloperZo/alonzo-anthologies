// Bots tab on live 4321: phone width (390 px) screenshots, sideways-scroll check, and keyboard use (/, n, Tab, Enter, Escape).
// Usage: node qa/bots-mobile-keys.js <tag>
const fs = require('fs'), os = require('os'), path = require('path');
process.env.PLAYWRIGHT_BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(__dirname, '..', '.browsers');
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
const rd = (f) => fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', f), 'utf8').trim();
const tag = process.argv[2] || 'm', dir = path.join(__dirname, '..', 'evidence', 'overnight', 'bots'); fs.mkdirSync(dir, { recursive: true });
(async () => {
  const res = { console: [], steps: [] }, b = await chromium.launch(), c0 = await b.newContext(); await (await c0.newPage()).goto(rd('studio-login-4321.url')); const state = await c0.storageState(); await c0.close();
  const p = await (await b.newContext({ storageState: state, viewport: { width: 390, height: 800 } })).newPage();
  global.__p = p; p.on('console', (m) => m.type() === 'error' && res.console.push(m.text())); p.on('pageerror', (e) => res.console.push('pageerror: ' + e.message + ' | ' + String(e.stack).split('\n').slice(1,4).join(' < ')));
  const shot = (n) => p.screenshot({ path: path.join(dir, `${tag}-${n}.png`) });
  const sideways = async (n) => { const r = await p.evaluate(() => { const pg = document.querySelector('#page'); const scroll = pg.scrollWidth > pg.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth + 1; const out = [...document.querySelectorAll('#page *')].filter((e) => { if (e.closest('.bv-filters, .bv-tabs, .bv-ltable, svg, .bv-chart, pre, code')) return false; const b = e.getBoundingClientRect(); return b.width > 0 && b.right > innerWidth + 1 && getComputedStyle(e).position !== 'fixed'; }).slice(0, 3).map((e) => e.className || e.tagName); return { scroll, out }; }); res.steps.push(`${n}: sideways scroll = ${r.scroll}${r.out.length ? ' (sticking out: ' + r.out.join(', ') + ')' : ''}`); };
  await p.goto('http://127.0.0.1:4321/#bots'); await p.waitForSelector('.bv-card'); await p.waitForTimeout(400); await shot('1-gallery'); await sideways('gallery');
  await p.locator('.bv-card h3').first().click(); await p.waitForSelector('.bv-tabs'); await shot('2-detail'); await sideways('detail');
  for (const tab of ['usage', 'threads', 'runs', 'outputs', 'rules']) { await p.click('[data-t=' + tab + ']'); await p.waitForTimeout(250); await sideways('tab ' + tab); if (tab === 'runs') await shot('3b-runs'); }
  await p.click('[data-t=edit]'); await p.waitForSelector('.bv-chat'); await shot('3-edit'); await sideways('edit');
  await p.click('.bv-link'); await p.waitForSelector('.bv-card'); await p.setViewportSize({ width: 320, height: 700 }); await p.waitForTimeout(300); await p.waitForTimeout(300); await sideways('gallery at 320 px'); await p.click('[data-talk]'); await p.waitForSelector('.bv-drawer.on'); await p.waitForTimeout(300); res.steps.push('drawer at 320 px fits: ' + await p.evaluate(() => { const d = document.querySelector('.bv-drawer').getBoundingClientRect(); return d.left >= -1 && d.right <= innerWidth + 1; })); await p.keyboard.press('Escape');
  await p.setViewportSize({ width: 1500, height: 950 }); await p.waitForSelector('.bv-card');
  await p.keyboard.press('/'); res.steps.push('"/" focuses search: ' + await p.evaluate(() => document.activeElement && document.activeElement.id === 'bv-q'));
  await p.keyboard.press('Escape'); await p.evaluate(() => document.activeElement.blur());
  await p.keyboard.press('c'); await p.waitForSelector('#d-text'); res.steps.push('"c" opens create with the describe box focused: ' + await p.evaluate(() => document.activeElement.id === 'd-text'));
  await p.click('.bv-link'); await p.waitForSelector('.bv-card');
  await p.locator('.bv-card').first().focus(); await p.keyboard.press('Enter'); await p.waitForSelector('.bv-tabs'); res.steps.push('Enter on a focused card opens its page: true');
  await p.click('.bv-link'); await p.waitForSelector('.bv-card'); await p.click('[data-talk]'); await p.waitForSelector('.bv-drawer.on'); res.steps.push('drawer textarea focused on open: ' + await p.evaluate(() => document.activeElement.tagName === 'TEXTAREA'));
  await p.keyboard.press('Escape'); await p.waitForTimeout(200); res.steps.push('Escape closes drawer: ' + (await p.locator('.bv-drawer').count() === 0));
  await b.close(); fs.writeFileSync(path.join(dir, `${tag}-result.json`), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res, null, 1));
})().catch(async (e) => { try { await global.__p.screenshot({ path: path.join(dir, tag + '-FAIL.png') }); } catch {}  console.error('FAILED', e.message); process.exit(1); });
