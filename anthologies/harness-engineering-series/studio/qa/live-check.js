// Live check of the Viewport inside Studio on 127.0.0.1:4321, signed in like the user (saved cookie only).
// Reads the numbers on screen, the same moment's /api/viewport/live, and the raw sources (habanero /metrics, the recorder,
// Factory usage.jsonl, Claude Code transcripts), and writes them side by side. Keys come from the secrets folder, never printed.
// Usage: node qa/live-check.js <out-dir>
const fs = require('fs'), os = require('os'), path = require('path');
process.env.PLAYWRIGHT_BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(__dirname, '..', '.browsers');
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
const SEC = path.join(os.homedir(), '.studio', 'secrets'), rd = (f) => fs.readFileSync(path.join(SEC, f), 'utf8').trim();
const out = process.argv[2], B = 'http://127.0.0.1:4321', KEY = rd('studio-key-4321');
const fmt = (n) => n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'k' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : Math.round(n) + '';
const api = async () => (await fetch(B + '/api/viewport/live', { headers: { 'x-studio-key': KEY } })).json();
async function raw() {   // the sources themselves, read without Studio
  const r = {}, mid = new Date(); mid.setHours(0, 0, 0, 0); const lo = mid.getTime() / 1000;
  const m = await (await fetch('http://100.99.221.23:8080/metrics', { headers: { authorization: 'Bearer ' + rd('habanero-api-key') } })).text();
  const g = (k) => Number((m.match(new RegExp('^llamacpp:' + k + ' (\\S+)', 'm')) || [])[1]);
  r.habanero_counters = g('prompt_tokens_total') + g('prompt_tokens_cached_total') + g('tokens_predicted_total');
  const day = new Date().toLocaleDateString('sv-SE'), H = { authorization: 'Bearer ' + rd('viewport-history-key') };
  const rq = (await (await fetch('http://100.99.221.23:4390/h/requests?day=' + day, { headers: H })).json()).requests, h = await (await fetch('http://100.99.221.23:4390/h/health', { headers: H })).json();
  r.recorder_requests = rq.length; r.records_before_server_start = rq.filter((x) => x.t1 < h.llama_started).reduce((a, x) => a + x.prompt + x.gen, 0);
  r.home_total = r.habanero_counters + r.records_before_server_start;
  r.items = fs.readFileSync('F:/Programming/williams-home-library/Factory/pipelines/runs/usage.jsonl', 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((u) => u.t1 >= lo && u.check === true).length;
  const msgs = new Map(); const walk = (d, dep) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (dep < 3) walk(p, dep + 1); continue; }
    if (!e.name.endsWith('.jsonl') || fs.statSync(p).mtimeMs < mid.getTime()) continue;
    for (const l of fs.readFileSync(p, 'utf8').split('\n')) { if (!l.includes('"usage"')) continue; let j; try { j = JSON.parse(l); } catch { continue; } const mm = j.message, u = mm && mm.usage;
      if (!u || !j.timestamp || !mm.model || mm.model === '<synthetic>' || Date.parse(j.timestamp) < mid.getTime()) continue; const k = (mm.id || '') + (j.requestId || ''), v = (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.output_tokens || 0);
      msgs.set(k, Math.max(msgs.get(k) || 0, v)); } } };
  walk(path.join(os.homedir(), '.claude', 'projects'), 0); r.claude_tokens = [...msgs.values()].reduce((a, v) => a + v, 0); r.claude_messages = msgs.size;
  return r;
}
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const res = { at: new Date().toISOString(), shots: {}, console: [], checks: [] };
  const b = await chromium.launch();
  const c0 = await b.newContext(); await (await c0.newPage()).goto(fs.readFileSync(path.join(SEC, 'studio-login-4321.url'), 'utf8').trim()); const state = await c0.storageState(); await c0.close();
  const ctx = await b.newContext({ storageState: state, viewport: { width: 1600, height: 1000 } }), p = await ctx.newPage();
  p.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && res.console.push(m.type() + ': ' + m.text()));
  p.on('pageerror', (e) => res.console.push('pageerror: ' + e.message));
  await p.goto(B + '/'); await p.waitForTimeout(7000);
  res.landing = await p.evaluate(() => ({ url: location.pathname + location.hash, loginPage: /needs its login link/i.test(document.body.innerText), view: document.getElementById('app') && document.getElementById('app').dataset.view, iframe: !!document.querySelector('iframe.vpf') }));
  const fr = () => p.frame({ url: /layers\.html/ });
  const read = async () => fr().evaluate(() => { const t = (id) => (document.getElementById(id) || {}).textContent || '';
    return { badge: t('badge'), headline: t('headline'), fault: document.getElementById('fault').hidden ? '' : t('fault'), tTot: t('tTot'), tHome: t('tHome'), tPrem: t('tPrem'), homeTok: t('homeTok'), homeReq: t('homeReq'),
      homeRate: t('homeRate'), tItems: t('tItems'), tChats: t('tChats'), perM: t('perM'), hVal: t('hVal'), trH: t('trH'),
      chips: [...document.querySelectorAll('.chip[id]')].map((c) => c.id.slice(2) + '=' + c.querySelector('i').textContent + (c.classList.contains('live') ? ' (live)' : '') + (c.classList.contains('nodata') ? ' (no data)' : '')),
      provs: [...document.querySelectorAll('.prov')].map((x) => x.textContent.replace(/\s+/g, ' ').trim()), slots: [0, 1, 2, 3].map((i) => document.getElementById('s' + i).style.height), packets: typeof S !== 'undefined' ? S.packets.length : null }; });
  const snap = async (name) => { const [screen, a] = await Promise.all([read(), api()]); const f = path.join(out, name + '.png'); await p.screenshot({ path: f }); res.shots[name] = { file: f, screen, api_t: a.t }; return { screen, a }; };
  // 1. live, with a habanero bot message running so a request goes through while the page watches
  const H = { 'x-studio-key': KEY, 'content-type': 'application/json' };
  const th = await (await fetch(B + '/api/threads', { method: 'POST', headers: H, body: JSON.stringify({ bot: 'habanero' }) })).json();
  const chat = fetch(`${B}/api/threads/${th.id}/chat`, { method: 'POST', headers: H, body: JSON.stringify({ message: 'Name three uses for a home language model, one line each.' }) }).then((r) => r.text());
  let busy = null; for (let i = 0; i < 40 && !busy; i++) { await p.waitForTimeout(1000); const s = await read(); if (!/^0 tok\/s|not answering/.test(s.homeRate) || s.slots.some((h) => h !== '0%' && h !== '0px' && h !== '')) busy = s; }
  const L1 = await snap('live-busy');
  await chat; let orb = null; for (let i = 0; i < 20 && !orb; i++) { await p.waitForTimeout(500); const n = await fr().evaluate(() => typeof S !== 'undefined' ? S.packets.length : 0); if (n) orb = n; }
  res.orb_after_reply = orb; await snap('live-orb');
  await p.waitForTimeout(20000);
  // 2. the numbers on screen against /live and against the raw sources, read together
  const [scr, a, rw] = await Promise.all([read(), api(), raw()]);
  const chk = (what, screen, apiv, rawv, note) => res.checks.push({ what, screen, api: apiv, raw: rawv, note });
  chk('home tokens today (screen tHome vs fmt(api.results.home) vs raw counters + earlier records)', scr.tHome, fmt(a.results.home), rw.home_total, 'raw moves while requests run; compare fmt values');
  chk('frontier tokens (Claude)', scr.tPrem, fmt(a.results.frontier), rw.claude_tokens);
  chk('total', scr.tTot, fmt(a.results.total), rw.home_total + rw.claude_tokens);
  chk('home requests', scr.homeReq, String(a.home.requests), rw.recorder_requests);
  chk('items done (Factory checks passed today)', scr.tItems, String(a.results.items.total), rw.items);
  chk('chats', scr.tChats, String(a.results.chats.total), null, 'Studio runs (data/runs.jsonl) + Claude Code prompts');
  res.screen_final = scr; res.raw = rw;
  await snap('live-after');
  // 3. simulated, All firing
  await fr().click('#modeSim'); await fr().click('[data-sc="firing"]'); await p.waitForTimeout(6000); await snap('simulated-firing');
  res.sim = await read(); await fr().click('#modeLive'); await p.waitForTimeout(3000); res.back_to_live = (await read()).badge;
  // 4. the other tabs still work
  res.tabs = {};
  for (const v of ['runs', 'bots', 'schedule', 'artifacts', 'repos', 'settings']) { await p.click(`#rail .rl[data-view="${v}"]`); await p.waitForTimeout(1500);
    res.tabs[v] = await p.evaluate(() => ({ view: document.getElementById('app').dataset.view, text: (document.querySelector('#page') || document.body).innerText.slice(0, 80).replace(/\s+/g, ' '), list: (document.getElementById('list') || {}).innerText ? document.getElementById('list').innerText.slice(0, 120).replace(/\s+/g, ' ') : '' })); }
  await p.click('#rail .rl[data-view="bots"]'); await p.waitForTimeout(1200); res.habanero_in_bots = await p.evaluate(() => /habanero/i.test(document.getElementById('list').innerText)); await p.screenshot({ path: path.join(out, 'tab-bots.png') });
  await p.click('#rail .rl[data-view="viewport"]'); await p.waitForTimeout(3000);
  // 5. /studio redirects to /
  const r = await fetch(B + '/studio', { headers: { cookie: 'studio_k=' + KEY }, redirect: 'manual' }); res.studio_redirect = { status: r.status, location: r.headers.get('location') };
  await b.close();
  fs.writeFileSync(path.join(out, 'live-check.json'), JSON.stringify(res, null, 1));
  console.log(JSON.stringify({ landing: res.landing, busy: !!busy, orb, checks: res.checks, sim: res.sim.badge, back: res.back_to_live, tabs: Object.fromEntries(Object.entries(res.tabs).map(([k, v]) => [k, v.view])), bots: res.habanero_in_bots, redirect: res.studio_redirect, console: res.console }, null, 1));
})().catch((e) => { console.error('FAILED', e.stack); process.exit(1); });
