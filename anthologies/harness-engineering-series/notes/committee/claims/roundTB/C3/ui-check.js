// C3 user-proxy UI check on LIVE 4321 (GET page loads and clicks on tabs only; never presses Start/Stop, never saves).
// Signs in by opening the login link file (the key is never printed). T3: Factory floor relay label; T6: Bots at 390/320 px.
const fs = require('fs'), os = require('os'), path = require('path');
const S = 'F:\\Programming\\alonzo-anthologies\\anthologies\\harness-engineering-series\\studio';
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(S, '.browsers');
const { chromium } = require(path.join(S, 'node_modules', 'playwright'));
const OUT = __dirname, base = 'http://127.0.0.1:4321';
const login = fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', 'studio-login-4321.url'), 'utf8').trim();
const res = { start: new Date().toISOString(), t3: [], t6: [], console: [] };
(async () => {
  const b = await chromium.launch(); const c0 = await b.newContext(); await (await c0.newPage()).goto(login); const state = await c0.storageState(); await c0.close();
  // ---- T3
  for (const [w, h] of [[1280, 800], [1600, 1000], [1440, 900]]) {
    const ctx = await b.newContext({ storageState: state, viewport: { width: w, height: h } }); const p = await ctx.newPage();
    await p.addInitScript(() => { window.__drawn = new Set(); const f = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t, ...a) { try { window.__drawn.add(String(t)); } catch {} return f.call(this, t, ...a); }; });
    p.on('pageerror', (e) => res.console.push(`[${w}] ` + e.message));
    await p.goto(base + '/factory.html#still'); await p.waitForTimeout(4000);
    const shot = path.join(OUT, `T3-factory-${w}x${h}.png`); await p.screenshot({ path: shot });
    const r = await p.evaluate(() => ({ plaque: document.querySelector('#plw') && document.querySelector('#plw').textContent, url: location.href, signedIn: !/login link/.test(document.body.innerText), drawn: [...window.__drawn].filter((t) => /relay|down|expected/i.test(t)) }));
    res.t3.push({ at: new Date().toISOString(), size: `${w}x${h}`, shot, ...r, hasLabel: r.drawn.includes('down (expected: stopped)') });
    await ctx.close();
  }
  // ---- T6
  const ov = await (await b.newContext({ storageState: state })).request.get(base + '/api/bots/overview'); const ovj = await ov.json();
  res.t6.push({ overview_status: ov.status(), bots: (Array.isArray(ovj) ? ovj : ovj.bots || []).map((x) => ({ id: x.id, runs: x.runs, keys: Object.keys(x).slice(0, 25) })) });
  for (const W of [390, 320]) {
    const cW = await b.newContext({ storageState: state, viewport: { width: W, height: 800 } }); let p = await cW.newPage();
    p.on('pageerror', (e) => res.console.push(`[${W}] ` + e.message));
    p.on('dialog', (d) => d.dismiss().catch(() => {}));
    const meas = async (n) => { const r = await p.evaluate(() => { const pg = document.querySelector('#page'); return { doc: document.documentElement.scrollWidth, page: pg ? pg.scrollWidth : null, inner: innerWidth }; }); const ok = r.doc <= W && (r.page === null || r.page <= W); res.t6.push({ at: new Date().toISOString(), W, n, ...r, ok }); return ok; };
    await p.goto(base + '/#bots'); await p.waitForSelector('.bv-card'); await p.waitForTimeout(500); await meas('gallery'); await p.screenshot({ path: path.join(OUT, `T6-${W}-gallery.png`) });
    const n = await p.locator('.bv-card').count(); const names = await p.locator('.bv-card h3').allInnerTexts();
    for (let i = 0; i < n; i++) {
      await p.close(); p = await cW.newPage(); p.on('dialog', (d) => d.dismiss().catch(() => {}));
      await p.goto(base + '/#bots'); await p.waitForSelector('.bv-card'); await p.waitForTimeout(300);
      await p.locator('.bv-card h3').nth(i).click(); await p.waitForSelector('.bv-tabs'); await p.waitForTimeout(300); await meas(`${names[i]}: detail`);
      for (const tab of ['usage', 'threads', 'runs', 'outputs', 'rules']) { const t = p.locator('[data-t=' + tab + ']'); if (!(await t.count())) { res.t6.push({ W, n: `${names[i]}: tab ${tab} missing` }); continue; } await t.first().click(); await p.waitForTimeout(400); const runsRows = tab === 'runs' ? await p.evaluate(() => document.querySelector('#page').innerText.slice(0, 120).replace(/\s+/g, ' ')) : undefined; const ok = await meas(`${names[i]}: tab ${tab}` + (runsRows ? ' [' + runsRows + ']' : '')); if (tab === 'runs' && i < 4) await p.screenshot({ path: path.join(OUT, `T6-${W}-runs-${i}.png`) }); if (!ok && tab === 'runs') await p.screenshot({ path: path.join(OUT, `T6-${W}-runs-${i}-WIDE.png`) }); }

    }
    await p.close(); p = await cW.newPage(); p.on('dialog', (d) => d.dismiss().catch(() => {}));
    await p.goto(base + '/#bots'); await p.waitForSelector('.bv-card'); await p.keyboard.press('c').catch(() => {}); await p.waitForTimeout(600); const hasCreate = await p.locator('#d-text').count(); await meas('create (c key)' + (hasCreate ? '' : ' [create form not found]')); if (hasCreate) await p.screenshot({ path: path.join(OUT, `T6-${W}-create.png`) });
    await p.close(); p = await cW.newPage();
    await p.goto(base + '/#bots'); await p.waitForSelector('.bv-card'); await p.waitForTimeout(300); if (await p.locator('[data-talk]').count()) { await p.locator('[data-talk]').first().click(); await p.waitForSelector('.bv-drawer.on'); await p.waitForTimeout(400); await meas('talk drawer'); await p.screenshot({ path: path.join(OUT, `T6-${W}-talk.png`) }); await p.keyboard.press('Escape'); }
  }
  // control: a known-wide check must fail: 200 px viewport on the gallery
  { const p = await (await b.newContext({ storageState: state, viewport: { width: 200, height: 600 } })).newPage(); await p.goto(base + '/#bots'); await p.waitForSelector('.bv-card'); await p.waitForTimeout(400); const r = await p.evaluate(() => ({ doc: document.documentElement.scrollWidth, page: document.querySelector('#page').scrollWidth })); res.control = { W: 200, ...r, expectedFail: r.doc > 200 || r.page > 200 }; }
  res.end = new Date().toISOString(); await b.close();
  fs.writeFileSync(path.join(OUT, 'T3-T6-ui-result.json'), JSON.stringify(res, null, 1)); console.log(JSON.stringify({ t3: res.t3, bad6: res.t6.filter((x) => x.ok === false || /missing|not found/.test(x.n || '')), n6: res.t6.length, control: res.control, console: res.console.slice(0, 8) }, null, 1));
})().catch((e) => { console.error('FAILED', e.message); fs.writeFileSync(path.join(OUT, 'T3-T6-ui-result.json'), JSON.stringify({ ...res, failed: e.message }, null, 1)); process.exit(1); });
