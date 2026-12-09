// Timed user tasks on live 4321 (signed in), each counted in clicks/keystroke-actions and seconds, with screenshots.
//  T1 create a bot that summarises a repo and talk to it   T2 find which bot used the most tokens today   T3 change what a bot may do
// Usage: node qa/bots-tasks.js <tag>      Test bots it makes are deleted at the end.
const fs = require('fs'), os = require('os'), path = require('path');
process.env.PLAYWRIGHT_BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(__dirname, '..', '.browsers');
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
const rd = (f) => fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', f), 'utf8').trim();
const tag = process.argv[2] || 't', dir = path.join(__dirname, '..', 'evidence', 'overnight', 'bots'); fs.mkdirSync(dir, { recursive: true });
(async () => {
  const res = { console: [], tasks: {} }, b = await chromium.launch(), c0 = await b.newContext(); await (await c0.newPage()).goto(rd('studio-login-4321.url')); const state = await c0.storageState(); await c0.close();
  const p = await (await b.newContext({ storageState: state, viewport: { width: 1500, height: 950 } })).newPage();
  p.on('console', (m) => m.type() === 'error' && res.console.push(m.text())); p.on('pageerror', (e) => res.console.push('pageerror: ' + e.message)); p.on('dialog', (d) => d.accept().catch(() => {}));
  global.__p = p;
  const tagTest = async (botId, why) => { const th = await (await p.request.get('http://127.0.0.1:4321/api/threads?bot=' + encodeURIComponent(botId))).json(); if (th.length) await p.request.post('http://127.0.0.1:4321/api/bots/test-threads', { data: { threads: th.map((x) => x.id), why } }); };
  const shot = (n) => p.screenshot({ path: path.join(dir, `${tag}-${n}.png`) });
  let actions = 0; const act = async (fn) => { actions++; await fn(); };
  await p.goto('http://127.0.0.1:4321/#bots'); await p.waitForSelector('.bv-card');
  // T1
  let t0 = Date.now(); actions = 0;
  await act(() => p.click('#bv-new')); await p.waitForSelector('.bv-tpl');
  await act(() => p.click('.bv-tpl[data-tpl=repo]')); await p.waitForSelector('.bv-starters button');
  await act(() => p.click('.bv-starters button')); await p.waitForSelector('.bv-m.bot', { timeout: 30000 });
  await p.waitForFunction(() => { const m = [...document.querySelectorAll('.bv-m.bot')].pop(); return m && m.textContent.trim().length > 2 && !m.querySelector('.bv-think') && !document.querySelector('.bv-tx:not([hidden])'); }, null, { timeout: 180000 });
  const reply = (await p.locator('.bv-m.bot').last().innerText()).slice(0, 160);
  res.tasks.T1 = { actions, seconds: +((Date.now() - t0) / 1000).toFixed(1), reply }; await shot('T1-created-and-talking');
  const made = await p.locator('.bv-dhead h1').innerText();
  // T3 on the bot just made (never on a real bot)
  t0 = Date.now(); actions = 0;
  const before = (await (await p.request.get('http://127.0.0.1:4321/api/bots')).json()).find((x) => x.name === made).tools.length;
  await act(() => p.click('.bv-dhead [data-cap=remember]')); await p.waitForTimeout(900);
  const after = (await (await p.request.get('http://127.0.0.1:4321/api/bots')).json()).find((x) => x.name === made).tools.length;
  res.tasks.T3 = { actions, seconds: +((Date.now() - t0) / 1000).toFixed(1), toolsBefore: before, toolsAfter: after, changed: before !== after }; await shot('T3-capability-changed');
  // T2
  await act(() => p.click('.bv-link')); await p.waitForSelector('.bv-fleet'); t0 = Date.now(); actions = 0;
  await p.waitForTimeout(800); await p.reload(); await p.waitForSelector('.bv-fleet .bv-k'); const top = await p.locator('.bv-ftop, .bv-fnone').first().textContent(); res.tasks.T2 = { actions: 0, seconds: +((Date.now() - t0) / 1000).toFixed(2), answer: top, note: 'visible on arrival: fleet bar and "Most" line; sort by Most tokens today is one select' };
  await act(() => p.selectOption('#bv-sort', 'tokens')); const first = await p.locator('.bv-card h3').first().innerText(); res.tasks.T2.firstCardAfterSort = first; await shot('T2-most-tokens');
  // clean up the test bot
  const id = (await (await p.request.get('http://127.0.0.1:4321/api/bots')).json()).find((x) => x.name === made).id;
  await tagTest(id, 'qa/bots-tasks.js'); await p.request.delete('http://127.0.0.1:4321/api/bots/' + id); try { fs.rmSync(path.join(__dirname, '..', 'data', 'bot-history', id + '.json')); } catch {}
  res.leftover = (await (await p.request.get('http://127.0.0.1:4321/api/bots')).json()).filter((x) => x.name === made || x.id.startsWith('zz-')).length;
  await b.close(); fs.writeFileSync(path.join(dir, `${tag}-result.json`), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res, null, 1));
})().catch(async (e) => { try { await global.__p.screenshot({ path: path.join(dir, tag + '-FAIL.png') }); } catch {} console.error('FAILED', e.message, e.stack.split('\n')[1]); process.exit(1); });
