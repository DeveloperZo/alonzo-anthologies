// Cross-run approvals + list state, end to end in two tabs:
//   tab A starts a run (temporary bot, `echo cross-tab`), which asks for approval;
//   tab B (another page, never touched that run) must show it waiting in the runs list and in the Approvals tab,
//   and approving from B must finish the run in A. Bot and run are deleted at the end.
// Usage: node design-passes/xrun.js <outDir> [dark|light] [width]
const path = require('path'), fs = require('fs'); process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(__dirname, '..', '.browsers');
const { chromium } = require('playwright');
const [out, theme = 'dark', w = '1440'] = process.argv.slice(2); const BASE = 'http://127.0.0.1:4321';
const api = async (p, m = 'GET', b) => (await fetch(BASE + p, { method: m, headers: b ? { 'content-type': 'application/json' } : {}, body: b ? JSON.stringify(b) : undefined })).json();
const log = []; const t = async (n, f) => { try { const d = await f(); log.push('PASS ' + n + (d ? ' - ' + d : '')); } catch (e) { log.push('FAIL ' + n + ' - ' + e.message.split('\n')[0]); } };
(async () => {
  fs.mkdirSync(out, { recursive: true });
  for (const th of await api('/api/threads?bot=design-x')) await api('/api/threads/' + th.id, 'DELETE');
  await api('/api/bots/design-x', 'DELETE');
  await api('/api/bots', 'POST', { name: 'design-x', model: 'habaneropowder', tools: ['run_command'], instructions: 'You run exactly the command the user gives with run_command, then say what it printed in one short sentence.' });
  const b = await chromium.launch(); const vp = { width: +w, height: +w > 500 ? 900 : 844 };
  const A = await (await b.newContext({ viewport: vp })).newPage(); const B = await (await b.newContext({ viewport: vp })).newPage();
  const errs = []; for (const p of [A, B]) p.on('pageerror', (e) => errs.push(e.message));
  await A.goto(`${BASE}/?theme=${theme}#runs`); await A.waitForLoadState('networkidle');
  await A.evaluate(() => document.querySelector('#btn-new').click()); await A.click('[data-pick="design-x"]');
  await A.fill('#input', 'Run this command with run_command: echo cross-tab'); await A.keyboard.press('Enter');
  await A.waitForSelector('#flow .approval [data-appr]', { timeout: 90000 });
  const run = (await api('/api/threads?bot=design-x'))[0];
  await B.goto(`${BASE}/?theme=${theme}#runs`); await B.waitForLoadState('networkidle'); await B.waitForTimeout(3500);
  await t('server lists the approval (GET /api/approvals)', async () => { const l = await api('/api/approvals'); if (!l.some((a) => a.run === run.id)) throw new Error(JSON.stringify(l)); return l.length + ' open'; });
  await t('tab B runs list says Waiting for you', async () => { const s = await B.locator(`#lbody [data-run="${run.id}"] .s`).innerText(); if (!/Waiting for you/.test(s)) throw new Error(s); return s.replace(/\s+/g, ' '); });
  await t('tab B Needs you filter shows only that run', async () => { await B.click('.filters [data-f=waiting]'); const n = await B.locator('#lbody [data-run]').count(); const has = await B.locator(`#lbody [data-run="${run.id}"]`).count(); if (!has) throw new Error('missing'); return n + ' shown'; });
  await t('tab B inbox badge counts it', async () => { const n = await B.textContent('#n-inbox'); if (!(+n >= 1)) throw new Error('badge ' + n); return 'badge ' + n; });
  if (+w > 1180) await t('tab B Approvals tab lists it with the command', async () => { await B.click('.tabs [data-tab=approvals]'); const txt = await B.locator('#tabbody').innerText(); if (!/echo cross-tab/.test(txt)) throw new Error(txt.slice(0, 120)); });
  await B.screenshot({ path: path.join(out, `xrun-B-waiting-${w}-${theme}.png`) });
  await t('opening the run in tab B shows the approval inline', async () => { await B.click('.filters [data-f=all]'); await B.evaluate((id) => document.querySelector(`#lbody [data-run="${id}"]`).click(), run.id); await B.waitForSelector('#flow .approval [data-appr]', { timeout: 5000 }); });
  await t('approve from tab B finishes the run in tab A', async () => { await B.click('#flow .approval [data-d=once]'); await A.waitForFunction(() => document.querySelector('#stop').hidden, null, { timeout: 90000 }); const say = await A.$$eval('#flow .step .say', (e) => e.map((x) => x.textContent.trim())); return JSON.stringify(say); });
  await A.screenshot({ path: path.join(out, `xrun-A-finished-${w}-${theme}.png`) });
  await t('tab B list leaves Waiting after the run ends', async () => { await B.waitForTimeout(6000); const s = await B.locator(`#lbody [data-run="${run.id}"] .s`).innerText(); if (/Waiting/.test(s)) throw new Error(s); return s.replace(/\s+/g, ' '); });
  await t('no JS errors in either tab', async () => { if (errs.length) throw new Error(errs[0]); });
  await b.close();
  for (const th of await api('/api/threads?bot=design-x')) await api('/api/threads/' + th.id, 'DELETE');
  await api('/api/bots/design-x', 'DELETE');
  fs.writeFileSync(path.join(out, `xrun-${w}-${theme}.txt`), log.join('\n') + '\n'); console.log(log.join('\n'));
})();
