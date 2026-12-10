const fs = require('fs'), os = require('os'), path = require('path');
const S = 'F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(S, '.browsers');
const { chromium } = require(S + '/node_modules/playwright');
const rd = (f) => fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', f), 'utf8').trim();
(async () => {
  const b = await chromium.launch(), c = await b.newContext(); await (await c.newPage()).goto(rd('studio-login-4321.url'));
  const out = {}; const day = new Date().toLocaleDateString('sv-SE');
  for (const u of ['/api/viewport/live', '/api/viewport/history/days', '/api/viewport/history/day?day=' + day, '/api/viewport/history/day?day=2026-12-08']) {
    const t = new Date().toISOString(); const r = await c.request.get('http://127.0.0.1:4321' + u); let j = null; try { j = await r.json(); } catch {}
    out[u] = { at: t, status: r.status(), stale: j && (j._stale || j.stale) || null, keys: j && Object.keys(j).slice(0, 14), tok: j && j.home && j.home.tokens, err: j && j.error };
  }
  const html = await (await c.request.get('http://127.0.0.1:4321/poc/layers.html')).text(); out.layers_has_resilient = /resilient\.js/.test(html);
  console.log(JSON.stringify(out, null, 1)); await b.close();
})();
