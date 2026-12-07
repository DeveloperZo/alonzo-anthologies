// DOM evidence for the concept trivalidation: centre share of width, empty band in the run column, overlaps.
const path = require('path'); process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(__dirname, '..', '..', '.browsers');
const { chromium } = require('playwright');
const Q = { 'A-cockpit': ['.center', '.tl', '.comp'], 'B-lanes': ['.work .col:first-child', '.work .col:first-child .body', '.work .col:first-child .body>.card:last-child'], 'C-ledger': ['.ledger', '.col', '.comp'] };
(async () => {
  const b = await chromium.launch(); const out = {};
  for (const [n, [centre, flow, comp]] of Object.entries(Q)) {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    await p.goto('file:///' + path.join(__dirname, n + '.html').replace(/\\/g, '/'));
    out[n] = await p.evaluate(([centre, flow, comp]) => {
      const r = (s) => document.querySelector(s).getBoundingClientRect();
      const c = r(centre), f = document.querySelector(flow), k = r(comp);
      const kids = [...f.children].filter((e) => !e.matches(comp) && !e.classList.contains('sp') && !e.contains(document.querySelector(comp)));
      const lastBottom = Math.max(...kids.map((e) => e.getBoundingClientRect().bottom));
      const cx = c.left + c.width / 2;
      let overlap = null; const cmd = document.querySelector('.cmd');
      if (cmd) { const a = cmd.getBoundingClientRect(); overlap = [...document.querySelectorAll('.ev .card')].some((e) => { const q = e.getBoundingClientRect(); return q.right > a.left && q.top < a.bottom && q.bottom > a.top; }); }
      return { centreWidthShare: +(c.width / innerWidth).toFixed(2), centreMidX: Math.round(cx), emptyBandPx: Math.round(k.top - lastBottom), centreHeight: Math.round(c.height), statusOverlapsTimeline: overlap };
    }, [centre, flow, comp]);
    await p.close();
  }
  console.log(JSON.stringify(out, null, 1)); await b.close();
})();
