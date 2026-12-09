// Reload-safe proof on the live Studio: send a prompt that needs approval, CLOSE the page while it waits, open a new page,
// see the live state and the pending approval, approve, see it finish. Usage: node qa/core-chat-reload.js <outdir>
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http');
process.env.PLAYWRIGHT_BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(__dirname, '..', '.browsers');
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
const out = process.argv[2] || 'evidence/core-chat', key = fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', 'studio-key-4321'), 'utf8').trim();
const get = (u) => new Promise((ok) => http.get('http://127.0.0.1:4321' + u, { headers: { Cookie: 'studio_k=' + key } }, (r) => { let d = ''; r.on('data', (c) => d += c); r.on('end', () => ok(JSON.parse(d))); }));
const FILE = 'F:\\Programming\\alonzo-anthologies\\core-chat-test.txt';
(async () => {
  try { fs.unlinkSync(FILE); } catch {}
  const b = await chromium.launch(), res = {};
  const open = async () => { const c = await b.newContext({ viewport: { width: 1280, height: 800 } }); await c.addCookies([{ name: 'studio_k', value: key, url: 'http://127.0.0.1:4321' }]); const p = await c.newPage(); await p.goto('http://127.0.0.1:4321/#runs'); await p.waitForTimeout(2500); return { c, p }; };
  let { c, p } = await open();
  await p.getByRole('button', { name: /New chat/ }).first().click(); await p.waitForTimeout(800);
  await p.locator('textarea').first().fill('@habanero [test] Create a file named core-chat-test.txt in the current folder containing the word hello, then tell me it is done.'); await p.locator('textarea').first().press('Enter');
  await p.getByRole('button', { name: /^Approve once$/ }).waitFor({ timeout: 180000 });
  await p.screenshot({ path: path.join(out, '07-before-close.png') });
  await c.close(); // the tab is gone, the run is waiting for approval
  await new Promise((r) => setTimeout(r, 8000));
  const th = (await get('/api/threads'))[0]; res.afterClose = { state: th.state, id: th.id };
  ({ c, p } = await open());
  await p.waitForTimeout(2500); await p.screenshot({ path: path.join(out, '08-after-reopen.png') });
  res.pendingCardShown = await p.getByRole('button', { name: /^Approve once$/ }).count();
  await p.getByRole('button', { name: /^Approve once$/ }).first().click();
  await p.waitForFunction(() => !document.querySelector('#flow[aria-busy="true"]'), null, { timeout: 240000 }).catch(() => {}); await p.waitForTimeout(2000);
  await p.screenshot({ path: path.join(out, '09-finished-after-reopen.png') });
  res.fileWritten = fs.existsSync(FILE); res.finalState = (await get('/api/threads'))[0].state;
  console.log(JSON.stringify(res)); fs.writeFileSync(path.join(out, 'reload-check.json'), JSON.stringify(res, null, 1)); await b.close();
})().catch((e) => { console.error('FAILED', e.message); process.exit(1); });
