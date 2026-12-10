// C1 extra checks (own script): V6 simultaneous count, V7 row time vs cursor, V8 Tab/Space. GET-only + UI clicks. Never prints the key.
const fs = require('fs'), os = require('os'), path = require('path');
const S = 'F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(S, '.browsers');
const { chromium } = require(S + '/node_modules/playwright');
const rd = (f) => fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', f), 'utf8').trim();
const lines = () => fs.readFileSync(path.join(os.homedir(), '.kiro', 'crew', 'usage', 'tokens', '2026-12-08.jsonl'), 'utf8').split('\n').filter((x) => x.trim()).length;
(async () => {
  const o = {}, errs = [], b = await chromium.launch(), c0 = await b.newContext(); await (await c0.newPage()).goto(rd('studio-login-4321.url')); const st = await c0.storageState(); await c0.close();
  const p = await (await b.newContext({ storageState: st, viewport: { width: 1280, height: 800 } })).newPage();
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text())); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://127.0.0.1:4321/'); await p.waitForTimeout(4000);
  const f = p.frames().find((x) => /layers\.html/.test(x.url()));
  // V6
  const l0 = lines(); const t0 = new Date().toISOString(); await f.click('#p-kiro'); await p.waitForTimeout(1500); const l1 = lines();
  o.V6 = { t0, fileLinesBefore: l0, fileLinesAfter: l1, panel: await f.evaluate(() => document.getElementById('iCount').textContent.slice(0, 60)) };
  // V7: record row 3 time text, click it, read cursor
  o.V7 = {}; const row = await f.evaluate(() => { const r = document.querySelectorAll('#iReq .rq')[3]; return r ? r.innerText.replace(/\n/g, ' | ') : null; });
  o.V7.clickedRow = row; await f.click('#iReq .rq >> nth=3'); await p.waitForTimeout(1200);
  o.V7.clock = await f.textContent('#hClock'); o.V7.panelClosed = await f.evaluate(() => document.getElementById('info').hidden);
  await p.keyboard.press('l'); await p.waitForTimeout(500);
  // V8: Tab reaches and Enter opens (no focus() call)
  await p.evaluate(() => document.activeElement && document.activeElement.blur());
  o.V8 = { tabs: [] }; let opened = false;
  for (let i = 0; i < 40 && !opened; i++) {
    await p.keyboard.press('Tab');
    const a = await p.evaluate(() => { const fr = document.querySelector('iframe'); const d = fr && fr.contentDocument; const e = d && d.activeElement; return e ? (e.id || e.tagName) : (document.activeElement && document.activeElement.tagName); });
    o.V8.tabs.push(a);
    if (/^c-lemonpepper-kiro$/.test(a)) { await p.keyboard.press('Enter'); await p.waitForTimeout(300); opened = await f.evaluate(() => !document.getElementById('info').hidden); o.V8.tabEnterOpens = opened; }
  }
  await p.keyboard.press('Escape'); o.V8.escCloses = await f.evaluate(() => document.getElementById('info').hidden);
  // Space plays: focus strip, ArrowLeft x2 to enter replay, Space, read label / clock changing
  await f.focus('#strip'); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('Shift+ArrowLeft'); await p.waitForTimeout(300);
  const c1 = await f.textContent('#hClock'), pl1 = await f.textContent('#hPlay');
  await p.keyboard.press('Space'); await p.waitForTimeout(2500);
  const c2 = await f.textContent('#hClock'), pl2 = await f.textContent('#hPlay');
  await p.keyboard.press('Space'); await p.waitForTimeout(300); const pl3 = await f.textContent('#hPlay');
  o.V8.space = { before: c1, labelBefore: pl1, afterSpace: c2, labelAfterSpace: pl2, labelAfter2ndSpace: pl3 };
  await p.keyboard.press('l'); await p.waitForTimeout(400); o.V8.afterL = await f.textContent('#hClock');
  o.V8.sidewaysInner = await f.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2);
  o.V8.sidewaysOuter = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2);
  o.errs = errs; console.log(JSON.stringify(o, null, 1)); await b.close();
})();
