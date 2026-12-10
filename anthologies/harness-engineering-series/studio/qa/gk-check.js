const { chromium } = require('playwright');
(async () => {
  const k = require('fs').readFileSync(process.env.USERPROFILE + '/.studio/secrets/studio-key-4321','utf8').trim();
  const b = await chromium.launch({ channel: 'msedge' }).catch(() => chromium.launch());
  const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
  await c.addCookies([{ name: 'studio_k', value: k, domain: '127.0.0.1', path: '/' }]);
  const p = await c.newPage(); const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push(String(e)));
  await p.goto('http://127.0.0.1:4321/'); await p.waitForTimeout(5000);
  await p.screenshot({ path: process.argv[2] + '\\gk-landing.png' });
  console.log('url', p.url(), 'errors', JSON.stringify(errs));
  await b.close();
})();
