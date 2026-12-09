// Signed-in check that the Viewport tab shows only the scene and the replay controls (no lower panels).
// Usage: node qa/vp-panels.js <login-url-file> <out.png>   (signs in with the cookie, then opens #viewport like the user)
const fs = require('fs'), path = require('path');
process.env.PLAYWRIGHT_BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(__dirname, '..', '.browsers');
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
const [loginFile, outPng] = process.argv.slice(2);
(async () => {
  const login = fs.readFileSync(loginFile, 'utf8').trim(), base = new URL(login).origin, b = await chromium.launch();
  const c0 = await b.newContext(); await (await c0.newPage()).goto(login); const state = await c0.storageState(); await c0.close();
  const p = await (await b.newContext({ storageState: state, viewport: { width: 1440, height: 900 } })).newPage();
  await p.goto(base + '/#viewport'); await p.waitForTimeout(6000); await p.screenshot({ path: outPng, fullPage: true });
  const r = await p.evaluate(() => {
    const vis = (e) => !!(e && (e.offsetWidth || e.offsetHeight));
    const heads = [...document.querySelectorAll('.vp h2')].filter(vis).map((h) => h.innerText.trim());
    return { visibleHeadings: heads, lowerPanelsVisible: ['vp-recent', 'vp-totals', 'vp-svc', 'vp-alerts', 'vp-fac', 'vp-queue', 'vp-tl'].filter((id) => vis(document.getElementById(id))),
      sceneVisible: vis(document.getElementById('vp-stage')), replayVisible: vis(document.getElementById('vp-rp')), loginPage: /needs its login link/i.test(document.body.innerText), build: (document.getElementById('vp-build') || {}).innerText };
  });
  console.log(JSON.stringify(r)); await b.close();
})().catch((e) => { console.error('FAILED', e.message); process.exit(1); });
