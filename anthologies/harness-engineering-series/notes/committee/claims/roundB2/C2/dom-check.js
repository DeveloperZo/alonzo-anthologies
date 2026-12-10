// Read-only DOM check of live Studio Viewport (C8, XD, C4 controls). Key is read from the secrets file at run time; never printed or saved.
const fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/node_modules/playwright');
(async () => {
  const key = fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', 'studio-key-4321'), 'utf8').trim();
  const out = process.argv[2];
  const b = await chromium.launch({ executablePath: process.argv[3] });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addCookies([{ name: 'studio_k', value: key, url: 'http://127.0.0.1:4321' }]);
  const pg = await ctx.newPage(); const errs = []; pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('http://127.0.0.1:4321/#viewport'); await pg.waitForTimeout(4000);
  const r = await pg.evaluate(() => {
    const vis = (e) => { const s = getComputedStyle(e), b = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && b.width > 0 && b.height > 0 && !e.closest('[hidden]'); };
    const root = document.querySelector('#view-viewport, [data-view-pane="viewport"], .vp') || document.body;
    const ids = [...document.querySelectorAll('[id^="vp-"],[id^="rp-"]')].map((e) => ({ id: e.id, tag: e.tagName, vis: vis(e), text: (e.innerText || '').slice(0, 80) }));
    const slotEls = [...document.querySelectorAll('[class*="slot"],[data-slot]')].filter(vis).map((e) => e.className + '|' + (e.dataset.slot || '') + '|' + (e.innerText || '').slice(0, 30).replace(/\n/g, ' '));
    const heads = [...document.querySelectorAll('.vp h2,.vp h3,#view-viewport h2,#view-viewport h3,[id^="vp-"] h3')].filter(vis).map((e) => e.innerText);
    return { hash: location.hash, ids, slotEls, heads, build: (document.querySelector('#vp-build') || {}).innerText, live: (document.querySelector('#vp-live') || {}).innerText, controls: [...document.querySelectorAll('input[type=range],button,input')].filter(vis).map((e) => (e.tagName + ':' + (e.getAttribute('aria-label') || e.innerText || e.type || e.id)).slice(0, 40)) };
  });
  fs.writeFileSync(out + '.json', JSON.stringify({ at: new Date().toISOString(), errs, ...r }, null, 1));
  await pg.screenshot({ path: out + '.png', fullPage: true });
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
