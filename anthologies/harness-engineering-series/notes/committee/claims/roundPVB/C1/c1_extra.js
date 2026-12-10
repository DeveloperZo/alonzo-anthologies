// C1 own checks (read-only GET via browser). Run: node c1_extra.js <outdir>
const fs = require('fs'), os = require('os'), path = require('path');
const S = 'F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(S, '.browsers');
const { chromium } = require(S + '/node_modules/playwright');
const rd = (f) => fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', f), 'utf8').trim(), out = process.argv[2];
const P = JSON.parse(fs.readFileSync(S + '/data/prices.json', 'utf8'));
function raw(dayStr, T) {
  const [y, m, d] = dayStr.split('-').map(Number); const mid = new Date(y, m - 1, d, 0, 0, 0, 0); const lo = mid.getTime() / 1000;
  const msgs = new Map();
  const walk = (dir, dep) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) { if (dep < 3) walk(p, dep + 1); continue; }
    if (!e.name.endsWith('.jsonl') || fs.statSync(p).mtimeMs < mid.getTime()) continue;
    for (const l of fs.readFileSync(p, 'utf8').split('\n')) { if (!l.includes('"usage"')) continue; let j; try { j = JSON.parse(l); } catch { continue; } const mm = j.message, u = mm && mm.usage, t = Date.parse(j.timestamp) / 1000;
      if (!u || !mm.model || mm.model === '<synthetic>' || !(t >= lo && t <= T)) continue; const k = (mm.id || '') + (j.requestId || ''), cw = u.cache_creation || {};
      const v = [u.input_tokens || 0, u.cache_read_input_tokens || 0, u.cache_creation_input_tokens || 0, u.output_tokens || 0, cw.ephemeral_1h_input_tokens || 0, cw.ephemeral_5m_input_tokens || 0];
      const o = msgs.get(k); msgs.set(k, { model: mm.model, v: o ? o.v.map((x, i) => Math.max(x, v[i])) : v }); } } };
  walk(path.join(os.homedir(), '.claude', 'projects'), 0);
  let tok = 0, cost = 0; for (const { model, v } of msgs.values()) { const p = P.models[model]; tok += v[0] + v[1] + v[2] + v[3]; if (!p) continue;
    const w1 = v[4], w5 = v[5] || Math.max(0, v[2] - w1); cost += (v[0] * p.in + v[1] * p.cache_read + w5 * p.cache_write_5m + w1 * p.cache_write_1h + v[3] * p.out) / 1e6; }
  const led = fs.readFileSync(path.join(os.homedir(), '.kiro', 'crew', 'usage', 'tokens', dayStr + '.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((j) => typeof j.credits === 'number' && Date.parse(j.ts) / 1000 <= T);
  const cr = led.reduce((a, j) => a + j.credits, 0);
  return { claude_tokens: tok, claude_usd: cost, kiro_credits: cr, kiro_usd: cr * P.credits.kiro.per_credit, msgs: msgs.size, ledger_rows: led.length };
}
(async () => {
  const res = { errs: [] }, b = await chromium.launch(), c0 = await b.newContext(); await (await c0.newPage()).goto(rd('studio-login-4321.url')); const st = await c0.storageState(); await c0.close();
  const p = await (await b.newContext({ storageState: st, viewport: { width: 1600, height: 1000 } })).newPage();
  p.on('console', (m) => m.type() === 'error' && res.errs.push(m.text())); p.on('pageerror', (e) => res.errs.push('pageerror ' + e.message)); p.on('response', (r) => r.status() >= 400 && res.errs.push(r.status() + ' ' + r.url()));
  await p.goto('http://127.0.0.1:4321/'); await p.waitForTimeout(6000); const f = p.frame({ url: /layers\.html/ });
  // P8 strip: default vs whole toggle
  const view = () => f.evaluate(() => { const D = HS.strip; const v = viewOf(D); return { whole: !!HS.whole, view: v, minutes: D.minutes, btn: el('hZoom').textContent, hidden: el('hZoom').hidden }; });
  res.p8_default = await view(); await f.evaluate(() => el('hZoom').click()); res.p8_afterClick = await view(); await f.evaluate(() => el('hZoom').click()); res.p8_afterClick2 = await view();
  await p.screenshot({ path: path.join(out, 'P8-strip-default.png') });
  // other day (Dec 8)
  const dd = new Date(Date.now() - 86400000), day = dd.toLocaleDateString('sv-SE'); dd.setHours(20, 25, 0, 0); const T = dd.getTime() / 1000;
  await f.evaluate(async ([day, t]) => { el('hDay').value = day; await loadStrip(day); setAt(t); }, [day, T]); await p.waitForTimeout(2500);
  res.p8_prevday = await view();
  const lines = () => f.evaluate(() => [...document.querySelectorAll('#bPrem .cl')].map((x) => ({ name: x.querySelector('span').childNodes[0].textContent.trim(), value: x.querySelector('b').textContent })));
  res.p2_replay_day = day; res.p2_screen = await lines(); res.p2_raw = raw(day, T + 30); res.p2_raw_usd_str = { claude: res.p2_raw.claude_usd, kiro: res.p2_raw.kiro_usd };
  // P8 paused: whole body text for 4 s (replay, play 2s, pause)
  await f.evaluate(() => { HS.speed = 60; play(); }); await p.waitForTimeout(2500); await f.evaluate(() => stopPlay());
  const snap = () => f.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
  const a = []; for (let i = 0; i < 5; i++) { await p.waitForTimeout(1000); a.push(await snap()); }
  res.p8_paused_all_text_identical = a.every((x) => x === a[0]); res.p8_paused_len = a[0].length;
  // negative control: playing changes text
  await f.evaluate(() => { HS.speed = 600; play(); }); const b1 = await snap(); await p.waitForTimeout(3000); const b2 = await snap(); await f.evaluate(() => stopPlay());
  res.control_playing_text_changes = b1 !== b2;
  fs.writeFileSync(path.join(out, 'c1_extra-out.json'), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res, null, 1)); await b.close();
})().catch((e) => { console.error('FAILED', e.stack); process.exit(1); });
