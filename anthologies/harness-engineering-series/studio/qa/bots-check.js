// Bots tab on live 4321, signed in: gallery, detail, create form, then (with --talk) create a test bot, talk to it on the home model (one short message), delete it.
// Usage: node qa/bots-check.js <tag> [--talk]   Screenshots go to evidence/overnight/bots/<tag>-*.png. Console errors and failed requests are listed.
const fs = require('fs'), os = require('os'), path = require('path');
process.env.PLAYWRIGHT_BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(__dirname, '..', '.browsers');
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
const rd = (f) => fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', f), 'utf8').trim();
const tag = process.argv[2] || 'x', talk = process.argv.includes('--talk');
const dir = path.join(__dirname, '..', 'evidence', 'overnight', 'bots'); fs.mkdirSync(dir, { recursive: true });
(async () => {
  const res = { console: [], failed: [], steps: [] }, b = await chromium.launch(), c0 = await b.newContext(); await (await c0.newPage()).goto(rd('studio-login-4321.url')); const state = await c0.storageState(); await c0.close();
  const p = await (await b.newContext({ storageState: state, viewport: { width: 1500, height: 950 } })).newPage();
  p.on('console', (m) => m.type() === 'error' && res.console.push(m.text()));
  p.on('pageerror', (e) => res.console.push('pageerror: ' + e.message));
  p.on('response', (r) => r.status() >= 400 && res.failed.push(r.status() + ' ' + r.url()));
  p.on('dialog', (d) => d.accept().catch(() => {})); global.__p = p; global.__res = res; // confirm() boxes: Studio asks before widening a bot or deleting one
  const tagTest = async (botId, why) => { const th = await (await p.request.get('http://127.0.0.1:4321/api/threads?bot=' + encodeURIComponent(botId))).json(); if (th.length) await p.request.post('http://127.0.0.1:4321/api/bots/test-threads', { data: { threads: th.map((x) => x.id), why } }); };
  const shot = (n) => p.screenshot({ path: path.join(dir, `${tag}-${n}.png`) });
  await p.goto('http://127.0.0.1:4321/#bots'); await p.waitForSelector('.bv-card', { timeout: 15000 }); await p.waitForTimeout(500); await shot('1-gallery');
  res.steps.push('cards: ' + await p.locator('.bv-card').count());
  if (await p.locator('#bv-rk').count()) { await p.click('#bv-rk'); await p.waitForTimeout(300); await shot('1b-ranking-open'); await p.click('#bv-rk'); }
  await p.click('[data-vw=list]'); await p.waitForTimeout(300); await shot('1c-list-view'); res.steps.push('list rows: ' + await p.locator('.bv-ltable tr[data-id]').count());
  await p.click('[data-f=failed]'); await p.waitForTimeout(300); await shot('1d-failed-filter'); res.steps.push('failed filter rows: ' + await p.locator('.bv-ltable tr[data-id]').count());
  await p.click('[data-f=all]'); await p.click('[data-vw=cards]'); await p.waitForTimeout(300);
  await p.locator('.bv-card h3').first().click(); await p.waitForSelector('.bv-tabs'); await p.waitForTimeout(400); await shot('2-detail-usage');
  await p.click('[data-t=runs]'); await p.waitForTimeout(300); await shot('3-detail-runs');
  await p.click('[data-t=edit]'); await p.waitForSelector('.bv-chat'); await p.waitForTimeout(500); await shot('4-detail-edit-preview');
  const reply = async () => { await p.waitForSelector('.bv-m.bot', { timeout: 30000 }); await p.waitForFunction(() => { const m = [...document.querySelectorAll('.bv-m.bot')].pop(); return m && m.textContent.trim().length > 2 && !m.querySelector('.bv-think') && !document.querySelector('.bv-tx:not([hidden])'); }, null, { timeout: 120000 }); return (await p.locator('.bv-m.bot').last().innerText()); };
  await p.click('.bv-link'); await p.waitForSelector('.bv-card'); await shot('4b-fleet-gallery'); await p.click('#bv-new'); await p.waitForSelector('#d-text'); await p.waitForTimeout(300); await shot('5-create-start');
  res.steps.push('template cards: ' + await p.locator('.bv-tpl').count());
  if (talk) {
    const name = 'Test repo helper ' + Date.now().toString(36).slice(-4);
    // 1. describe it, the home model drafts it, the preview talks to the unsaved draft
    await p.fill('#d-text', 'A bot that summarises a code repo and writes me a one-page summary'); const t0 = Date.now(); await p.click('#d-go'); await p.waitForSelector('#f-name', { timeout: 120000 });
    res.steps.push('draft took ms: ' + (Date.now() - t0) + '; drafted name: ' + await p.inputValue('#f-name') + '; tools ticked: ' + await p.locator('.bv-tool input:checked').count());
    const ins0 = await p.inputValue('#f-ins'); await p.fill('#f-chg', 'Make the instructions half as long'); await p.click('#f-chgo'); await p.waitForFunction((o) => document.querySelector('#f-ins') && document.querySelector('#f-ins').value !== o, ins0, { timeout: 120000 });
    res.steps.push('refine: instructions ' + ins0.length + ' -> ' + (await p.inputValue('#f-ins')).length + ' characters');
    await p.fill('#f-name', name); await shot('6-draft-form'); const starters = await p.locator('.bv-starters button').count(); res.steps.push('example prompt chips in preview: ' + starters);
    await p.fill('.bv-chat textarea', 'Say hello in four words.'); await p.keyboard.press('Enter'); res.steps.push('unsaved-draft preview reply: ' + await reply()); await shot('7-draft-preview-reply');
    // 2. create it, then talk to the real bot
    await p.click('#f-save'); await p.waitForSelector('.bv-tabs'); await p.waitForTimeout(600);
    res.steps.push('after create, scratch copy listed in /api/bots: ' + (await (await p.request.get('http://127.0.0.1:4321/api/bots')).json()).some((x) => x.id.startsWith('zz-try-')));
    // 3. change what it may do from the header, then check the saved file
    const had = (await (await p.request.get('http://127.0.0.1:4321/api/bots')).json()).find((x) => x.name === name).tools.includes('write_file');
    await p.click('.bv-dhead [data-cap=write_file]'); await p.waitForTimeout(800);
    const saved = (await (await p.request.get('http://127.0.0.1:4321/api/bots')).json()).find((x) => x.name === name);
    res.steps.push('write_file was ' + had + ', after one click on the header icon: ' + saved.tools.includes('write_file') + ' (changed: ' + (had !== saved.tools.includes('write_file')) + ')'); await shot('8-capability-changed');
    // 4. history keeps the earlier version
    await p.click('[data-t=edit]'); await p.waitForSelector('.bv-hist'); await p.fill('#f-ins', 'You are a test bot. Answer in one short sentence, always.'); await p.click('#f-save'); await p.waitForSelector('.bv-tabs'); await p.waitForTimeout(500);
    await p.click('[data-t=edit]'); await p.waitForSelector('.bv-hist'); await p.waitForTimeout(500); res.steps.push('earlier versions text: ' + await p.locator('#f-hn').innerText()); await shot('9-edit-history');
    await p.click('.bv-link'); await p.waitForSelector('.bv-card'); await p.waitForTimeout(300);
    res.steps.push('test bot hidden from the default gallery: ' + (await p.locator('.bv-card', { hasText: name }).count() === 0) + '; "Show test bot" link: ' + await p.locator('#bv-tstog').count());
    await p.click('#bv-tstog'); await p.waitForTimeout(600); await p.waitForTimeout(200);
    await tagTest((await (await p.request.get('http://127.0.0.1:4321/api/bots')).json()).find((x) => x.name === name).id, 'qa/bots-check.js'); await p.locator('.bv-card', { hasText: name }).locator('h3').click(); await p.waitForSelector('.bv-tabs'); await p.click('[data-t=edit]'); await p.waitForSelector('#f-del'); await p.click('#f-del'); await p.waitForSelector('.bv-card'); await p.waitForTimeout(500);
    const list = await (await p.request.get('http://127.0.0.1:4321/api/bots')).json();
    res.steps.push('after delete, test bot cards: ' + await p.locator('.bv-card', { hasText: name }).count()); res.steps.push('bots json has test bot or scratch copy: ' + list.some((x) => x.name === name || x.id.startsWith('zz-try-')));
    try { fs.rmSync(path.join(__dirname, '..', 'data', 'bot-history', name + '.json')); } catch {}
  }
  await b.close(); fs.writeFileSync(path.join(dir, `${tag}-result.json`), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res, null, 1));
})().catch(async (e) => { try { await global.__p.screenshot({ path: path.join(dir, tag + '-FAIL.png') }); } catch {} console.error('FAILED', e.message, e.stack.split('\n')[1], JSON.stringify((global.__res || {}).steps)); process.exit(1); });
