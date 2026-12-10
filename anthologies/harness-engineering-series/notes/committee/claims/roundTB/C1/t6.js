// usage: node t6.js <port> <outfile> <withEdit 0|1>   port 4321 = live (no edit tab, no typing, no sending), 4587 = private copy
const S = 'F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
process.env.PLAYWRIGHT_BROWSERS_PATH = S + '/.browsers';
const fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require(S + '/node_modules/playwright');
const [port, outf, withEdit] = process.argv.slice(2); const base = 'http://127.0.0.1:' + port;
const sdir = port === '4587' ? 'C:/Users/awill/.kiro/crew/scratch/5987e6df/c1lab/secrets' : path.join(os.homedir(), '.studio', 'secrets');
const key = fs.readFileSync(path.join(sdir, 'studio-key-' + port), 'utf8').trim();
const shotDir = path.dirname(outf);
(async () => {
  const b = await chromium.launch(); const res = { port, start: new Date().toISOString(), rows: [] };
  for (const W of [390, 320]) {
    const ctx = await b.newContext({ viewport: { width: W, height: 800 } }); const p = await ctx.newPage();
    await p.goto(`${base}/login?k=${key}`); await p.goto('about:blank');
    const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
    const writes = []; p.on('request', (r) => { if (r.method() !== 'GET' && r.url().startsWith(base)) writes.push(r.method() + ' ' + r.url().replace(base, '')); });
    const meas = async (label) => { const r = await p.evaluate((W) => { const pg = document.querySelector('#page'); const de = document.documentElement; const over = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > W + 1 && getComputedStyle(e).position !== 'fixed'; }).slice(0, 3).map((e) => e.tagName + '.' + String(e.className).slice(0, 30) + ' right=' + Math.round(e.getBoundingClientRect().right)); return { doc: de.scrollWidth, page: pg ? pg.scrollWidth : null, body: document.body.scrollWidth, over }; }, W); const ok = r.doc <= W && (r.page === null || r.page <= W); res.rows.push({ W, label, ...r, ok }); };
    await p.goto(base + '/#bots'); await p.waitForSelector('.bv-card', { timeout: 15000 }); await p.waitForTimeout(500); await meas('gallery');
    const names = await p.$$eval('.bv-card:not(.ghost) h3', (e) => e.map((x) => x.textContent));
    res['bots_' + W] = names;
    for (let i = 0; i < names.length; i++) {
      await p.goto('about:blank'); await p.goto(base + '/#bots'); await p.waitForSelector('.bv-card'); await p.locator('.bv-card:not(.ghost) h3').nth(i).click(); await p.waitForSelector('.bv-tabs'); await p.waitForTimeout(300);
      const tabs = await p.$$eval('.bv-tabs [data-t]', (e) => e.map((x) => x.dataset.t + '|' + x.textContent.trim())); res.rows.push({ W, label: `bot ${names[i]} tabs: ${tabs.join(' ; ')}` });
      await meas(`${names[i]} detail`);
      for (const t of ['usage', 'threads', 'runs', 'outputs', 'rules', ...(withEdit === '1' ? ['edit'] : [])]) { await p.click('[data-t=' + t + ']'); await p.waitForTimeout(350); await meas(`${names[i]} tab ${t}`); if (t === 'runs' && i < 6) await p.screenshot({ path: `${shotDir}/T6_runs_${W}_${i}.png` }); }
    }
    await p.goto('about:blank'); await p.goto(base + '/#bots'); await p.waitForSelector('.bv-card');
    await p.locator('[data-talk]').first().click(); await p.waitForSelector('.bv-drawer.on'); await p.waitForTimeout(300); await meas('talk drawer'); await p.screenshot({ path: `${shotDir}/T6_talk_${W}.png` }); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.keyboard.press('c'); await p.waitForTimeout(600); await meas('create'); await p.screenshot({ path: `${shotDir}/T6_create_${W}.png` });
    res['writes_' + W] = writes; res['errs_' + W] = errs; await ctx.close();
  }
  await b.close(); const bad = res.rows.filter((r) => r.ok === false); res.violations = bad; res.measured = res.rows.filter((r) => 'ok' in r).length; fs.writeFileSync(outf, JSON.stringify(res, null, 1));
  console.log('measured', res.measured, 'violations', bad.length); bad.slice(0, 12).forEach((r) => console.log(JSON.stringify(r))); console.log('writes', JSON.stringify([res.writes_390, res.writes_320]));
  console.log(res.rows.filter((r) => /runs/.test(r.label) && 'ok' in r).map((r) => `${r.W} ${r.label} doc=${r.doc} page=${r.page} ok=${r.ok}`).join('\n'));
  console.log(res.rows.filter((r) => /tabs:/.test(r.label)).filter((r) => r.W === 390).map((r) => r.label).join('\n'));
})().catch((e) => { console.error('FAILED', e.message.split('\n')[0], (e.stack||'').split('\n').slice(1,3).join('|')); process.exit(1); });

