// C1 round A3g2: read-only browser checks against live Studio. Key read in-process from the secrets file, never printed or saved.
const fs = require('fs'), os = require('os'), path = require('path');
const S = 'F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(S, '.browsers');
const { chromium } = require(S + '/node_modules/playwright');
const KEY = fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', 'studio-key-4321'), 'utf8').trim();
const OUT = __dirname, B = 'http://127.0.0.1:4321';
const res = { at: new Date().toISOString(), console: [], badResp: [], tabs: {}, drawer: {}, play: [], fault: {} };
(async () => {
  const b = await chromium.launch();
  const mk = async () => { const c = await b.newContext({ viewport: { width: 1600, height: 1000 } }); await c.addCookies([{ name: 'studio_k', value: KEY, domain: '127.0.0.1', path: '/' }]); return c; };
  const ctx = await mk(), p = await ctx.newPage();
  p.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && res.console.push(m.type() + ': ' + m.text() + ' @' + (m.location().url || '')));
  p.on('pageerror', (e) => res.console.push('pageerror: ' + e.message));
  p.on('response', (r) => { if (r.status() >= 400) res.badResp.push(r.status() + ' ' + r.url()); });
  await p.goto(B + '/'); await p.waitForTimeout(6000);
  const fr = () => p.frame({ url: /layers\.html/ });
  res.landing = await p.evaluate(() => ({ url: location.pathname + location.hash, view: document.getElementById('app') && document.getElementById('app').dataset.view, iframe: !!document.querySelector('iframe.vpf'), title: document.title }));
  res.frameUrl = fr() && fr().url();
  // L13 other tabs
  for (const v of ['runs', 'bots', 'schedule', 'artifacts', 'repos', 'settings']) {
    await p.click(`#rail .rl[data-view="${v}"]`); await p.waitForTimeout(1500);
    res.tabs[v] = await p.evaluate(() => ({ view: document.getElementById('app').dataset.view, text: (document.querySelector('#page') || document.body).innerText.slice(0, 100).replace(/\s+/g, ' ') }));
  }
  await p.click('#rail .rl[data-view="viewport"]'); await p.waitForTimeout(3000);
  res.consoleAfterTabs = res.console.slice();
  // L10 drawer
  const f = fr();
  await f.click('#res-items'); await p.waitForTimeout(2500);
  res.drawer.visible = await f.evaluate(() => !document.getElementById('drawer').hidden);
  res.drawer.state = await f.evaluate(() => document.getElementById('dState').textContent);
  res.drawer.meta = await f.evaluate(() => document.getElementById('dMeta').innerText);
  res.drawer.kinds = await f.evaluate(() => [...document.querySelectorAll('#dKinds button')].map((x) => x.innerText.replace(/\s+/g, ' ')));
  const times = async () => f.evaluate(() => [...document.querySelectorAll('#dList .job')].map((x) => [x.children[0].textContent, x.children[1].textContent, x.disabled]));
  res.drawer.jobsAll = (await times()).slice(0, 8);
  res.drawer.jobCountAll = (await times()).length;
  await p.screenshot({ path: path.join(OUT, 'L10-drawer.png') });
  // filter by kind
  await f.click('#dKinds [data-k="testgen"]'); await p.waitForTimeout(1500);
  const tg = await times(); res.drawer.testgenKinds = [...new Set(tg.map((x) => x[1]))]; res.drawer.testgenCount = tg.length;
  // open first job with output
  const idx = await f.evaluate(() => [...document.querySelectorAll('#dList .job')].findIndex((x) => !x.disabled));
  await f.click(`#dList .job[data-i="${idx}"]`); await p.waitForTimeout(1500);
  res.drawer.out = await f.evaluate(() => ({ head: document.getElementById('dOutHead').innerText.slice(0, 200), bodyLen: document.getElementById('dOutBody').innerText.length, editable: !!document.querySelector('#dOutBody [contenteditable],#dOutBody textarea,#dOutBody input'), scripts: document.querySelectorAll('#dOutBody script').length }));
  await p.screenshot({ path: path.join(OUT, 'L10-output.png') });
  await f.click('#dClose'); await p.waitForTimeout(300);
  // L9 play timing
  for (const sp of [600, 60, 600]) {
    await f.evaluate(() => { stopPlay && stopPlay(); }); // ensure stopped
    const t0 = await f.evaluate((sp) => { const now = Date.now() / 1000; setAt(now - 7200); document.querySelector(`[data-hs="${sp}"]`).click(); return HS.at; }, sp);
    await p.waitForTimeout(1500);
    const r = await f.evaluate(async () => {
      const a = HS.at, w0 = performance.now(); play();
      await new Promise((r) => setTimeout(r, 3000));
      const w1 = performance.now(), b = HS.at, speed = HS.speed, playing = HS.playing; stopPlay();
      return { a, b, speed, dt_real_s: (w1 - w0) / 1000, advanced_s: b - a };
    });
    res.play.push(r);
  }
  // Live returns to now
  await f.evaluate(() => { setAt(Date.now() / 1000 - 7200); }); await p.waitForTimeout(800);
  await f.click('#hLive'); await p.waitForTimeout(2500);
  res.liveBack = await f.evaluate(() => ({ at: HS.at, clock: document.getElementById('hClock').textContent, badge: document.getElementById('badge').textContent }));
  // play to the end returns to live automatically?
  await f.evaluate(() => { setAt(Date.now() / 1000 - 900); document.querySelector('[data-hs="600"]').click(); play(); }); await p.waitForTimeout(4500);
  res.playToEnd = await f.evaluate(() => ({ at: HS.at, playing: HS.playing, clock: document.getElementById('hClock').textContent }));
  // C1 faults: intercept the page's own poll in a fresh context (browser-side mock, no service change)
  const modes = { '404': { status: 404, body: '{"error":"not found"}' }, '401': { status: 401, body: '{"error":"Studio key required"}' }, '500': { status: 500, body: '{"error":"boom"}' }, '502': { status: 502, body: 'Bad Gateway' }, 'abort': { abort: true } };
  for (const [k, m] of Object.entries(modes)) {
    const c2 = await mk(), q = await c2.newPage();
    await q.route('**/api/viewport/live?since=*', (r) => m.abort ? r.abort() : r.fulfill({ status: m.status, contentType: 'application/json', body: m.body }));
    await q.goto(B + '/'); await q.waitForTimeout(5000);
    const ff = q.frame({ url: /layers\.html/ });
    res.fault[k] = await ff.evaluate(() => ({ fault: document.getElementById('fault').hidden ? '' : document.getElementById('fault').textContent, headline: document.getElementById('headline').textContent, badge: document.getElementById('badge').textContent }));
    if (k === '404') await q.screenshot({ path: path.join(OUT, 'C1-fault-404.png') });
    await c2.close();
  }
  // no key: page when the key is refused
  const c3 = await b.newContext(); const q3 = await c3.newPage(); await q3.goto(B + '/'); res.nokeyPage = (await q3.evaluate(() => document.body.innerText)).slice(0, 200);
  res.versionStamp = await p.evaluate(async () => (await (await fetch('/version.json')).text()));
  await b.close();
  fs.writeFileSync(path.join(OUT, 'ui-result.json'), JSON.stringify(res, null, 1));
  console.log(JSON.stringify(res, null, 1));
})().catch((e) => { console.error('ERR', e); fs.writeFileSync(path.join(OUT, 'ui-result.json'), JSON.stringify(res, null, 1)); process.exit(1); });
