// Screenshots and checks: dark, light, reduced motion, keyboard, narrow, frame budget, plus a short video.
const { chromium } = require('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/node_modules/playwright');
const fs = require('fs'), out = process.argv[2];
const key = fs.readFileSync('C:/Users/awill/.studio/secrets/studio-key-4391', 'utf8').trim();
const res = {};
async function open(b, opt) {
  const ctx = await b.newContext({ viewport: opt.vp || { width: 1600, height: 1000 }, colorScheme: opt.theme || 'dark', reducedMotion: opt.reduce ? 'reduce' : 'no-preference', recordVideo: opt.video ? { dir: out, size: { width: 1600, height: 1000 } } : undefined });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto('http://127.0.0.1:4391/login?k=' + key); await p.waitForTimeout(600);
  await p.goto('http://127.0.0.1:4391/#viewport'); await p.waitForTimeout(3000);
  if (opt.theme) await p.evaluate((t) => { document.documentElement.dataset.theme = t; }, opt.theme);
  await p.waitForTimeout(1200); return { ctx, p, errs };
}
(async () => {
  const b = await chromium.launch();
  // dark: 3 frames 1 s apart; frame budget over 5 s
  { const { ctx, p, errs } = await open(b, { theme: 'dark', video: true });
    for (let i = 1; i <= 3; i++) { await p.screenshot({ path: `${out}/live-dark-${i}.png` }); await p.waitForTimeout(1000); }
    res.frames = await p.evaluate(() => new Promise((r) => { const t = []; let last = performance.now(); const f = (n) => { t.push(n - last); last = n; if (t.length < 300) requestAnimationFrame(f); else { t.sort((a, b) => a - b); r({ frames: t.length, median_ms: +t[150].toFixed(2), p95_ms: +t[285].toFixed(2), worst_ms: +t[299].toFixed(2), over_20ms: t.filter((x) => x > 20).length }); } }; requestAnimationFrame(f); }));
    res.scriptCost = await p.evaluate(() => { const c = document.getElementById('vp-fx'); return { canvas: c.width + 'x' + c.height, particles: window.Viewport._dbg().particles }; });
    await p.locator('.vp-stage').screenshot({ path: `${out}/live-stage.png` });
    await p.evaluate(() => { const pg = document.getElementById('page'); pg.scrollTop = pg.scrollHeight; }); await p.waitForTimeout(800);
    await p.screenshot({ path: `${out}/live-dark-bottom.png` });
    await p.evaluate(() => { document.getElementById('page').scrollTop = 0; });
    await p.waitForTimeout(6000); res.darkErrors = errs; await ctx.close(); }
  { const { ctx, p, errs } = await open(b, { theme: 'light' }); await p.screenshot({ path: `${out}/live-light.png` }); res.lightErrors = errs; await ctx.close(); }
  { const { ctx, p, errs } = await open(b, { theme: 'dark', reduce: true }); await p.screenshot({ path: `${out}/live-reduced-1.png` }); await p.waitForTimeout(1000); await p.screenshot({ path: `${out}/live-reduced-2.png` });
    res.reduced = await p.evaluate(() => ({ particles: window.Viewport._dbg().particles, reduce: matchMedia('(prefers-reduced-motion: reduce)').matches })); await ctx.close(); }
  { const { ctx, p } = await open(b, { theme: 'dark', vp: { width: 760, height: 1000 } }); await p.screenshot({ path: `${out}/live-narrow.png`, fullPage: false }); res.narrowOverflow = await p.evaluate(() => document.querySelector('#page').scrollWidth > document.querySelector('#page').clientWidth + 1); await ctx.close(); }
  // keyboard: Tab from the start reaches the Viewport rail button, Enter opens it; the live region exists
  { const ctx = await b.newContext({ viewport: { width: 1600, height: 1000 } }); const p = await ctx.newPage(); await p.goto('http://127.0.0.1:4391/login?k=' + key); await p.waitForTimeout(800);
    const seen = []; for (let i = 0; i < 6; i++) { await p.keyboard.press('Tab'); seen.push(await p.evaluate(() => document.activeElement.getAttribute('aria-label') || document.activeElement.textContent.trim().slice(0, 20))); if (seen[seen.length - 1] === 'Viewport') break; }
    await p.keyboard.press('Enter'); await p.waitForTimeout(2500);
    res.keyboard = { tabs: seen, opened: await p.evaluate(() => location.hash), live: await p.evaluate(() => document.getElementById('vp-live').textContent), focusRing: await p.evaluate(() => getComputedStyle(document.activeElement).outlineStyle) };
    await p.screenshot({ path: `${out}/live-keyboard.png` }); await ctx.close(); }
  console.log(JSON.stringify(res, null, 1));
  await b.close();
})();
