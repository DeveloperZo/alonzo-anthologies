const fs = require('fs'), os = require('os'), path = require('path');
const S = 'F:\\Programming\\alonzo-anthologies\\anthologies\\harness-engineering-series\\studio';
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(S, '.browsers');
const { chromium } = require(path.join(S, 'node_modules', 'playwright'));
const PORT = process.env.P || '4321';
const login = fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', `studio-login-${PORT}.url`), 'utf8').trim();
const OUT = 'F:\\Programming\\alonzo-anthologies\\anthologies\\harness-engineering-series\\notes\\committee\\claims\\roundRA\\C1\\';
const res = { time: new Date().toISOString(), port: PORT, rows: [] };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext();
  await ctx.route('**/*', (r) => (r.request().method() === 'GET' || r.request().method() === 'HEAD') ? r.continue() : r.abort()); // GET only
  const p0 = await ctx.newPage(); await p0.goto(login);
  const state = await ctx.storageState(); await ctx.close();
  for (const W of [390, 320]) {
    const c = await b.newContext({ storageState: state, viewport: { width: W, height: 800 } });
    await c.route('**/*', (r) => (r.request().method() === 'GET' || r.request().method() === 'HEAD') ? r.continue() : r.abort());
    const p = await c.newPage();
    const m = async (label) => { const r = await p.evaluate(() => { const d = document.documentElement; const pg = document.querySelector('#page'); let mx = 0, who = ''; for (const e of document.querySelectorAll('body *')) { const rc = e.getBoundingClientRect(); if (rc.width && rc.right > mx && getComputedStyle(e).position !== 'fixed' && !e.closest('.bv-drawer:not(.on)')) { mx = rc.right; who = e.tagName + '.' + String(e.className).slice(0, 30); } } return { docSW: d.scrollWidth, bodySW: document.body.scrollWidth, pageSW: pg ? pg.scrollWidth : null, pageCW: pg ? pg.clientWidth : null, iw: innerWidth, maxRight: Math.round(mx), who }; }); r.W = W; r.label = label; r.bad = r.docSW > W; res.rows.push(r); return r; };
    await p.goto("about:blank"); await p.goto(`http://127.0.0.1:${PORT}/#bots`); await p.waitForSelector('.bv-card', { timeout: 15000 }); await p.waitForTimeout(500);
    await m('gallery');
    const ids = await p.$$eval('.bv-card[data-id]', (els) => els.map((e) => e.dataset.id)); res.ids = ids;
    const real = ids.filter((i) => !/^(qa-|zz-|test)/i.test(i));
    for (const id of real) {
      await p.goto("about:blank"); await p.goto(`http://127.0.0.1:${PORT}/#bots`); await p.waitForSelector('.bv-card'); await p.waitForTimeout(200);
      await p.locator(`.bv-card[data-id="${id}"] h3`).first().click(); await p.waitForSelector('.bv-tabs'); await p.waitForTimeout(300);
      for (const tab of ['usage', 'threads', 'runs', 'outputs', 'rules', 'edit']) {
        const t = p.locator('[data-t=' + tab + ']'); if (!(await t.count())) { res.rows.push({ W, label: `${id} ${tab}`, missing: true }); continue; }
        await t.click(); await p.waitForTimeout(300); const r = await m(`${id} ${tab}`);
        if (tab === 'runs') { r.runRows = await p.locator('.bv-table:not(.bv-ltable) tbody tr').count(); await p.screenshot({ path: OUT + `r4-runs-${id}-${W}.png` }); if (id === real[0] && W === 390) { const tw = await p.evaluate(() => { document.querySelectorAll('.bv-table').forEach((t) => t.style.minWidth = '700px'); return document.documentElement.scrollWidth; }); res.control = { note: 'forced .bv-table min-width 700px on runs tab; scrollWidth should exceed 390', docSW: tw, detected: tw > 390 }; } }
      }
    }
    // create flow and Talk drawer
    await p.goto("about:blank"); await p.goto(`http://127.0.0.1:${PORT}/#bots`); await p.waitForSelector('.bv-card'); await p.waitForTimeout(200);
    const nb = p.locator('#bv-new').first(); if (await nb.count()) { await nb.click(); await p.waitForTimeout(500); await m('create'); } else res.rows.push({ W, label: 'create', missing: 'no [data-new] control' });
    await p.goto("about:blank"); await p.goto(`http://127.0.0.1:${PORT}/#bots`); await p.waitForSelector('.bv-card'); await p.waitForTimeout(200);
    const tk = p.locator('[data-talk]').first(); if (await tk.count()) { await tk.click(); await p.waitForSelector('.bv-drawer.on', { timeout: 5000 }).catch(() => {}); await p.waitForTimeout(400); await m('talk drawer'); await p.screenshot({ path: OUT + `r4-drawer-${W}.png` }); }
    await c.close();
  }
  await b.close();
  fs.writeFileSync(OUT + `r4-${PORT}.json`, JSON.stringify(res, null, 1));
  for (const r of res.rows) console.log(r.W, r.label, 'docSW', r.docSW, 'pageSW', r.pageSW + '/' + r.pageCW, 'maxRight', r.maxRight, r.who || '', r.runRows !== undefined ? 'runRows=' + r.runRows : '', r.bad ? '<<< OVER' : '', r.missing ? 'MISSING' : '');
  console.log(JSON.stringify(res.control));
})().catch((e) => { console.error('FAILED', e.message); process.exit(1); });
