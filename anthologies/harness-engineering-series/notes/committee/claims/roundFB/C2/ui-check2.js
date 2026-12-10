const path = require('path');
const S = 'F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/';
const { chromium } = require(S + 'node_modules/playwright');
const { studioAuth } = require(S + 'qa/auth.js');
const base = 'http://127.0.0.1:4321', A = studioAuth(base);
(async () => {
  const b = await chromium.launch({ channel: 'msedge' }); const ctx = await b.newContext({ viewport: { width: 1600, height: 1000 } }); const p = await ctx.newPage(); const posts = [];
  p.on('request', (r) => { if (r.method() !== 'GET') posts.push(r.method() + ' ' + r.url()); });
  await A.login(p, '/factory.html#still'); await p.waitForTimeout(3000);
  const R = {};
  // counts at a replay time vs events: pick T = finish of line 20 of M-MONO (index 19), read story state via page's own storyAt if exposed
  const evs = await p.evaluate(async () => { const j = await (await fetch('/api/factory/stories')).json(); return j.stories.find((s) => s.id === 'M-MONO-016-s1').ev.map((e) => [e.step, e.r, e.t1]); });
  const Tcut = evs[19][2]; const expect = {}; for (const e of evs.filter((e) => e[2] <= Tcut)) { const k = e[0] + ':' + e[1]; expect[k] = (expect[k] || 0) + 1; }
  R.expect_exec = { pass: expect['execute:pass'] || 0, fail: expect['execute:fail'] || 0 };
  await p.evaluate((t) => { M.play = false; M.T = t; }, Tcut); await p.waitForTimeout(800);
  R.clock = await p.$eval('#clock', (e) => e.textContent); R.plw = await p.$eval('#plw', (e) => e.textContent);
  await p.screenshot({ path: path.join(__dirname, 'ui', 'w11-mid.png') });
  // natural end at 1 h/s
  await p.evaluate(() => { M.T = Infinity; }); await p.click('#spd button:nth-child(3)'); await p.click('#p-play'); const t0 = Date.now(); R.states = [];
  for (let i = 0; i < 60; i++) { await p.waitForTimeout(1000); const s = await p.evaluate(() => [document.querySelector('#plw').textContent, document.querySelector('#clock').textContent]); R.states.push(s.join('|')); if (s[0] === 'STOPPED') { R.landedAfterMs = Date.now() - t0; break; } }
  R.states = R.states.filter((x, i, a) => i === 0 || i === a.length - 1 || i % 5 === 0);
  R.posts = posts; console.log(JSON.stringify(R, null, 1)); await b.close();
})().catch((e) => { console.log('ERR', e.message); process.exit(1); });
