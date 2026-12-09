// Signed-in restart check on the live Studio. A browser that is ALREADY signed in (saved cookie only, no login link opened) loads
// #viewport; the server is then restarted two ways: (1) touch server.js (same code, node --watch restarts it) and (2) a code change
// (build hash changes, page must reload itself). After each: no login page, no blank, the scene has data, route kept.
// The server.js touch only changes its modified time; the code change is a comment line added to viewport.js and removed again.
// Usage: node qa/vp-signedin.js <login-url-file> <out-dir>
const fs = require('fs'), path = require('path');
process.env.PLAYWRIGHT_BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(__dirname, '..', '.browsers');
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
const [loginFile, out] = process.argv.slice(2), SRV = path.join(__dirname, '..', 'server.js'), VP = path.join(__dirname, '..', 'viewport.js');
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const login = fs.readFileSync(loginFile, 'utf8').trim(), base = new URL(login).origin, b = await chromium.launch(), res = { at: new Date().toISOString(), steps: [] };
  // sign in once, keep only the cookie jar (what a browser that signed in earlier has)
  const c0 = await b.newContext(); const p0 = await c0.newPage(); await p0.goto(login); const state = await c0.storageState(); await c0.close();
  const ck = state.cookies.find((c) => c.name === 'studio_k'); res.cookieDays = ck ? Math.round((ck.expires - Date.now() / 1000) / 86400) : null;
  const ctx = await b.newContext({ storageState: state, viewport: { width: 1440, height: 900 } }), p = await ctx.newPage();
  const look = async (name) => { await p.waitForTimeout(500); const r = await p.evaluate(() => { const t = (s) => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; };
    return { hash: location.hash, loginPage: /needs its login link/i.test(document.body.innerText), fail: t('#vp-fail:not([hidden])'), vitals: t('#vp-vitals'), build: t('#vp-build'), slot0: t('.slot'), marker: window.__marker || null }; });
    await p.screenshot({ path: path.join(out, `signedin-${name}.png`) }); res.steps.push({ name, ...r }); return r; };
  await p.goto(base + '/#viewport'); await p.waitForTimeout(5000); await look('1-open-signed-in'); await p.evaluate(() => { window.__marker = 'same-page'; });
  // (1) touch: same code, server restarts
  const t = new Date(); fs.utimesSync(SRV, t, t); await p.waitForTimeout(12000); const a = await look('2-after-touch');
  res.touchKeptPage = a.marker === 'same-page';   // page was not reloaded (build unchanged); the stream reconnected on its own
  // (2) code change: the page must reload itself
  const orig = fs.readFileSync(VP, 'utf8'); fs.writeFileSync(VP, orig + '\n// signedin-test ' + Date.now() + '\n'); let reloaded = false;
  for (let i = 0; i < 40 && !reloaded; i++) { await p.waitForTimeout(1000); try { reloaded = (await p.evaluate(() => window.__marker)) === undefined; } catch {} }
  res.reloadedByItself = reloaded; await p.waitForTimeout(5000); await look('3-after-code-change'); fs.writeFileSync(VP, orig); await p.waitForTimeout(12000); await look('4-after-restore');
  fs.writeFileSync(path.join(out, 'signedin-check.json'), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res.steps.map((s) => ({ n: s.name, hash: s.hash, loginPage: s.loginPage, fail: s.fail, v: (s.vitals || '').slice(0, 40), build: (s.build || '').slice(-40) })), null, 1), 'cookieDays', res.cookieDays, 'touchKeptPage', res.touchKeptPage, 'reloadedByItself', res.reloadedByItself);
  await b.close();
})().catch((e) => { console.error('FAILED', e.message); process.exit(1); });
