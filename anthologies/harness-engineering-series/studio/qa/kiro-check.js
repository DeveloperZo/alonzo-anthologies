// Kiro on the live Viewport (4321, signed in): watch for 90 s while Kiro Crew works. Record whether the Kiro chip lights, the
// Kiro stream has width, orbs fly, and compare the chip's numbers with Kiro Crew's own log read here at the same moment.
// Usage: node qa/kiro-check.js <out-dir>
const fs = require('fs'), os = require('os'), path = require('path');
process.env.PLAYWRIGHT_BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(__dirname, '..', '.browsers');
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
const rd = (f) => fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', f), 'utf8').trim(), out = process.argv[2];
function logNow() {   // Kiro Crew's own log, read without Studio
  const root = path.join(os.homedir(), '.kiro', 'crew', 'crew-log', 'sessions'), now = Date.now() / 1000, mid = new Date(); mid.setHours(0, 0, 0, 0);
  let turns = [], act = [];
  for (const d of fs.readdirSync(root)) { const p = path.join(root, d, 'log.jsonl'); let s; try { s = fs.statSync(p); } catch { continue; } if (s.mtimeMs < mid.getTime()) continue;
    for (const l of fs.readFileSync(p, 'utf8').split('\n')) { const m = l.match(/"type":"([a-z/]+)","seq":\d+,"time":(\d+)/); if (!m) continue; const t = Number(m[2]) / 1000;
      if (m[1] === 'turn/completed') { const c = l.match(/"credits":([0-9.]+)/); if (c && t >= mid.getTime() / 1000) turns.push([t, Number(c[1])]); }
      if (/^(turn\/started|step\/started|step\/completed)$/.test(m[1])) act.push(t); } }
  const k60 = turns.filter((t) => t[0] >= now - 60);
  return { turns_today: turns.length, credits_today: Math.round(turns.reduce((a, t) => a + t[1], 0) * 100) / 100, turns_per_min: k60.length, credits_per_min: Math.round(k60.reduce((a, t) => a + t[1], 0) * 100) / 100,
    active: act.some((t) => t >= now - 30) || turns.some((t) => t[0] >= now - 30), last_activity_age_s: act.length ? Math.round(now - Math.max(...act)) : null };
}
(async () => {
  const res = { samples: [], console: [] }, b = await chromium.launch(), c0 = await b.newContext(); await (await c0.newPage()).goto(rd('studio-login-4321.url')); const state = await c0.storageState(); await c0.close();
  const p = await (await b.newContext({ storageState: state, viewport: { width: 1600, height: 1000 } })).newPage();
  p.on('console', (m) => m.type() === 'error' && res.console.push(m.text())); p.on('pageerror', (e) => res.console.push('pageerror: ' + e.message));
  await p.goto('http://127.0.0.1:4321/'); await p.waitForTimeout(6000); const fr = p.frame({ url: /layers\.html/ });
  let shot = false, maxOrbs = 0;
  for (let i = 0; i < 360; i++) {
    const v = await fr.evaluate(() => { const c = document.getElementById('c-lemonpepper-kiro'), r = document.getElementById('p-kiro');
      return { chip_live: c.classList.contains('live'), chip: c.querySelector('i').textContent, prov: r.innerText.replace(/\s+/g, ' '), rate: (S.src['lemonpepper.kiro'] || {}).rate || 0,
        orbs: S.packets.filter((x) => x.app === 'kiro' || x.from === 'p-kiro').length, ratio: document.getElementById('ratioP').textContent }; });
    maxOrbs = Math.max(maxOrbs, v.orbs);
    if (i % 40 === 0) res.samples.push({ t: new Date().toISOString(), screen: v, log: logNow() });
    if (!shot && v.chip_live && v.orbs > 0) { await p.screenshot({ path: path.join(out, 'kiro-live.png') }); shot = true; res.shot_at = new Date().toISOString(); res.shot_screen = v; res.shot_log = logNow(); }
    await p.waitForTimeout(250);
  }
  if (!shot) { await p.screenshot({ path: path.join(out, 'kiro-live.png') }); res.shot_at = new Date().toISOString() + ' (no orb seen in 90 s)'; }
  res.max_kiro_orbs = maxOrbs; await b.close(); fs.writeFileSync(path.join(out, 'kiro-check.json'), JSON.stringify(res, null, 1));
  console.log(JSON.stringify({ shot: res.shot_at, max_orbs: maxOrbs, first: res.samples[0], last: res.samples[res.samples.length - 1], console: res.console }, null, 1));
})().catch((e) => { console.error('FAILED', e.stack); process.exit(1); });
