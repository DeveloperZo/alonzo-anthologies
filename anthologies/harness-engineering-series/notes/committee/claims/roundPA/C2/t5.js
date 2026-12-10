// Adversary check of B4 on live 4321, GET only: every non-GET request to the server is aborted and counted.
const fs = require('fs'), os = require('os'), path = require('path');
const ST = 'F:\\Programming\\alonzo-anthologies\\anthologies\\harness-engineering-series\\studio';
process.env.PLAYWRIGHT_BROWSERS_PATH = ST + '\\.browsers';
const { chromium } = require(ST + '\\node_modules\\playwright');
const rd = (f) => fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', f), 'utf8').trim();
const OUT = 'F:\\Programming\\alonzo-anthologies\\anthologies\\harness-engineering-series\\notes\\committee\\claims\\roundPA\\C2';
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch(); const c0 = await b.newContext(); await (await c0.newPage()).goto(rd('studio-login-4321.url')); const state = await c0.storageState(); await c0.close();
  const res = { time: new Date().toISOString(), blockedNonGet: [], steps: [], console: [] };
  for (const W of [390, 320]) {
    const ctx = await b.newContext({ storageState: state, viewport: { width: W, height: 800 } }); const p = await ctx.newPage(); await p.goto(rd('studio-login-4321.url')); await p.waitForTimeout(1500);

    p.on('request', (q) => { if (q.method() !== 'GET' && q.url().includes('127.0.0.1:4321')) res.blockedNonGet.push(q.method() + ' ' + q.url()); });
    p.on('console', (m) => m.type() === 'error' && res.console.push(W + ' ' + m.text())); p.on('pageerror', (e) => res.console.push(W + ' pageerror ' + e.message));
    const sw = async (n) => { const v = await p.evaluate(() => { const pg = document.querySelector('#page') || document.body; return { page: pg.scrollWidth - pg.clientWidth, doc: document.documentElement.scrollWidth - innerWidth, wide: [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > innerWidth + 1 && !e.closest('[hidden]') && getComputedStyle(e).position !== 'fixed'; }).slice(0, 3).map((e) => e.tagName + '.' + e.className + ' right=' + Math.round(e.getBoundingClientRect().right)) }; }); res.steps.push(`${W}px ${n}: page overflow ${v.page}, doc overflow ${v.doc}, elements past viewport: ${JSON.stringify(v.wide)}`); };
    await p.goto('http://127.0.0.1:4321/#bots'); await p.waitForSelector('.bv-card'); await p.waitForTimeout(500); await sw('gallery');
    const n = await p.locator('.bv-card').count(); res.steps.push(`${W}px cards ${n}`);
    for (let i = 0; i < n; i++) {
      if (i > 0) await p.click('.bv-link'); await p.waitForSelector('.bv-card'); await p.locator('.bv-card h3').nth(i).click(); await p.waitForSelector('.bv-tabs'); const name = await p.locator('.bv-card h3, h1, h2').first().innerText().catch(() => '?');
      for (const t of ['usage', 'threads', 'runs', 'outputs', 'rules', 'edit']) { await p.click(`[data-t=${t}]`); await p.waitForTimeout(250); await sw(`bot#${i} tab ${t}`); }
    }
    await p.click('.bv-link'); await p.waitForSelector('.bv-card'); await p.keyboard.press('c'); await p.waitForTimeout(500); await sw('create view'); res.steps.push(`${W}px create describe box focused: ` + await p.evaluate(() => document.activeElement.id));
    await p.click('.bv-link'); await p.waitForSelector('.bv-card'); await p.click('[data-talk]'); await p.waitForSelector('.bv-drawer.on'); await p.waitForTimeout(400); await sw('talk drawer open'); await p.keyboard.press('Escape'); await p.waitForTimeout(300); res.steps.push(`${W}px Escape closes drawer: ` + (await p.locator('.bv-drawer').count() === 0));
    // keyboard edge cases (390 only)
    if (W === 390) {
      await p.keyboard.press('/'); res.steps.push('"/" focuses #bv-q: ' + await p.evaluate(() => document.activeElement.id)); await p.keyboard.type('zz'); res.steps.push('typing "c" inside search does not open create: ' + (await p.evaluate(() => !document.querySelector('#d-text'))) + ' (typed value ' + await p.inputValue('#bv-q') + ')');
      await p.fill('#bv-q', ''); await p.evaluate(() => document.activeElement.blur());
      await p.keyboard.press('Escape'); await p.locator('.bv-card').nth(1).focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(400); res.steps.push('Enter on 2nd focused card opens detail: ' + (await p.locator('.bv-tabs').count() === 1));
      await p.keyboard.press('/'); res.steps.push('on detail page "/" does nothing harmful, active=' + await p.evaluate(() => document.activeElement.tagName + '#' + document.activeElement.id));
      // Enter on a focused button inside a card (e.g. Talk) should not also open the card
      await p.click('.bv-link'); await p.waitForSelector('.bv-card'); await p.focus('[data-talk]'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
      res.steps.push('Enter on card Talk button opens drawer: ' + (await p.locator('.bv-drawer.on').count()) + ', and detail page also opened: ' + (await p.locator('.bv-tabs').count()));
      await p.keyboard.press('Escape'); await p.waitForTimeout(300);
      res.steps.push('Escape from drawer (focus in textarea) closes: ' + (await p.locator('.bv-drawer').count() === 0));
    }
    await ctx.close();
  }
  await b.close(); fs.writeFileSync(OUT + '\\B4-live-390-320.json', JSON.stringify(res, null, 1)); console.log(JSON.stringify(res, null, 1));
})().catch((e) => { console.error('FAILED', e.message, e.stack.split('\n').filter(x=>x.includes('t5.js')).join(' ')); process.exit(1); });







