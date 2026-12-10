const fs = require('fs'), os = require('os'), path = require('path');
const S = 'F:\\Programming\\alonzo-anthologies\\anthologies\\harness-engineering-series\\studio';
const OUT = process.argv[2];
const BASE = process.argv[3] || 'http://127.0.0.1:4321';
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(S, '.browsers');
const { chromium } = require(path.join(S, 'node_modules', 'playwright'));
const loginFile = BASE.endsWith('4321') ? path.join(os.homedir(), '.studio', 'secrets', 'studio-login-4321.url') : 'C:\\Users\\awill\\AppData\\Local\\Temp\\c3lab\\sec\\studio-login-4399.url';
const login = fs.readFileSync(loginFile, 'utf8').trim();
const KEY = new URL(login).searchParams.get('k');
const res = { time: new Date().toISOString(), base: BASE, rows: [] };
(async () => {
  const ov = await (await fetch(BASE + '/api/bots/overview', { headers: { 'x-studio-key': KEY } })).json();
  const arr = Array.isArray(ov) ? ov : (ov.bots || []);
  res.botFields = arr[0] ? Object.keys(arr[0]).join(',') : 'none';
  const cands = arr.map((b) => ({ id: b.id, runs: (b.runs ?? b.runCount ?? (b.counts && b.counts.runs) ?? 0) }));
  res.cands = cands;
  const b = await chromium.launch(); const c0 = await b.newContext(); await (await c0.newPage()).goto(login); const state = await c0.storageState(); await c0.close();
  const measure = (p) => p.evaluate(() => ({ docSW: document.documentElement.scrollWidth, bodySW: document.body.scrollWidth, iw: innerWidth, pageSW: (document.querySelector('#page') || {}).scrollWidth, pageCW: (document.querySelector('#page') || {}).clientWidth, maxRight: Math.max(...[...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && getComputedStyle(e).position !== 'fixed'; }).map((e) => Math.round(e.getBoundingClientRect().right))) }));
  for (const w of [390, 320]) {
    const p = await (await b.newContext({ storageState: state, viewport: { width: w, height: 800 } })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(BASE + '/#bots'); await p.waitForSelector('.bv-card', { timeout: 15000 }); await p.waitForTimeout(500);
    const row = async (name) => { const m = await measure(p); res.rows.push({ w, name, ...m }); };
    await row('gallery'); await p.screenshot({ path: path.join(OUT, `ui-${w}-gallery.png`) });
    const ids = await p.$$eval('.bv-card', (cs) => cs.map((c) => c.getAttribute('data-id') || c.id || c.textContent.slice(0, 30)));
    res['cards' + w] = ids.length;
    // open each card; for each, run all tabs
    const n = await p.locator('.bv-card').count();
    for (let i = 0; i < n; i++) {
      if (!(await p.locator('.bv-card').count())) await p.click('.bv-link'); await p.waitForSelector('.bv-card'); await p.waitForTimeout(250);
      console.error('card',w,i); const name = (await p.locator('.bv-card h3').nth(i).textContent()).trim();
      await p.locator('.bv-card h3').nth(i).click(); await p.waitForSelector('.bv-tabs'); await p.waitForTimeout(300);
      for (const tab of ['usage', 'threads', 'runs', 'outputs', 'rules', 'edit']) {
        await p.click('[data-t=' + tab + ']'); await p.waitForTimeout(350);
        const rows = await p.locator('.bv-ltable tr, .bv-run, [class*=run] tr').count().catch(() => -1);
        await row(`bot "${name}" tab ${tab} (rows-ish ${rows})`);
        if (tab === 'runs' && i < 2) await p.screenshot({ path: path.join(OUT, `ui-${w}-runs-${i}.png`) });
      }
    }
    if (!(await p.locator('.bv-card').count())) await p.click('.bv-link'); await p.waitForSelector('.bv-card');
    await p.keyboard.press('c'); await p.waitForSelector('#d-text', { timeout: 5000 }).catch(() => {}); await p.waitForTimeout(300); await row('create'); await p.screenshot({ path: path.join(OUT, `ui-${w}-create.png`) });
    await p.goto(BASE + '/'); await p.goto(BASE + '/#bots'); await p.waitForSelector('.bv-card');
    if (await p.locator('[data-talk]').count()) { await p.click('[data-talk]'); await p.waitForSelector('.bv-drawer.on').catch(() => {}); await p.waitForTimeout(400); await row('talk drawer'); await p.screenshot({ path: path.join(OUT, `ui-${w}-drawer.png`) }); }
    res['errs' + w] = errs;
  }
  await b.close();
  fs.writeFileSync(path.join(OUT, process.argv[4] || 'ui-result.json'), JSON.stringify(res, null, 1));
  const bad = res.rows.filter((r) => r.docSW > r.w || r.bodySW > r.w || r.pageSW > r.pageCW);
  console.log('rows', res.rows.length, 'over-width rows', bad.length); for (const r of bad) console.log(JSON.stringify(r));
  console.log(JSON.stringify(res.rows.filter((r) => /runs/.test(r.name)).slice(0, 12)));
  console.log(res.botFields, JSON.stringify(res.cands));
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });


