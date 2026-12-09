// Factory drawer on live 4321, signed in with the saved cookie: open it from Work done, filter to one kind, open the newest
// job's output, screenshot. Usage: node qa/drawer-check.js <out-dir> [kind]
const fs = require('fs'), os = require('os'), path = require('path');
process.env.PLAYWRIGHT_BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(__dirname, '..', '.browsers');
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
const rd = (f) => fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', f), 'utf8').trim(), [out, kind = 'review'] = process.argv.slice(2);
(async () => {
  const res = { console: [] }, b = await chromium.launch(), c0 = await b.newContext(); await (await c0.newPage()).goto(rd('studio-login-4321.url')); const state = await c0.storageState(); await c0.close();
  const p = await (await b.newContext({ storageState: state, viewport: { width: 1600, height: 1000 } })).newPage();
  p.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && res.console.push(m.text())); p.on('pageerror', (e) => res.console.push('pageerror: ' + e.message));
  await p.goto('http://127.0.0.1:4321/'); await p.waitForTimeout(6000); const fr = p.frame({ url: /layers\.html/ });
  await fr.click('#res-items'); await p.waitForTimeout(1500);
  res.status = await fr.evaluate(() => document.getElementById('dState').textContent + ' | ' + document.getElementById('dMeta').innerText);
  res.jobs_all = await fr.evaluate(() => document.querySelectorAll('#dList .job').length);
  await fr.click(`[data-k="${kind}"]`); await p.waitForTimeout(1200);
  res.first_job = await fr.evaluate(() => (document.querySelector('#dList .job:not([disabled])') || {}).innerText);
  await p.screenshot({ path: path.join(out, 'drawer-list.png') });
  await fr.click('#dList .job:not([disabled])'); await p.waitForTimeout(1500);
  res.output_head = await fr.evaluate(() => document.getElementById('dOutHead').innerText);
  res.output_start = await fr.evaluate(() => document.getElementById('dOutBody').innerText.slice(0, 300));
  await p.screenshot({ path: path.join(out, 'drawer-output.png') });
  await b.close(); fs.writeFileSync(path.join(out, 'drawer-check.json'), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res, null, 1));
})().catch((e) => { console.error('FAILED', e.stack); process.exit(1); });
