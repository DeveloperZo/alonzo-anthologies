// read-only UI check: never clicks Start/Stop. Output only under this folder.
const path = require('path');
const S = 'F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/';
const { chromium } = require(S + 'node_modules/playwright');
const { studioAuth } = require(S + 'qa/auth.js');
const base = 'http://127.0.0.1:4321', A = studioAuth(base), out = (n) => path.join(__dirname, 'ui', n);
(async () => {
  require('fs').mkdirSync(path.join(__dirname, 'ui'), { recursive: true });
  const b = await chromium.launch({ channel: 'msedge' }); const ctx = await b.newContext({ viewport: { width: 1600, height: 1000 } }); const p = await ctx.newPage(); const posts = [];
  p.on('request', (r) => { if (r.method() !== 'GET' && r.method() !== 'HEAD') posts.push(r.method() + ' ' + r.url()); });
  await A.login(p, '/factory.html#still'); await p.waitForTimeout(3500);
  const R = {}; const st = async (k) => { R[k] = await p.evaluate(() => ({ plw: document.querySelector('#plw').textContent, drawer: document.querySelector('#drawer').classList.contains('open'), sel: M && M.sel && M.sel.id, mode: M && M.mode, dtab: M && M.dtab, simbar: getComputedStyle(document.querySelector('#simbar')).display, play: document.querySelector('#p-play').disabled, now: document.querySelector('#p-now').disabled, spd: [...document.querySelectorAll('#spd button')].map((x) => x.disabled), start: document.querySelector('#b-start').disabled, stop: document.querySelector('#b-stop').disabled, stopTitle: document.querySelector('#b-stop').title, clock: document.querySelector('#clock').textContent, ord: (typeof stories === 'function' ? stories().map((s) => s.id) : null) })); };
  await st('start');
  await p.focus('#cv'); await p.keyboard.press('1'); await p.waitForTimeout(600); await st('key1'); await p.screenshot({ path: out('key1.png') });
  await p.keyboard.press('Escape'); await p.waitForTimeout(500); await st('esc');
  await p.keyboard.press('2'); await p.waitForTimeout(500); await st('key2'); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  await p.keyboard.press('e'); await p.waitForTimeout(500); await st('keyE'); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  await p.keyboard.press('o'); await p.waitForTimeout(700); await st('keyO'); await p.screenshot({ path: out('keyO.png') }); await p.keyboard.press('o'); await p.waitForTimeout(300);
  await p.keyboard.press('9'); await p.waitForTimeout(400); await st('key9');
  // click bare floor to close drawer: open with 1, then click an empty canvas spot
  await p.keyboard.press('1'); await p.waitForTimeout(500); await st('reopen'); await p.mouse.click(700, 640); await p.waitForTimeout(500); await st('clickBare');
  // simulated: open a drawer first, then toggle
  await p.keyboard.press('1'); await p.waitForTimeout(500); await p.click('#m-sim'); await p.waitForTimeout(2500); await st('sim'); await p.screenshot({ path: out('sim.png') });
  R.simIds = await p.evaluate(() => (typeof stories === 'function' ? stories().map((s) => s.id + '|' + s.file) : null));
  await p.click('#m-rec'); await p.waitForTimeout(1500);
  // replay
  await p.click('#p-play'); await p.waitForTimeout(2500); await st('replay1'); await p.screenshot({ path: out('replay1.png') });
  await p.click('#p-now'); await p.waitForTimeout(800); await st('now');
  R.posts = posts; R.console = []; console.log(JSON.stringify(R, null, 1)); await b.close();
})().catch((e) => { console.log('ERR', e.message); process.exit(1); });

