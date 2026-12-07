// Live-run evidence: drive a real run in the UI, screenshot thinking, the approval card, and the finished run.
// Uses a temporary bot "design-live" whose only tool is run_command and asks it to run `echo hello-studio`
// (harmless, writes nothing). Bot and run are deleted at the end. Usage: node design-passes/live.js <outDir> [dark|light] [width]
const path = require('path'), fs = require('fs'); process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(__dirname, '..', '.browsers');
const { chromium } = require('playwright');
const [out, theme = 'dark', w = '1440'] = process.argv.slice(2); const BASE = 'http://127.0.0.1:4321';
const api = async (p, m = 'GET', b) => (await fetch(BASE + p, { method: m, headers: b ? { 'content-type': 'application/json' } : {}, body: b ? JSON.stringify(b) : undefined })).json();
(async () => {
  fs.mkdirSync(out, { recursive: true }); const log = [];
  for (const t of await api('/api/threads?bot=design-live')) await api('/api/threads/' + t.id, 'DELETE');
  await api('/api/bots/design-live', 'DELETE');
  await api('/api/bots', 'POST', { name: 'design-live', model: 'habaneropowder', tools: ['run_command'], instructions: 'You run exactly the command the user gives with run_command, then say what it printed in one short sentence.' });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +w > 500 ? 900 : 844 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`${BASE}/?theme=${theme}#runs`); await p.waitForLoadState('networkidle');
  await p.evaluate(() => document.querySelector('#btn-new') ? document.querySelector('#btn-new').click() : null);
  if (+w <= 760) await p.evaluate(() => { const s = window; }); // list is a drawer at 390; start state is in the centre
  await p.click('[data-pick="design-live"]');
  await p.fill('#input', process.env.LIVE_PROMPT || 'Run this command with run_command: echo hello-studio');
  await p.keyboard.press('Enter');
  await p.waitForSelector('.thinking[role=status], .step.live', { timeout: 20000 }).then(() => log.push('thinking/live step shown')).catch(() => log.push('no thinking state seen'));
  await p.screenshot({ path: path.join(out, `live-1-working-${w}-${theme}.png`) });
  const appr = await p.waitForSelector('#stream .approval [data-appr]', { timeout: 90000 }).then(() => true).catch(() => false);
  log.push('approval card: ' + appr);
  if (appr) {
    log.push('stop visible while waiting: ' + await p.isVisible('#stop'));
    log.push('send disabled while running: ' + await p.isDisabled('#send'));
    log.push('focus on Approve once: ' + await p.evaluate(() => document.activeElement && document.activeElement.textContent.trim()));
    log.push('inbox badge: ' + await p.textContent('#n-inbox'));
    await p.screenshot({ path: path.join(out, `live-2-approval-${w}-${theme}.png`) });
    await p.click('#stream .approval [data-d=once]');
    for (let k = 0; k < 6; k++) { const more = await p.waitForSelector('#stream .approval [data-appr] [data-d=once]', { timeout: 20000 }).catch(() => null); if (!more) break; await p.locator('#stream .approval [data-appr] [data-d=once]').first().click({ timeout: 5000 }).catch(() => {}); }
  }
  await p.waitForFunction(() => document.querySelector('#stop').hidden, null, { timeout: 120000 }).catch(() => log.push('run did not finish in 120s'));
  await p.waitForTimeout(600);
  log.push('gap below content after run: ' + await p.evaluate(() => { const c = document.querySelector('#stream .col'), m = document.querySelector('#composer'); return Math.round(m.getBoundingClientRect().top - c.getBoundingClientRect().bottom); }));
  log.push('step sentences: ' + JSON.stringify(await p.$$eval('#stream .step .say', (e) => e.map((x) => x.textContent.trim()))));
  log.push('step outcomes: ' + JSON.stringify(await p.$$eval('#stream .step .out', (e) => e.map((x) => x.textContent.trim()))));
  log.push('strip: ' + (await p.textContent('#strip')).replace(/\s+/g, ' ').trim());
  log.push('header: ' + (await p.textContent('#runhead .meta')).replace(/\s+/g, ' ').trim());
  await p.screenshot({ path: path.join(out, `live-3-finished-${w}-${theme}.png`) });
  const runId = await p.evaluate(() => sessionStorage.getItem('studio.run')) || (await api('/api/threads?bot=design-live'))[0]?.id;
  log.push('js errors: ' + errs.length + (errs[0] ? ' ' + errs[0] : ''));
  await b.close();
  for (const t of await api('/api/threads?bot=design-live')) await api('/api/threads/' + t.id, 'DELETE');
  await api('/api/bots/design-live', 'DELETE');
  fs.writeFileSync(path.join(out, `live-${w}-${theme}.txt`), log.join('\n') + '\n'); console.log(log.join('\n'));
})();
