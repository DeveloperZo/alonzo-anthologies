// Drives the controls smoke.js does not: New run (button + N), Ctrl+K search, inspector tabs (click + arrows),
// artifact view/source, bot page, repo list, Escape. Read-only against data except nothing is written.
const path = require('path'); process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(__dirname, '..', '.browsers');
const { chromium } = require('playwright');
const res = []; const t = async (n, f) => { try { await f(); res.push('PASS ' + n); } catch (e) { res.push('FAIL ' + n + ' - ' + e.message.split('\n')[0]); } };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://127.0.0.1:4321/#runs'); await p.waitForLoadState('networkidle');
  await t('New run button shows the start state', async () => { await p.click('#btn-new'); await p.waitForSelector('.start [data-pick]', { timeout: 3000 }); });
  await t('picking a bot marks it checked', async () => { const id = await p.getAttribute('.start [data-pick]:nth-child(2)', 'data-pick'); await p.click(`[data-pick="${id}"]`); await p.waitForSelector(`[data-pick="${id}"][aria-checked=true]`, { timeout: 3000 }); });
  await t('resume card opens a run', async () => { await p.click('[data-resume]'); await p.waitForSelector('#stream .turn', { timeout: 4000 }); });
  await t('N key opens New run', async () => { await p.click('#stream'); await p.keyboard.press('n'); await p.waitForSelector('.start', { timeout: 3000 }); });
  await t('Ctrl+K focuses search and search returns hits', async () => { await p.keyboard.press('Control+k'); if (!(await p.evaluate(() => document.activeElement.id === 'q'))) throw new Error('not focused'); await p.keyboard.type('hello'); await p.waitForTimeout(700); if (!(await p.locator('#lbody [data-run]').count())) throw new Error('no hits for hello'); });
  await t('search hit opens its run', async () => { await p.click('#lbody [data-run]'); await p.waitForSelector('#stream .turn', { timeout: 4000 }); });
  for (const tab of ['approvals', 'memory', 'artifacts', 'changes']) await t('inspector tab ' + tab, async () => { await p.click(`.tabs [data-tab=${tab}]`); await p.waitForFunction((x) => document.querySelector(`.tabs [data-tab=${x}]`).getAttribute('aria-selected') === 'true' && document.querySelector('#tabbody').innerText.trim().length > 0, tab, { timeout: 3000 }); });
  await t('arrow keys move between inspector tabs', async () => { await p.focus('.tabs [data-tab=changes]'); await p.keyboard.press('ArrowRight'); if ((await p.evaluate(() => document.activeElement.dataset.tab)) !== 'approvals') throw new Error('focus did not move'); });
  await t('step disclosure opens the raw block', async () => { await p.click('#stream .step > summary'); await p.waitForSelector('#stream .step[open] .raw pre', { timeout: 2000 }); });
  await t('artifact page renders and Source toggles', async () => { await p.click('#rail [data-view=artifacts]'); await p.waitForSelector('#a-frame', { timeout: 4000 }); await p.click('#a-src'); await p.waitForFunction(() => document.querySelector('#a-pre').textContent.length > 0, null, { timeout: 3000 }); });
  await t('bot page shows form and memory', async () => { await p.click('#rail [data-view=bots]'); await p.waitForSelector('#bform #b-ins', { timeout: 3000 }); await p.waitForFunction(() => !/Loading/.test(document.querySelector('#b-mem').innerText), null, { timeout: 3000 }); });
  await t('bot page "New run with" opens start state with that bot', async () => { await p.click('#b-run'); await p.waitForSelector('.start [aria-checked=true]', { timeout: 3000 }); });
  await t('repos list loads', async () => { await p.click('#rail [data-view=repos]'); await p.waitForFunction(() => !/Loading/.test(document.querySelector('#lbody').innerText), null, { timeout: 8000 }); });
  await t('no JS errors', async () => { if (errs.length) throw new Error(errs[0]); });
  await b.close(); console.log(res.join('\n')); process.exitCode = res.some((x) => x.startsWith('FAIL')) ? 1 : 0;
})();
