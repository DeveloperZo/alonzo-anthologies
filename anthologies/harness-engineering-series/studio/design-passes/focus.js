// Keyboard audit: on each view, Tab through every stop; every interactive element must be reached and show a
// visible focus indicator (outline or box-shadow from :focus-visible). Usage: node design-passes/focus.js <out.json>
const path = require('path'), fs = require('fs'); process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(__dirname, '..', '.browsers');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); const out = {};
  for (const v of ['runs', 'bots', 'schedule', 'artifacts', 'repos', 'settings']) {
    await p.goto('http://127.0.0.1:4321/?v=' + v + '#' + v); await p.waitForLoadState('networkidle'); await p.waitForTimeout(500); // ?v= forces a fresh load
    const shown = await p.evaluate(() => document.querySelector('#app').dataset.view); if (shown !== v) { out[v] = { error: 'view shown: ' + shown }; continue; }
    const all = await p.evaluate(() => { const vis = (e) => e.checkVisibility() && e.getClientRects().length; let i = 0;
      return [...document.querySelectorAll('button,a[href],input,select,textarea,summary,[tabindex]:not([tabindex="-1"])')].filter((e) => vis(e) && !e.disabled && e.tabIndex >= 0 && !e.closest('[hidden]')).map((e) => (e.dataset.fx = 'f' + (i++))); });
    const reached = new Set(), noRing = [];
    for (let k = 0; k < all.length + 25; k++) {
      await p.keyboard.press('Tab');
      const r = await p.evaluate(() => { const e = document.activeElement; if (!e || !e.dataset.fx) return null; const s = getComputedStyle(e);
        const host = e.id === 'input' ? getComputedStyle(document.querySelector('#composer')) : null; // composer box is the ring
        const ring = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || (s.boxShadow && s.boxShadow !== 'none') || (host && host.boxShadow !== 'none');
        return { id: e.dataset.fx, ring, label: (e.getAttribute('aria-label') || e.textContent || e.placeholder || e.id || e.tagName).trim().slice(0, 30) }; });
      if (r) { reached.add(r.id); if (!r.ring) noRing.push(r.label); }
    }
    // inspector tabs use roving tabindex: only the selected tab is a Tab stop by design (arrows move)
    const missed = all.filter((x) => !reached.has(x));
    const missedLabels = await p.evaluate((ids) => ids.map((i) => { const e = document.querySelector(`[data-fx="${i}"]`); return (e.getAttribute('aria-label') || e.textContent || e.id || e.tagName).trim().slice(0, 30); }), missed);
    out[v] = { stops: all.length, reached: reached.size, missed: missedLabels, noVisibleRing: [...new Set(noRing)] };
  }
  await b.close(); fs.writeFileSync(process.argv[2] || 'focus.json', JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1));
})();
