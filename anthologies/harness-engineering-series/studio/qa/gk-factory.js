const { chromium } = require('playwright');
(async () => {
  const k = require('fs').readFileSync(process.env.USERPROFILE + '/.studio/secrets/studio-key-4321','utf8').trim();
  const b = await chromium.launch({ channel: 'msedge' }).catch(() => chromium.launch());
  const c = await b.newContext({ viewport: { width: 1600, height: 1000 } });
  await c.addCookies([{ name: 'studio_k', value: k, domain: '127.0.0.1', path: '/' }]);
  const p = await c.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(String(e)));
  await p.goto('http://127.0.0.1:4321/#factory'); await p.waitForTimeout(6000);
  await p.screenshot({ path: process.argv[2] });
  console.log('errors', JSON.stringify(errs));
  await b.close();
})();
