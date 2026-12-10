// B4 adversary: Bots tab at 390 px on the PRIVATE lab (4391) with a read-only copy of live threads. Never prints the key.
const fs = require('fs'), path = require('path');
const ST = 'F:\\Programming\\alonzo-anthologies\\anthologies\\harness-engineering-series\\studio';
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(ST, '.browsers');
const { chromium } = require(path.join(ST, 'node_modules', 'playwright'));
const RUN = 'C:\\Users\\awill\\.kiro\\crew\\scratch\\5987e6df\\c2\\run';
const KEY = fs.readFileSync(path.join(RUN, 'secrets', 'studio-key-4391'), 'utf8').trim();
const OUT = 'F:\\Programming\\alonzo-anthologies\\anthologies\\harness-engineering-series\\notes\\committee\\claims\\roundPB\\C2';
const res = { time: new Date().toISOString(), steps: [], console: [] };
(async () => {
  const b = await chromium.launch(); const c0 = await b.newContext(); await (await c0.newPage()).goto('http://127.0.0.1:4391/login?k=' + KEY); const state = await c0.storageState(); await c0.close();
  for (const W of [390, 360, 320]) {
    const p = await (await b.newContext({ storageState: state, viewport: { width: W, height: 800 } })).newPage();
    p.on('console', (m) => m.type() === 'error' && res.console.push(W + ': ' + m.text())); p.on('pageerror', (e) => res.console.push(W + ' pageerror: ' + e.message));
    const side = () => p.evaluate(() => { const pg = document.querySelector('#page'); const els = [...document.querySelectorAll('#page *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1 && getComputedStyle(e).position !== 'fixed').slice(0, 3).map((e) => e.tagName + '.' + String(e.className).slice(0, 30)); return { side: (pg && pg.scrollWidth > pg.clientWidth + 1) || document.documentElement.scrollWidth > innerWidth + 1, over: els }; });
    const rec = async (n) => { const s = await side(); res.steps.push(`${W}px ${n}: sideways=${s.side} ${s.over.join(',')}`); };
    await p.goto('http://127.0.0.1:4391/#bots'); await p.waitForSelector('.bv-card'); await p.waitForTimeout(1200); await p.waitForTimeout(500); await rec('gallery');
    if (W === 390) await p.screenshot({ path: path.join(OUT, 'b4-gallery-390.png') });
    const names = await p.locator('.bv-card h3').allTextContents(); res.steps.push(`${W}px cards: ${names.join(' | ')}`);
    for (let i = 0; i < Math.min(names.length, 5); i++) {
      await p.goto('http://127.0.0.1:4391/'); await p.goto('http://127.0.0.1:4391/#bots'); await p.waitForSelector('.bv-card'); await p.waitForTimeout(1200); await p.locator('.bv-card h3').nth(i).click(); await p.waitForSelector('.bv-tabs'); await p.waitForTimeout(300);
      const tabs = await p.locator('.bv-tabs [data-t]').evaluateAll((e) => e.map((x) => x.dataset.t));
      for (const t of tabs) { await p.click(`.bv-tabs [data-t=${t}]`); await p.waitForTimeout(250); await rec(`bot ${names[i]} tab ${t}`); if (W === 390 && i === 0) await p.screenshot({ path: path.join(OUT, `b4-${names[i].replace(/\W+/g, '_')}-${t}-390.png`) }); }
    }
    // create page
    await p.goto('http://127.0.0.1:4391/'); await p.goto('http://127.0.0.1:4391/#bots'); await p.waitForSelector('.bv-card'); await p.waitForTimeout(1200); await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.keyboard.press('c'); await p.waitForSelector('#d-text', { timeout: 4000 }).catch(() => res.steps.push(`${W}px "c" did not open create`)); await rec('create start');
    // template list on create, then a template draft form
    const tpl = p.locator('[data-tpl]').first(); if (await tpl.count()) { await tpl.click().catch(() => {}); await p.waitForTimeout(600); await rec('create from template (form + preview)'); await p.screenshot({ path: path.join(OUT, `b4-create-form-${W}.png`) }); }
    // talk drawer
    await p.goto('http://127.0.0.1:4391/'); await p.goto('http://127.0.0.1:4391/#bots'); await p.waitForSelector('.bv-card'); await p.waitForTimeout(1200); const tk = p.locator('[data-talk]').first(); if (await tk.count()) { await tk.click(); await p.waitForSelector('.bv-drawer.on').catch(() => {}); await p.waitForTimeout(300); await rec('talk drawer open'); await p.keyboard.press('Escape'); await p.waitForTimeout(200); res.steps.push(`${W}px Escape closes drawer: ${(await p.locator('.bv-drawer').count()) === 0}`); }
    // keys at this width
    await p.goto('http://127.0.0.1:4391/'); await p.goto('http://127.0.0.1:4391/#bots'); await p.waitForSelector('.bv-card'); await p.waitForTimeout(1200); await p.keyboard.press('/'); res.steps.push(`${W}px "/" focuses search: ${await p.evaluate(() => document.activeElement && document.activeElement.id === 'bv-q')}`);
    await p.keyboard.type('x'); res.steps.push(`${W}px typing in search keeps focus (c/n typed as text): ${await p.evaluate(() => document.activeElement.id === 'bv-q')} value=${await p.evaluate(() => document.activeElement.value)}`);
    await p.keyboard.type('c'); res.steps.push(`${W}px typing "c" in search did NOT open create: ${await p.locator('#d-text').count() === 0}`);
    await p.keyboard.press('Escape'); await p.evaluate(() => document.activeElement.blur()); await p.locator('.bv-card').first().focus(); await p.keyboard.press('Enter'); res.steps.push(`${W}px Enter on focused card opens page: ${await p.locator('.bv-tabs').waitFor({ timeout: 3000 }).then(() => true, () => false)}`);
    // Enter on a focused button inside a card should not be hijacked
    // list view toggle if present
    const lv = p.locator('[data-view=list], [data-v=list], button:has-text("List")').first(); if (await lv.count()) { await lv.click().catch(() => {}); await p.waitForTimeout(200); await rec('gallery list view (end)'); }
    // CONTROL: injected 2000px element must be detected as sideways scroll
    await p.goto('http://127.0.0.1:4391/'); await p.goto('http://127.0.0.1:4391/#bots'); await p.waitForSelector('.bv-card'); await p.waitForTimeout(1200); await p.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'width:2000px;height:5px'; document.querySelector('#page').appendChild(d); }); await rec('CONTROL (injected 2000px div; must be sideways=true)');
    await p.context().close();
  }
  await b.close(); fs.writeFileSync(path.join(OUT, 'b4-result.json'), JSON.stringify(res, null, 1)); console.log(res.steps.join('\n')); console.log('console errors', JSON.stringify(res.console));
})().catch((e) => { console.error('FAILED', e.message); console.log(res.steps.join('\n')); process.exit(1); });



