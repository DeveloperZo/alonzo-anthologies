// Landing load on live 4321, signed in: every failed request and console error, with its URL.
// Usage: node qa/console-check.js <out.json> [path]
const fs = require('fs'), os = require('os'), path = require('path');
process.env.PLAYWRIGHT_BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(__dirname, '..', '.browsers');
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
const rd = (f) => fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', f), 'utf8').trim(), [out, at = '/'] = process.argv.slice(2);
(async () => {
  const res = { console: [], failed: [] }, b = await chromium.launch(), c0 = await b.newContext(); await (await c0.newPage()).goto(rd('studio-login-4321.url')); const state = await c0.storageState(); await c0.close();
  const p = await (await b.newContext({ storageState: state, viewport: { width: 1600, height: 1000 } })).newPage();
  p.on('console', (m) => m.type() === 'error' && res.console.push(m.text() + ' @ ' + (m.location().url || '')));
  p.on('pageerror', (e) => res.console.push('pageerror: ' + e.message));
  p.on('response', (r) => r.status() >= 400 && res.failed.push(r.status() + ' ' + r.url()));
  p.on('requestfailed', (r) => res.failed.push('failed ' + r.url() + ' ' + (r.failure() || {}).errorText));
  await p.goto('http://127.0.0.1:4321' + at); await p.waitForTimeout(9000);
  await b.close(); fs.writeFileSync(out, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res, null, 1));
})().catch((e) => { console.error('FAILED', e.stack); process.exit(1); });
