// Screenshot tool for design passes. Usage:
//   node design-passes/shoot.js studio <outDir> [tag]   -> every Studio screen, 1440+390, dark+light
//   node design-passes/shoot.js crew   <outDir>         -> Kiro Crew dashboard (read only) 1440+390 dark+light
//   node design-passes/shoot.js url <url> <png> [w] [h] [theme]
const path = require('path'), fs = require('fs');
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(__dirname, '..', '.browsers');
const { chromium } = require('playwright');
const [mode, out, tag] = process.argv.slice(2);
const SIZES = [[1440, 900, 'w1440'], [390, 844, 'w390']];
const SCREENS = ['sessions', 'bots', 'schedule', 'artifacts', 'projects', 'settings', 'discover'];
(async () => {
  const b = await chromium.launch();
  if (mode === 'url') {
    const [, , , url, png, w = 1440, h = 900, theme = 'dark'] = process.argv;
    const c = await b.newContext({ viewport: { width: +w, height: +h }, colorScheme: theme });
    const p = await c.newPage(); await p.goto(url); await p.waitForTimeout(1200); await p.screenshot({ path: png }); await b.close(); return;
  }
  fs.mkdirSync(out, { recursive: true });
  for (const theme of ['dark', 'light']) for (const [w, h, wn] of SIZES) {
    const c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: theme });
    const p = await c.newPage();
    if (mode === 'crew') {
      await p.addInitScript((t) => { try { localStorage.setItem('theme', t); localStorage.setItem('mc-theme', t); } catch {} }, theme);
      await p.goto('http://127.0.0.1:5476/'); await p.waitForTimeout(2500);
      await p.screenshot({ path: path.join(out, `crew-home-${wn}-${theme}.png`) });
    } else {
      await p.goto('http://127.0.0.1:4321/?theme=' + theme); await p.waitForTimeout(1200); // ?theme= is a per-tab override, never saved
      for (const v of SCREENS) {
        await p.evaluate((v) => (window.setView ? window.setView(v) : document.querySelector(`[data-view="${v}"]`).click()), v);
        await p.waitForTimeout(500);
        await p.screenshot({ path: path.join(out, `${v}-${wn}-${theme}.png`) });
      }
    }
    await c.close();
  }
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
