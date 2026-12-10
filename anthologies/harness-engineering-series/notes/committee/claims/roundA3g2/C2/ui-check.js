// Blind UI checks against live Studio 4321 (GET traffic only; failures are simulated by intercepting the browser's own requests).
const fs = require('fs'), os = require('os'), path = require('path');
const ST = 'F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(ST, '.browsers');
const { chromium } = require(path.join(ST, 'node_modules', 'playwright'));
const OUT = __dirname;
const key = fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', 'studio-key-4321'), 'utf8').trim();
const log = (...a) => console.log(new Date().toISOString(), ...a);
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 1600, height: 1000 } });
  await c.addCookies([{ name: 'studio_k', value: key, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' }]);
  const p = await c.newPage(); const errs = [], bad = [];
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 160) + ' @ ' + (m.location().url || '')));
  p.on('pageerror', (e) => errs.push('pageerror: ' + e.message.slice(0, 160)));
  p.on('response', (r) => r.status() >= 400 && bad.push(r.status() + ' ' + r.url().replace(/\?.*/, '')));
  // ---- L13: landing then every tab
  await p.goto('http://127.0.0.1:4321/'); await p.waitForTimeout(5000);
  log('landing title', await p.title(), 'active view', await p.evaluate(() => document.getElementById('app').dataset.view));
  for (const v of ['runs', 'viewport', 'bots', 'schedule', 'artifacts', 'repos', 'settings']) {
    await p.click(`button.rl[data-view="${v}"]`); await p.waitForTimeout(2500);
    const shown = await p.evaluate((v) => document.getElementById('app').dataset.view === v, v);
    const txt = await p.evaluate(() => (document.querySelector('main, #main, .main, #view') || document.body).innerText.length);
    log('tab', v, 'opened', shown, 'text chars', txt);
  }
  log('L13 console errors', JSON.stringify(errs)); log('L13 failed responses', JSON.stringify(bad));
  await p.screenshot({ path: path.join(OUT, 'L13-settings.png') });
  // ---- L9 + L7 controls directly on the view
  const q = await c.newPage(); const qerr = []; q.on('console', (m) => m.type() === 'error' && qerr.push(m.text().slice(0, 160)));
  await q.goto('http://127.0.0.1:4321/poc/layers.html'); await q.waitForTimeout(4000);
  const mode = await q.evaluate(() => S.mode); log('layers mode', mode, 'strip loaded', await q.evaluate(() => !!HS.strip));
  await q.click('button[data-hs="600"]'); log('speed set', await q.evaluate(() => HS.speed));
  const t0 = Date.now(); await q.click('#hPlay');
  await q.waitForFunction(() => HS.at != null, null, { timeout: 5000 }).catch(() => {});
  const a0 = await q.evaluate(() => HS.at), w0 = Date.now();
  await q.waitForTimeout(3000);
  const a1 = await q.evaluate(() => HS.at), w1 = Date.now();
  log('L9 cursor moved', (a1 - a0).toFixed(1), 's in', ((w1 - w0) / 1000).toFixed(2), 's wall; at0', new Date(a0 * 1000).toISOString(), 'playing', await q.evaluate(() => HS.playing));
  await q.click('#hLive').catch(async () => { await q.evaluate(() => goLive()); });
  await q.waitForTimeout(1200); log('L9 after Live: HS.at', await q.evaluate(() => HS.at), 'badge', await q.evaluate(() => document.getElementById('badge').textContent));
  // ---- C1: simulated failure states on the view
  const sim = async (name, handler) => {
    const pg = await c.newPage(); await pg.route('**/api/viewport/live?since=*', handler); await pg.route('**/api/viewport/live/day*', (r) => r.abort());
    await pg.goto('http://127.0.0.1:4321/poc/layers.html'); await pg.waitForTimeout(3500);
    const f = await pg.evaluate(() => ({ fault: document.getElementById('fault').hidden ? null : document.getElementById('fault').textContent, headline: document.getElementById('headline').textContent, scene: !!document.querySelector('.cols') && getComputedStyle(document.querySelector('.cols')).display }));
    log('C1', name, JSON.stringify(f)); await pg.screenshot({ path: path.join(OUT, 'C1-' + name + '.png') }); await pg.close();
  };
  await sim('401', (r) => r.fulfill({ status: 401, contentType: 'application/json', body: '{"error":"Studio key required"}' }));
  await sim('404-old-server', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{"error":"not found"}' }));
  await sim('down-abort', (r) => r.abort('connectionrefused'));
  await sim('502-recorder', (r) => r.fulfill({ status: 502, contentType: 'application/json', body: '{"error":"history recorder not reachable at http://100.99.221.23:4390: ECONNREFUSED"}' }));
  // page text: version stamp anywhere?
  const stamp = await q.evaluate(() => /version|build|v\d{4}|20\d\d-\d\d-\d\dT/i.test(document.body.innerText));
  log('C1 version stamp text on view', stamp, '| layers.html contains "version.json"?', fs.readFileSync(path.join(ST, 'public/poc/layers.html'), 'utf8').includes('version'));
  await b.close();
})().catch((e) => { console.log('FAILED', e.stack); process.exit(1); });
