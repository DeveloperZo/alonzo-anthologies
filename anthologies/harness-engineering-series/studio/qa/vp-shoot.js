// Viewport live + replay check, driven like a user in a real browser.
// Usage: node qa/vp-shoot.js <login-url-file> <out-dir> [label]
// The login link file holds the per-boot key; this script reads it and never prints it.
const fs = require('fs'), path = require('path');
process.env.PLAYWRIGHT_BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(__dirname, '..', '.browsers');
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
const [loginFile, out, label = 'run'] = process.argv.slice(2);
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const login = fs.readFileSync(loginFile, 'utf8').trim(), base = new URL(login).origin;
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1440, height: 1000 } }), p = await ctx.newPage();
  const errs = []; p.on('console', (m) => m.type() === 'error' && errs.push(m.text())); p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  const res = { label, base, at: new Date().toISOString(), shots: {}, errors: errs };
  await p.goto(login); await p.goto(base + '/#viewport'); await p.waitForTimeout(5000);
  const read = async () => p.evaluate(() => {
    const t = (s) => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; };
    return { fail: t('#vp-fail:not([hidden])'), build: t('#vp-build'), vitals: t('#vp-vitals'), caption: t('#vp-cap'), clock: t('#rp-clock'), slots: [...document.querySelectorAll('.slot')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()),
      recent: [...document.querySelectorAll('#vp-recent tbody tr')].slice(0, 3).map((e) => e.innerText.replace(/\s+/g, ' ').trim()), tokens: t('#vp-totals'), range: t('#rp-tot'), rpmsg: t('#rp-msg:not([hidden])'), sources: t('#vp-src'), dbg: window.Viewport && window.Viewport._dbg() && { rp: window.Viewport._dbg().rp, particles: window.Viewport._dbg().particles } };
  });
  const shot = async (name) => { const f = path.join(out, `${label}-${name}.png`); await p.screenshot({ path: f, fullPage: true }); res.shots[name] = { file: f, data: await read() }; };
  await shot('live');
  // candidates: a busy moment and a quiet one in the recorded window, and one in the backfill-only part of the day
  const info = await p.evaluate(() => { const s = window.Viewport._rp.state, D = s.data; if (!D) return null; const R = D._reqs, cnt = (t) => R.filter((r) => r.t0 <= t && r.t1 > t).length, c = D.coverage;
    const pts = []; for (let t = D.requests.length ? Math.min(...R.map((r) => r.t0)) : 0; t < Date.now() / 1000; t += 20) pts.push([t, cnt(t), t >= (c.from || 1e12)]);
    return { day: D.day, from: c.from, n: R.length, pts }; });
  if (!info) { res.noData = true; fs.writeFileSync(path.join(out, `${label}.json`), JSON.stringify(res, null, 1)); await b.close(); return; }
  const rec = info.pts.filter((x) => x[2]), back = info.pts.filter((x) => !x[2]);
  const pick = [['backfill-morning', (back.find((x) => x[1] >= 2) || back[Math.floor(back.length / 2)] || [info.from - 3600])[0]],
    ['recorded-busy', (rec.slice().sort((a, b) => b[1] - a[1])[0] || [Date.now() / 1000 - 300])[0]],
    ['recorded-quiet', (rec.slice().reverse().find((x) => x[1] <= 1) || rec[0] || [Date.now() / 1000 - 600])[0]]];
  for (const [name, t] of pick) { await p.evaluate((t) => window.Viewport._rp.go(t), t); await p.waitForTimeout(1800); res.shots[name + '-t'] = t; await shot(name); }
  // play at 60x for 3 real seconds: the clock must move about 180 s
  await p.evaluate((t) => window.Viewport._rp.go(t), pick[0][1] - 1800); await p.waitForTimeout(800);   // well before "now", so the clock is not held at the end of the day
  const t0 = await p.evaluate(() => window.Viewport._rp.state.t); await p.click('[data-sp="60"]'); await p.click('#rp-play'); await p.waitForTimeout(3000);
  const t1 = await p.evaluate(() => window.Viewport._rp.state.t); await p.click('#rp-play'); res.play60 = { movedSeconds: Math.round(t1 - t0), expected: '~180' };
  // custom range and last hour
  await p.click('[data-rg="hour"]'); await p.waitForTimeout(900); await shot('range-hour');
  await p.click('[data-rg="day"]'); await p.click('#rp-live'); await p.waitForTimeout(1500); await shot('back-to-live');
  fs.writeFileSync(path.join(out, `${label}.json`), JSON.stringify(res, null, 1)); console.log('done', Object.keys(res.shots).join(','), 'errors', errs.length);
  await b.close();
})().catch((e) => { console.error('FAILED', e.message); process.exit(1); });
