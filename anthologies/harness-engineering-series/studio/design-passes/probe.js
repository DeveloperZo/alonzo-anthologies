// Pass evidence: screenshot every view at 1440x900 and 390x844 in dark and light (?theme= preview, not saved),
// collect JS errors, and run DOM checks used by GAPS.md trivalidation.
// Usage: node design-passes/probe.js <outDir>
const path = require('path'), fs = require('fs'), crypto = require('crypto');
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(__dirname, '..', '.browsers');
const { chromium } = require('playwright');
const OUT = path.resolve(process.argv[2] || path.join(__dirname, 'pass-x'));
const VIEWS = ['runs', 'bots', 'schedule', 'artifacts', 'repos', 'settings'];
const RUN = process.env.PROBE_RUN || 'c3dfc4c728'; // the baseline run: "Write a file named hello.txt"
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch(); const report = { errors: [], shots: {}, dom: {} };
  for (const theme of ['dark', 'light']) for (const [w, h] of [[1440, 900], [390, 844]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h } }); const p = await ctx.newPage();
    p.on('pageerror', (e) => report.errors.push(`${theme}/${w}: ${e.message}`)); p.on('console', (m) => m.type() === 'error' && report.errors.push(`${theme}/${w}: ${m.text()}`));
    await p.addInitScript((r) => { try { sessionStorage.setItem('studio.run', r); } catch { /* sandboxed artifact frame */ } }, RUN);
    await p.goto(`http://127.0.0.1:4321/?theme=${theme}#runs`); await p.waitForLoadState('networkidle'); await p.waitForTimeout(500);
    for (const v of VIEWS) {
      if (v !== 'runs') { await p.evaluate((v) => { const el = document.querySelector(`#rail [data-view=${v}]`); el && el.click(); }, v); await p.waitForTimeout(700); }
      const f = path.join(OUT, `${v}-${w}-${theme}.png`); await p.screenshot({ path: f });
      report.shots[path.basename(f)] = crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 10);
      if (v === 'runs') report.dom[`runs-${w}-${theme}`] = await p.evaluate(() => {
        const vis = (e) => !!e && e.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: true }) && e.getClientRects().length > 0;
        const r = (s) => { const e = document.querySelector(s); return e && vis(e) ? e.getBoundingClientRect() : null; };
        const st = r('#stream'), col = document.querySelector('#stream .col'), cmp = r('#composer');
        // largest empty vertical band inside the stream: between content bottom and composer, when content is shorter than the stream
        const contentBottom = col ? col.getBoundingClientRect().bottom : st ? st.top : 0;
        const colTop = col ? col.getBoundingClientRect().top : 0;
        return {
          rawJsonVisible: [...document.querySelectorAll('#stream pre')].some((x) => vis(x) && /"sha256"|"ok":\s*true|\{\s*"path"/.test(x.textContent)),
          hashVisible: vis(document.body) && /[0-9a-f]{40,}/.test([...document.querySelectorAll('#stream')].map((x) => x.innerText).join(' ')),
          stepSentences: [...document.querySelectorAll('#stream .step > summary .say')].filter(vis).map((x) => x.textContent.trim()),
          stepOutcomes: [...document.querySelectorAll('#stream .step > summary .out')].filter(vis).map((x) => x.textContent.trim()),
          ideLinks: [...document.querySelectorAll('#stream a.ide')].filter(vis).map((x) => x.getAttribute('href')),
          composerVisible: !!cmp && cmp.bottom <= innerHeight && cmp.top >= 0, composerTop: cmp && Math.round(cmp.top),
          sendVisible: vis(document.querySelector('#send')), stopHiddenIdle: !vis(document.querySelector('#stop')),
          composerShowsBot: (document.querySelector('#cbot') || {}).textContent || '', modelPick: vis(document.querySelector('#model-pick')),
          // empty space at the bottom of the run column: stream bottom minus the lowest thing drawn in it
          emptyBottom: st ? Math.round(st.bottom - Math.max(...['#dock', '#around'].map((s) => { const e = document.querySelector(s); return e && e.children.length && vis(e) ? e.getBoundingClientRect().bottom : 0; }))) : null,
          aroundCards: document.querySelectorAll('#around [data-around]').length,
          gapAboveContent: col ? Math.round(colTop - st.top) : null, gapBelowContent: cmp && col ? Math.round(cmp.top - contentBottom) : null,
          runheadText: (document.querySelector('#runhead') || {}).innerText || '',
          speakers: [...document.querySelectorAll('#stream .turn')].map((t) => ({ av: !!t.querySelector('.av'), name: (t.querySelector('.who b') || {}).textContent, time: !!t.querySelector('.who time') })),
          proseMaxWidthPx: (() => { const x = document.querySelector('#stream .prose'); return x ? Math.round(x.getBoundingClientRect().width) : null; })(),
          emojiInChrome: /\p{Extended_Pictographic}/u.test([...document.querySelectorAll('#rail,#runhead,#list,#strip,#composer')].map((x) => x.innerText).join(' ')),
          emptyMeter: [...document.querySelectorAll('[role=meter]')].some((m) => vis(m) && m.getAttribute('aria-valuenow') === null),
          regions: Object.fromEntries(['#rail', '#list', '#center', '#insp', '#strip'].map((s) => { const x = r(s); return [s, x ? [Math.round(x.left), Math.round(x.width)] : null]; })),
          hScroll: document.documentElement.scrollWidth > innerWidth,
          whiteInDark: document.documentElement.dataset.theme === 'dark' && [...document.querySelectorAll('body *')].some((e) => vis(e) && e.tagName !== 'IFRAME' && /rgb\(255, 255, 255\)/.test(getComputedStyle(e).backgroundColor) && e.getBoundingClientRect().width > 200),
          railWidth: r('#rail') && Math.round(r('#rail').width), railHeight: r('#rail') && Math.round(r('#rail').height),
          dataJobs: [...new Set([...document.querySelectorAll('[data-job]')].filter(vis).map((x) => x.dataset.job))].sort(),
        };
      });
    }
    await ctx.close();
  }
  await b.close();
  fs.writeFileSync(path.join(OUT, 'probe.json'), JSON.stringify(report, null, 1));
  console.log(JSON.stringify({ errors: report.errors.slice(0, 6), dom: report.dom }, null, 1));
})();
