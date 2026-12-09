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
  const shot = (n) => p.screenshot({ path: path.join(dir, `${tag}-${n}.png`) });
  await p.goto('http://127.0.0.1:4321/#bots'); await p.waitForSelector('.bv-card', { timeout: 15000 }); await p.waitForTimeout(500); await shot('1-gallery');
  res.steps.push('cards: ' + await p.locator('.bv-card').count());
  await p.locator('.bv-card').first().click(); await p.waitForSelector('.bv-tabs'); await p.waitForTimeout(400); await shot('2-detail-usage');
  await p.click('[data-t=runs]'); await p.waitForTimeout(300); await shot('3-detail-runs');
  await p.click('[data-t=edit]'); await p.waitForSelector('.bv-chat'); await p.waitForTimeout(500); await shot('4-detail-edit-preview');
  await p.click('.bv-link'); await p.waitForSelector('.bv-card'); await p.click('#bv-new'); await p.waitForSelector('#f-name'); await p.waitForTimeout(300); await shot('5-create');
  if (talk) {
    const name = 'zz-test-' + Date.now().toString(36);
    await p.click('[data-preset=research]'); await p.fill('#f-name', name); await p.fill('#f-purpose', 'Test bot. Answers in one short line.'); await p.fill('#f-ins', 'You are a test bot. Answer in one short sentence.');
    await shot('6-create-filled'); await p.click('#f-save'); await p.waitForSelector('.bv-chat textarea'); await p.waitForTimeout(500);
    await p.fill('.bv-chat textarea', 'Say hello in four words.'); await p.keyboard.press('Enter');
    await p.waitForSelector('.bv-m.bot', { timeout: 20000 });
    await p.waitForFunction(() => { const m = document.querySelector('.bv-m.bot'); return m && m.textContent.trim().length > 2 && !m.querySelector('.bv-think') && !document.querySelector('.bv-tx:not([hidden])'); }, null, { timeout: 120000 });
    res.steps.push('reply: ' + (await p.locator('.bv-m.bot').last().innerText())); await shot('7-preview-reply');
    p.once('dialog', (d) => d.accept()); await p.click('#f-del'); await p.waitForSelector('.bv-card'); await p.waitForTimeout(400);
    res.steps.push('after delete, test bot cards: ' + await p.locator('.bv-card', { hasText: name }).count()); await shot('8-after-delete');
    const list = await (await p.request.get('http://127.0.0.1:4321/api/bots')).json(); res.steps.push('bots json has test bot: ' + list.some((x) => x.name === name));
  }
  await b.close(); fs.writeFileSync(path.join(dir, `${tag}-result.json`), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res, null, 1));
})().catch((e) => { console.error('FAILED', e.message); process.exit(1); });
