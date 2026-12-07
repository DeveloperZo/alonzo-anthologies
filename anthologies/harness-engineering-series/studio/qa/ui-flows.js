// Real-browser end-to-end flows through the UI. Usage: node qa/ui-flows.js   (prints PASS/FAIL per step, screenshots on fail to qa/runs/<ts>/)
// Creates bot "qa-ui" and removes it, its threads, and qa-smoke-tmp/ at the end.
const path = require('path'), fs = require('fs');
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(__dirname, '..', '.browsers');
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
const BASE = process.env.STUDIO_URL || 'http://127.0.0.1:4321';
const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const out = path.join(__dirname, 'runs', ts + '-ui'); fs.mkdirSync(out, { recursive: true });
const AUTH = require('./auth').studioAuth(BASE); // per-boot Studio key, read by this test process only (see qa/auth.js)
const j = async (p, m = 'GET', b) => { const r = await fetch(BASE + p, { method: m, headers: { ...AUTH.headers(), ...(b ? { 'content-type': 'application/json' } : {}) }, body: b ? JSON.stringify(b) : undefined }); try { return await r.json(); } catch { return null; } };
let fails = 0, root = '';
(async () => {
  root = (await j('/api/health')).root; const origSettings = await j('/api/settings');
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, recordHar: { path: path.join(out, 'ui-flows.har') } });
  await ctx.route('**/livereload.js', r => r.abort()); // authors touch public/ while QA runs; a reload would flake the test
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => m.type() === 'error' && !/ERR_FAILED/.test(m.text()) && errs.push(m.text()));
  pg.on('dialog', d => d.accept());
  await AUTH.login(pg); // the user's login link; the key is scrubbed from the HAR at the end
  const step = async (name, fn) => { try { const d = await fn(); console.log('PASS ' + name + (d ? ' - ' + d : '')); } catch (e) { fails++; console.log('FAIL ' + name + ' - ' + e.message.split('\n')[0]); await pg.screenshot({ path: path.join(out, name.replace(/\W+/g, '_') + '.png') }).catch(() => {}); } };
  const ok = (c, m) => { if (!c) throw new Error(m); };
  await j('/api/bots/qa-ui', 'DELETE');
  await pg.goto(BASE + '/#bots'); await pg.waitForLoadState('networkidle');
  await step('UI create bot', async () => {
    await pg.locator('#btn-newbot').click(); await pg.fill('#b-name', 'qa-ui');
    await pg.locator('button:has-text("Create bot")').click(); await pg.waitForFunction(async () => (await (await fetch('/api/bots')).json()).some(x => x.id === 'qa-ui'), null, { timeout: 5000 });
  });
  await step('UI edit bot (instructions + write_file tool) persists', async () => {
    await pg.fill('#b-ins', 'You are a QA bot. When asked, use tools. Keep replies to one sentence.');
    for (const tn of ['write_file', 'run_command']) { const cb = pg.locator('input[type=checkbox][value=' + tn + ']').first(); if (!(await cb.isChecked())) await cb.check(); }
    await pg.locator('button:has-text("Save bot")').click();
    await pg.waitForFunction(async () => { const b = await (await fetch('/api/bots/qa-ui')).json(); return /QA bot/.test(b.instructions) && b.tools.includes('write_file') && b.tools.includes('run_command'); }, null, { timeout: 5000 }).catch(() => { throw new Error('edit not saved to bots/qa-ui.json'); });
  });
  await step('UI new run with bot, chat streams a reply', async () => {
    await pg.locator('#b-run').click(); await pg.waitForSelector('#input'); await pg.fill('#input', 'Reply with exactly one word: pong'); await pg.locator('#send').click();
    await pg.waitForFunction(() => /pong/i.test(document.querySelector('#stream').innerText.split('pong').slice(1).join('pong')) || document.querySelectorAll('#stream *').length > 6, null, { timeout: 90000 });
    await pg.waitForFunction(() => document.querySelector('#stop').hidden && !/Running/.test(document.querySelector('#runhead').innerText), null, { timeout: 150000 });
    await pg.screenshot({ path: path.join(out, 'chat-done.png') });
  });
  const rel = 'qa-smoke-tmp/ui-' + Date.now() + '.txt';
  await step('UI approval card -> Approve once -> file on disk', async () => {
    for (let a = 0; a < 2 && !fs.existsSync(path.join(root, rel)); a++) {
      await pg.fill('#input', `Use the write_file tool now. path: ${rel}  content: uiqa`); await pg.locator('#send').click();
      await pg.waitForSelector('.approval [data-d=once]', { timeout: 90000 }).catch(() => { throw new Error('no approval card appeared in the UI'); });
      await pg.screenshot({ path: path.join(out, 'approval-card.png') });
      await pg.waitForFunction(() => (document.querySelector('#n-appr') || {}).innerText, null, { timeout: 3000 }).catch(() => {}); const badge = await pg.locator('#n-appr').innerText().catch(() => ''); console.log(badge.trim() !== '' ? 'INFO approvals tab badge ok' : 'FINDING approvals tab badge (#n-appr) empty while an approval is pending');
      await pg.locator('.approval [data-d=once]').first().click();
      await pg.waitForFunction(() => document.querySelector('#stop').hidden && !/Running/.test(document.querySelector('#runhead').innerText), null, { timeout: 90000 });
    }
    ok(fs.existsSync(path.join(root, rel)), 'file missing on disk: ' + rel);
  });
  await step('UI Changes tab lists the written file', async () => {
    await pg.locator('[data-tab=changes]').click(); await pg.waitForTimeout(300); const t = await pg.locator('#tabbody').innerText(); ok(/ui-\d+\.txt|qa-smoke-tmp/.test(t), 'Changes tab does not mention the file: ' + t.slice(0, 80));
  });
  await step('UI IDE link href is vscode://file/... (not launched)', async () => {
    const hrefs = await pg.evaluate(() => [...document.querySelectorAll('a[href^="vscode://"],a[href^="kiro://"]')].map(a => a.href)); ok(hrefs.length > 0, 'no IDE link anywhere on the run page'); ok(/^vscode:\/\/file\/[A-Za-z]:\//.test(hrefs[0]), 'bad href ' + hrefs[0]);
  });
  await step('UI denied command shows as denied', async () => {
    await pg.fill('#input', 'Use run_command to run exactly: git push'); await pg.locator('#send').click();
    await pg.waitForFunction(() => /denied|blocked|deny list/i.test(document.querySelector('#stream').innerText) || !!document.querySelector('.approval'), null, { timeout: 90000 });
    if (await pg.locator('.approval [data-d=reject]').count()) { await pg.locator('.approval [data-d=reject]').first().click(); }
    await pg.waitForFunction(() => document.querySelector('#stop').hidden && !/Running/.test(document.querySelector('#runhead').innerText), null, { timeout: 150000 });
  });
  await step('UI Stop mid-run: Stop shows while running, click ends it', async () => {
    await pg.goto(BASE + '/#bots'); await pg.waitForLoadState('networkidle'); await pg.locator('.li[data-bot=qa-ui]').click(); await pg.locator('#b-run').click(); await pg.waitForSelector('#input');
    await pg.fill('#input', 'Write a 500-word story about a lighthouse keeper.'); await pg.locator('#send').click();
    await pg.waitForSelector('#stop:not([hidden])', { timeout: 15000 }); await pg.locator('#stop').click();
    await pg.waitForSelector('#stop[hidden]', { state: 'attached', timeout: 15000 }); ok(await pg.locator('#send').isVisible(), 'Send not back after Stop'); const chip = (await pg.locator('#runhead').innerText()); console.log('INFO header after Stop: ' + chip.replace(/\\s+/g, ' ').slice(0, 80)); ok(/Stopped/i.test(chip), 'run header does not say Stopped after user Stop: ' + chip.replace(/\\s+/g, ' ').slice(0, 80));
  });
  await step('UI model switch on a run sends PUT /api/threads', async () => {
    const opts = await pg.locator('#model-pick option').allInnerTexts(); ok(opts.length > 1, 'only ' + opts.length + ' model option(s)');
    const curM = await pg.inputValue('#model-pick'); const other = opts.find(o => o.trim() !== curM) || opts[1];
    await Promise.all([pg.waitForRequest(r => r.method() === 'PUT' && /\/api\/threads\//.test(r.url()), { timeout: 5000 }), pg.selectOption('#model-pick', other)]);
    await pg.selectOption('#model-pick', curM);
  });
  await step('UI session search finds the run', async () => {
    const s = pg.locator('input[type=search], #search, #lsearch, input[placeholder*="earch"]').first(); ok(await s.count(), 'no search box'); await s.fill('lighthouse'); await pg.waitForTimeout(800);
    ok(/lighthouse/i.test(await pg.locator('#lbody').innerText()), 'no hit for "lighthouse" in list');
  });
  await step('UI Schedule: add, Run now creates a run with a reply, delete', async () => {
    await pg.locator('#rail [data-view=schedule]').click(); await pg.waitForSelector('#sform'); await pg.selectOption('#sc-bot', 'qa-ui'); await pg.fill('#sc-prompt', 'Reply with the word ok'); await pg.fill('#sc-min', '600'); await pg.check('#sc-once');
    await pg.locator('#sform button[type=submit]').click(); await pg.waitForFunction(async () => (await (await fetch('/api/schedule')).json()).some(x => x.bot === 'qa-ui'), null, { timeout: 5000 }); const mine = (await j('/api/schedule')).find(x => x.bot === 'qa-ui').id; await pg.waitForSelector('[data-run="' + mine + '"]', { timeout: 5000 });
    const before = (await j('/api/threads')).filter(t => t.bot === 'qa-ui').length;
    await pg.locator('[data-run="' + mine + '"]').click();
    await pg.waitForFunction(async () => { const s = await (await fetch('/api/schedule')).json(); return s.some(x => x.bot === 'qa-ui' && x.lastThread); }, null, { timeout: 90000 }).catch(() => { throw new Error('Run now: schedule item never got lastThread'); });
    await pg.waitForFunction((id) => { const b = document.querySelector('[data-run="' + id + '"]'); return !b || (!b.disabled && b.textContent.trim() === 'Run now'); }, mine, { timeout: 15000 }).catch(() => { throw new Error('Run now button stuck on "Running." after the run finished'); });
    const it = (await j('/api/schedule')).find(x => x.bot === 'qa-ui'); const th = await j('/api/threads/' + it.lastThread);
    ok(th.messages.some(m => m.role === 'assistant' && m.content), 'scheduled thread has no assistant reply'); ok(!it.lastError, 'lastError: ' + it.lastError);
    await pg.screenshot({ path: path.join(out, 'schedule.png') });
    await pg.locator('[data-del="' + mine + '"]').click(); await pg.waitForFunction(async () => !(await (await fetch('/api/schedule')).json()).some(x => x.bot === 'qa-ui'), null, { timeout: 5000 }).catch(() => { throw new Error('Delete click did not remove the schedule item'); });
  });
  await step('UI Settings: theme switch applies data-theme', async () => {
    await pg.locator('#rail [data-view=settings]').click(); await pg.waitForSelector('#s-theme'); const cur = await pg.evaluate(() => document.documentElement.dataset.theme);
    await pg.selectOption('#s-theme', cur === 'dark' ? 'light' : 'dark'); await pg.locator('button:has-text("Save settings")').click(); await pg.waitForTimeout(600);
    const now = await pg.evaluate(() => document.documentElement.dataset.theme); ok(now !== cur, 'data-theme stayed ' + cur);
    await pg.screenshot({ path: path.join(out, 'theme-switched.png') });
    await pg.selectOption('#s-theme', cur); await pg.locator('button:has-text("Save settings")').click(); await pg.waitForTimeout(400);
  });
  await step('UI delete bot', async () => {
    await pg.goto(BASE + '/#bots'); await pg.waitForLoadState('networkidle'); await pg.locator('.li[data-bot=qa-ui]').click(); await pg.locator('#b-del').click();
    await pg.waitForFunction(async () => !(await (await fetch('/api/bots')).json()).some(x => x.id === 'qa-ui'), null, { timeout: 5000 });
  });
  console.log('console/page errors:', errs.length ? errs.slice(0, 5) : 'none');
  // cleanup: only what this script made
  for (const t of await j('/api/threads')) if (t.bot === 'qa-ui') await j('/api/threads/' + t.id, 'DELETE');
  await j('/api/bots/qa-ui', 'DELETE'); try { fs.rmSync(path.join(root, 'qa-smoke-tmp'), { recursive: true }); } catch {}
  await j('/api/settings', 'PUT', { theme: origSettings.theme, accent: origSettings.accent }); // always put back what the theme step may have changed
  await ctx.close(); await b.close();
  // the HAR holds the login URL and the studio_k cookie: scrub the key before anything else can read the file
  const har = path.join(out, 'ui-flows.har'); if (AUTH.key && fs.existsSync(har)) fs.writeFileSync(har, fs.readFileSync(har, 'utf8').split(AUTH.key).join('<redacted-studio-key>'));
  console.log('OUT', out); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH ' + e.stack); process.exit(1); });










