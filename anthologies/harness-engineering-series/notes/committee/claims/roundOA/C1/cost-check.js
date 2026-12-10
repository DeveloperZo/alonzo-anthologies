// Cost on the live Viewport (4321, signed in): recompute Claude and Kiro cost from the raw records x data/prices.json, here,
// without Studio's code, and compare with the lines on screen. Also replays to 8:30 PM and checks the cost to the cursor.
// Usage: node qa/cost-check.js <out-dir>
const fs = require('fs'), os = require('os'), path = require('path');
process.env.PLAYWRIGHT_BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/qa', '..', '.browsers');
const { chromium } = require(path.join('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/qa', '..', 'node_modules', 'playwright'));
const rd = (f) => fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', f), 'utf8').trim(), out = process.argv[2];
const P = JSON.parse(fs.readFileSync(path.join('F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/qa', '..', 'data', 'prices.json'), 'utf8'));
const usd = (m) => m == null ? 'no rate set' : '~$' + (m >= 10 ? Math.round(m).toLocaleString('en-US') : m.toFixed(2));
const fmt = (n) => n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'k' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : Math.round(n) + '';
const mid = new Date(); mid.setHours(0, 0, 0, 0); const lo = mid.getTime() / 1000, day = new Date().toLocaleDateString('sv-SE');
function raw(T) {
  const msgs = new Map(); const walk = (d, dep) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (dep < 3) walk(p, dep + 1); continue; }
    if (!e.name.endsWith('.jsonl') || fs.statSync(p).mtimeMs < mid.getTime()) continue;
    for (const l of fs.readFileSync(p, 'utf8').split('\n')) { if (!l.includes('"usage"')) continue; let j; try { j = JSON.parse(l); } catch { continue; } const m = j.message, u = m && m.usage, t = Date.parse(j.timestamp) / 1000;
      if (!u || !m.model || m.model === '<synthetic>' || !(t >= lo && t <= T)) continue; const k = (m.id || '') + (j.requestId || ''), cw = u.cache_creation || {};
      const v = [u.input_tokens || 0, u.cache_read_input_tokens || 0, u.cache_creation_input_tokens || 0, u.output_tokens || 0, cw.ephemeral_1h_input_tokens || 0, cw.ephemeral_5m_input_tokens || 0];
      const o = msgs.get(k); msgs.set(k, { model: m.model, v: o ? o.v.map((x, i) => Math.max(x, v[i])) : v }); } } };
  walk(path.join(os.homedir(), '.claude', 'projects'), 0);
  let tok = 0, cost = 0; for (const { model, v } of msgs.values()) { const p = P.models[model]; tok += v[0] + v[1] + v[2] + v[3]; if (!p) continue;
    const w1 = v[4], w5 = v[5] || Math.max(0, v[2] - w1); cost += (v[0] * p.in + v[1] * p.cache_read + w5 * p.cache_write_5m + w1 * p.cache_write_1h + v[3] * p.out) / 1e6; }
  const led = fs.readFileSync(path.join(os.homedir(), '.kiro', 'crew', 'usage', 'tokens', day + '.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((j) => typeof j.credits === 'number' && Date.parse(j.ts) / 1000 <= T);
  const cr = led.reduce((a, j) => a + j.credits, 0);
  return { claude_tokens: tok, claude_usd: cost, claude_line: `${fmt(tok)} / ${usd(cost)}`, kiro_credits: cr, kiro_usd: cr * P.credits.kiro.per_credit, kiro_line: `${Math.round(cr).toLocaleString('en-US')} credits / ${usd(cr * P.credits.kiro.per_credit)}` };
}
(async () => {
  const res = { prices: P, console: [] }, b = await chromium.launch(), c0 = await b.newContext(); await (await c0.newPage()).goto(rd('studio-login-4321.url')); const state = await c0.storageState(); await c0.close();
  const p = await (await b.newContext({ storageState: state, viewport: { width: 1600, height: 1000 } })).newPage();
  p.on('console', (m) => m.type() === 'error' && res.console.push(m.text())); p.on('pageerror', (e) => res.console.push('pageerror: ' + e.message));
  await p.goto('http://127.0.0.1:4321/'); await p.waitForTimeout(7000); const fr = p.frame({ url: /layers\.html/ });
  const lines = () => fr.evaluate(() => [...document.querySelectorAll('#bPrem .cl')].map((x) => ({ name: x.querySelector('span').textContent, value: x.querySelector('b').textContent, hover: x.title })));
  const now = Date.now() / 1000; res.live = { screen: await lines(), raw: raw(now + 2) };
  await p.screenshot({ path: path.join(out, 'cost-live.png') });
  const strip = await fr.$('#strip'), bx = await strip.boundingBox(), T = lo + 20.5 * 3600;
  await p.mouse.click(bx.x + (T - lo) / 86400 * bx.width, bx.y + bx.height / 2); await p.waitForTimeout(2500);
  const at = await fr.evaluate(() => HS.at); res.replay = { at: new Date(at * 1000).toLocaleTimeString('en-US'), screen: await lines(), raw: raw(at) };
  await p.screenshot({ path: path.join(out, 'cost-replay-2030.png') });
  await b.close();
  const eq = (scr, r) => ({ claude: (scr.find((x) => x.name === 'Claude') || {}).value === r.claude_line, kiro: (scr.find((x) => x.name === 'Kiro') || {}).value === r.kiro_line });
  res.live.equal = eq(res.live.screen, res.live.raw); res.replay.equal = eq(res.replay.screen, res.replay.raw);
  fs.writeFileSync(path.join(out, 'cost-check.json'), JSON.stringify(res, null, 1));
  console.log(JSON.stringify({ live: { screen: res.live.screen.map((x) => x.name + ' ' + x.value), raw: [res.live.raw.claude_line, res.live.raw.kiro_line], equal: res.live.equal, exact: { claude_usd: res.live.raw.claude_usd, kiro_credits: res.live.raw.kiro_credits } },
    replay: { at: res.replay.at, screen: res.replay.screen.map((x) => x.name + ' ' + x.value), raw: [res.replay.raw.claude_line, res.replay.raw.kiro_line], equal: res.replay.equal }, hover: res.live.screen.map((x) => x.hover), console: res.console }, null, 1));
})().catch((e) => { console.error('FAILED', e.stack); process.exit(1); });
