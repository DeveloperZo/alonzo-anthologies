const fs = require('fs'), os = require('os'), path = require('path');
const S = 'F:\\Programming\\alonzo-anthologies\\anthologies\\harness-engineering-series\\studio';
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(S, '.browsers');
const { chromium } = require(path.join(S, 'node_modules', 'playwright'));
const login = fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', 'studio-login-4321.url'), 'utf8').trim();
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 390, height: 800 } });
  await c.route('**/*', (r) => r.request().method() === 'GET' ? r.continue() : r.abort());
  const p = await c.newPage(); await p.goto(login); await p.goto('about:blank'); await p.goto('http://127.0.0.1:4321/#bots'); await p.waitForSelector('.bv-card');
  await p.locator('.bv-card[data-id="builder"] h3').click(); await p.waitForSelector('.bv-tabs'); await p.click('[data-t=runs]'); await p.waitForTimeout(400);
  const m = () => p.evaluate(() => { const pg = document.querySelector('#page'); const cs = getComputedStyle(pg); return { docSW: document.documentElement.scrollWidth, pageSW: pg.scrollWidth, pageCW: pg.clientWidth, pageOverflowX: cs.overflowX }; });
  console.log('time', new Date().toISOString(), 'real runs tab', JSON.stringify(await m()));
  await p.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'width:900px;height:10px'; document.querySelector('.bv').appendChild(d); });
  console.log('CONTROL (900px div injected)', JSON.stringify(await m()));
  await p.evaluate(() => { document.querySelectorAll('.bv-table').forEach((t) => { t.style.display = 'table'; t.style.minWidth = '900px'; }); });
  console.log('CONTROL2 (table forced display:table 900px)', JSON.stringify(await m()));
  await b.close();
})();
