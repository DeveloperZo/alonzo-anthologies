// LIVE Studio UI, read-only: every non-GET request to 4321 is aborted. Key read from file, never printed.
const fs = require('fs'), os = require('os'), path = require('path');
const S = 'F:\\Programming\\alonzo-anthologies\\anthologies\\harness-engineering-series\\studio';
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(S, '.browsers');
const { chromium } = require(path.join(S, 'node_modules', 'playwright'));
const KEY = fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', 'studio-key-4321'), 'utf8').trim();
const OUT = 'F:\\Programming\\alonzo-anthologies\\anthologies\\harness-engineering-series\\notes\\committee\\claims\\roundTB\\C2';
fs.mkdirSync(OUT, { recursive: true });
const res = { at: new Date().toISOString(), blocked: [], console: [], t3: [], t6: [] };
async function ctx(b, w, h) {
  const c = await b.newContext({ viewport: { width: w, height: h } });
  await c.addCookies([{ name: 'studio_k', value: KEY, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' }]);
  await c.route('**/*', (r) => { const q = r.request(); if (q.method() !== 'GET' && q.url().includes('127.0.0.1:4321')) { res.blocked.push(q.method() + ' ' + q.url().replace(/k=[^&]+/, 'k=***')); return r.abort(); } return r.continue(); });
  const p = await c.newPage(); p.on('console', (m) => m.type() === 'error' && res.console.push(m.text().slice(0, 200))); return { c, p };
}
const side = (p) => p.evaluate(() => { const pg = document.querySelector('#page'); return { doc: document.documentElement.scrollWidth, page: pg ? pg.scrollWidth : null, inner: innerWidth }; });
(async () => {
  const b = await chromium.launch();
  const mode = process.argv[2] || 'all';
  if (mode === 'all' || mode === 't3') for (const [w, h] of [[1280, 800], [1600, 1000], [1024, 700]]) {
    const { c, p } = await ctx(b, w, h);
    await p.goto('http://127.0.0.1:4321/factory.html#still'); await p.waitForTimeout(4500);
    const f = path.join(OUT, `T3B-factory-${w}x${h}.png`); await p.screenshot({ path: f });
    const st = await p.evaluate(() => fetch('/api/factory/status').then((r) => r.json()).then((j) => j.state).catch((e) => 'err ' + e));
    res.t3.push({ w, h, shot: f, status_state: st, url: p.url() }); await c.close();
  }
  if (mode === 'all' || mode === 't6') for (const w of [390, 320]) {
    const { c, p } = await ctx(b, w, 800);
    await p.goto('http://127.0.0.1:4321/#bots'); await p.waitForSelector('.bv-card', { timeout: 20000 }); await p.waitForTimeout(600);
    res.t6.push({ w, view: 'gallery', ...(await side(p)) }); await p.screenshot({ path: path.join(OUT, `T6B-${w}-gallery.png`) });
    const n = await p.locator('.bv-card h3').count(); const names = await p.locator('.bv-card h3').allInnerTexts();
    for (let i = 0; i < n; i++) {
      await p.goto('about:blank'); await p.goto('http://127.0.0.1:4321/#bots'); await p.waitForSelector('.bv-card'); await p.waitForTimeout(300);
      await p.locator('.bv-card h3').nth(i).click(); await p.waitForSelector('.bv-tabs', { timeout: 15000 });
      for (const tab of ['usage', 'threads', 'runs', 'outputs', 'rules', 'edit']) {
        const t = p.locator('[data-t=' + tab + ']'); if (!(await t.count())) { res.t6.push({ w, bot: names[i], tab, missing: true }); continue; }
        await t.first().click(); await p.waitForTimeout(500);
        const s = await side(p); const runs = tab === 'runs' ? await p.evaluate(() => (document.querySelector('.bv-tabs') ? document.body.innerText.match(/no runs|nothing yet/i) ? 'empty' : 'has content' : '?')) : undefined;
        res.t6.push({ w, bot: names[i], tab, ...s, runs }); if (tab === 'runs') await p.screenshot({ path: path.join(OUT, `T6B-${w}-runs-${i}.png`), fullPage: true });
      }
    }
    // create + talk drawer
    await p.goto('about:blank'); await p.goto('http://127.0.0.1:4321/#bots'); await p.waitForSelector('.bv-card'); await p.waitForTimeout(300);
    await p.locator('[data-talk]').first().click(); await p.waitForTimeout(700); res.t6.push({ w, view: 'talk drawer', open: await p.locator('.bv-drawer').count(), ...(await side(p)) }); await p.screenshot({ path: path.join(OUT, `T6B-${w}-talk.png`) });
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    const nb = await p.evaluate(() => { const e = document.querySelector('#btn-newbot'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, w: r.width, vis: getComputedStyle(e).display }; }); res.t6.push({ w, view: 'header New bot button rect', nb });
    await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.keyboard.press('c');
    try { await p.waitForSelector('#d-text', { timeout: 8000 }); await p.waitForTimeout(500); res.t6.push({ w, view: 'create', ...(await side(p)) }); await p.screenshot({ path: path.join(OUT, `T6B-${w}-create.png`) }); } catch { res.t6.push({ w, view: 'create', missing: 'c did not open create' }); }
    await c.close();
  }
  await b.close(); res.end = new Date().toISOString();
  fs.writeFileSync(path.join(OUT, `ui-${mode}.json`), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res).slice(0, 3000));
})().catch((e) => { console.error('FAILED', e.message); fs.writeFileSync(path.join(OUT, 'ui-fail.json'), JSON.stringify({ e: e.message, res }, null, 1)); process.exit(1); });
