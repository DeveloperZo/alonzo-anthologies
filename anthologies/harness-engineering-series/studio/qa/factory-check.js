// Factory floor check on LIVE 4321, signed in like a user: node qa/factory-check.js <out-prefix> [width]
// Shots: rail + floor (now), a story's drawer, a replay frame, simulated. Prints console errors and every HTTP >= 400 with its URL.
const { chromium } = require('playwright'); const { studioAuth } = require('./auth');
(async () => {
  const base = 'http://127.0.0.1:4321', A = studioAuth(base), pre = process.argv[2] || 'factory', w = Number(process.argv[3]) || 1600;
  const b = await chromium.launch({ channel: 'msedge' }).catch(() => chromium.launch());
  const ctx = await b.newContext({ viewport: { width: w, height: Number(process.argv[4]) || 1000 } }); const p = await ctx.newPage(); const errs = [], bad = [];
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text() + (m.location() && m.location().url ? ' @ ' + m.location().url : '')); });
  p.on('pageerror', (e) => errs.push(String(e))); p.on('response', (r) => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
  await A.login(p, '/#factory'); await p.waitForTimeout(4000);
  await p.screenshot({ path: pre + '-rail.png' });
  const badge = await p.$eval('#n-factory', (e) => e.textContent + ' | ' + e.title).catch(() => 'no badge');
  // the floor on its own at full size
  const f = await ctx.newPage(); f.on('console', (m) => { if (m.type() === 'error') errs.push('[floor] ' + m.text()); }); f.on('pageerror', (e) => errs.push('[floor] ' + e));
  f.on('response', (r) => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
  // first open plays the latest story's run for about 10 s: catch one frame of it, then load #still for steady shots
  await f.goto(base + '/factory.html'); await f.waitForTimeout(5000); await f.screenshot({ path: pre + '-opening.png' }); const opening = await f.$eval('#plw', (e) => e.textContent);
  await f.waitForTimeout(7000); const afterOpening = await f.$eval('#plw', (e) => e.textContent);
  await f.goto(base + '/factory.html#still'); await f.waitForTimeout(3000);
  await f.screenshot({ path: pre + '-floor.png', fullPage: true });
  const head = await f.$eval('#head', (e) => e.textContent); const plaque = await f.$eval('#plw', (e) => e.textContent); const nums = await f.$eval('#nums', (e) => e.innerText.replace(/\s+/g, ' '));
  // hover the first story label, then click it
  const box = await f.$eval('#cv', (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y }; });
  const ly = await f.evaluate(() => { const L = layout(); return L.rowsY + L.rowH * 0.5 - 12; });
  await f.mouse.move(box.x + 40, box.y + ly); await f.waitForTimeout(300); const tip = await f.$eval('#tip', (e) => e.style.display + ' ' + e.innerText.slice(0, 160));
  await f.mouse.click(box.x + 40, box.y + ly); await f.waitForTimeout(700); await f.screenshot({ path: pre + '-drawer.png' });
  const drawer = await f.$eval('#drawer', (e) => e.classList.contains('open') + ' ' + document.querySelector('#dt').textContent);
  await f.keyboard.press('Escape');
  // replay: start it and grab a frame mid-way
  await f.click('#p-play'); await f.waitForTimeout(2600); await f.screenshot({ path: pre + '-replay.png' }); const rclock = await f.$eval('#clock', (e) => e.textContent);
  await f.waitForTimeout(3000); await f.screenshot({ path: pre + '-replay2.png' }); const rclock2 = await f.$eval('#clock', (e) => e.textContent); await f.click('#p-now');
  await f.click('#m-sim'); await f.waitForTimeout(9000); await f.screenshot({ path: pre + '-sim.png' }); const sim = await f.$eval('#plw', (e) => e.textContent);
  console.log(JSON.stringify({ badge, opening, afterOpening, plaque, head, nums, tip, drawer, replay_clock: rclock, replay_clock2: rclock2, sim, errors: errs, http_errors: bad }, null, 1));
  await b.close();
})();

