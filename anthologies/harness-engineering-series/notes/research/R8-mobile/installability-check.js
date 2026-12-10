// Read-only: ask Chromium whether a page is installable (CDP Page.getInstallabilityErrors) and list manifest + SW state. No login, no writes.
const S = 'F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
process.env.PLAYWRIGHT_BROWSERS_PATH = S + '/.browsers';
const { chromium } = require(S + '/node_modules/playwright');
(async () => {
  const url = process.argv[2];
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  if (process.env.COOKIE) await ctx.addCookies([{ name: 'studio_k', value: process.env.COOKIE, domain: new URL(url).hostname, path: '/' }]);
  const pg = await ctx.newPage();
  const cdp = await ctx.newCDPSession(pg);
  await pg.goto(url, { waitUntil: 'load' }); await pg.waitForTimeout(3500);
  const errs = await cdp.send('Page.getInstallabilityErrors');
  const man = await cdp.send('Page.getAppManifest');
  const sw = await pg.evaluate(async () => { const r = await navigator.serviceWorker.getRegistrations(); return r.map((x) => ({ scope: x.scope, active: !!x.active })); });
  const lay = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, title: document.title }));
  console.log(JSON.stringify({ url, installabilityErrors: errs.installabilityErrors, manifestUrl: man.url, manifestErrors: (man.errors || []).length, serviceWorkers: sw, layout: lay }, null, 1));
  if (process.argv[3]) await pg.screenshot({ path: process.argv[3] });
  await b.close();
})();
