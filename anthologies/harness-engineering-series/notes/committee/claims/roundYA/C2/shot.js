// GET-only screenshots of LIVE Studio Factory floor. No clicks.
const S = 'F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
process.env.PLAYWRIGHT_BROWSERS_PATH = S + '/.browsers';
const { chromium } = require(S + '/node_modules/playwright');
const fs = require('fs');
const key = fs.readFileSync(process.env.USERPROFILE + '/.studio/secrets/studio-key-4321', 'utf8').trim();
const OUT = 'F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/notes/committee/claims/roundYA/C2/';
(async () => {
  const b = await chromium.launch();
  for (const [w, h] of [[1280, 800], [1600, 1000], [1024, 700]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h } });
    await ctx.addCookies([{ name: 'studio_k', value: key, domain: '127.0.0.1', path: '/' }]);
    const pg = await ctx.newPage(); const posts = [];
    pg.on('request', (r) => { if (r.method() !== 'GET') posts.push(r.method() + ' ' + r.url()); });
    await pg.goto('http://127.0.0.1:4321/factory.html#still', { waitUntil: 'load' });
    await pg.waitForTimeout(6000);
    const f = OUT + `Y4-factory-${w}x${h}.png`; await pg.screenshot({ path: f });
    console.log(new Date().toISOString(), w + 'x' + h, f, 'non-GET requests:', posts.length, 'url:', pg.url());
    await ctx.close();
  }
  await b.close();
})();
