// Day history in the Viewport on live 4321, signed in with the saved cookie: drag the line on the day strip to three times of
// today, read the totals on screen, and compare them with the recorder's records, Claude Code's transcripts and Factory's usage
// file summed from midnight to that time (read here, without Studio). Then Play at 600x and Live. Keys never printed.
// Usage: node qa/history-check.js <out-dir> HH:MM HH:MM HH:MM
const fs = require('fs'), os = require('os'), path = require('path');
process.env.PLAYWRIGHT_BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(__dirname, '..', '.browsers');
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
const SEC = path.join(os.homedir(), '.studio', 'secrets'), rd = (f) => fs.readFileSync(path.join(SEC, f), 'utf8').trim();
const [out, ...times] = process.argv.slice(2), B = 'http://127.0.0.1:4321';
const fmt = (n) => n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'k' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : Math.round(n) + '';
const mid = new Date(); mid.setHours(0, 0, 0, 0); const lo = mid.getTime() / 1000, day = new Date().toLocaleDateString('sv-SE');
async function rawTo(T) {
  const rq = (await (await fetch('http://100.99.221.23:4390/h/requests?day=' + day, { headers: { authorization: 'Bearer ' + rd('viewport-history-key') } })).json()).requests.filter((x) => x.t1 <= T);
  const msgs = new Map(); const walk = (d, dep) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (dep < 3) walk(p, dep + 1); continue; }
    if (!e.name.endsWith('.jsonl') || fs.statSync(p).mtimeMs < mid.getTime()) continue;
    for (const l of fs.readFileSync(p, 'utf8').split('\n')) { if (!l.includes('"usage"')) continue; let j; try { j = JSON.parse(l); } catch { continue; } const m = j.message, u = m && m.usage, t = Date.parse(j.timestamp) / 1000;
      if (!u || !m.model || m.model === '<synthetic>' || !(t >= lo && t <= T)) continue; const k = (m.id || '') + (j.requestId || ''); msgs.set(k, Math.max(msgs.get(k) || 0, (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.output_tokens || 0))); } } };
  walk(path.join(os.homedir(), '.claude', 'projects'), 0);
  const items = fs.readFileSync('F:/Programming/williams-home-library/Factory/pipelines/runs/usage.jsonl', 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((u) => u.t1 >= lo && u.t1 <= T && u.check === true).length;
  const home = rq.reduce((a, x) => a + x.prompt + x.gen, 0), claude = [...msgs.values()].reduce((a, v) => a + v, 0);
  return { home, requests: rq.length, claude, total: home + claude, items };
}
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const res = { at: new Date().toISOString(), points: [], console: [] };
  const b = await chromium.launch(), c0 = await b.newContext(); await (await c0.newPage()).goto(rd('studio-login-4321.url')); const state = await c0.storageState(); await c0.close();
  const p = await (await b.newContext({ storageState: state, viewport: { width: 1600, height: 1000 } })).newPage();
  p.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && res.console.push(m.type() + ': ' + m.text())); p.on('pageerror', (e) => res.console.push('pageerror: ' + e.message));
  await p.goto(B + '/'); await p.waitForTimeout(7000);
  const fr = p.frame({ url: /layers\.html/ }), strip = await fr.$('#strip'), box = await strip.boundingBox();
  const read = () => fr.evaluate(() => { const t = (id) => (document.getElementById(id) || {}).textContent || '';
    return { headline: t('headline'), clock: t('hClock'), cap: document.querySelector('#res-total .cap').textContent, tTot: t('tTot'), tHome: t('tHome'), tPrem: t('tPrem'), homeReq: t('homeReq'), tItems: t('tItems'), homeRate: t('homeRate'), fault: document.getElementById('fault').hidden ? '' : t('fault') }; });
  for (const [k, hm] of times.entries()) {
    const [H, M] = hm.split(/[:-]/).map(Number), T = lo + H * 3600 + M * 60, x = box.x + (T - lo) / 86400 * box.width, y = box.y + box.height / 2;
    // drag: press a little earlier and pull the line to the time
    await p.mouse.move(x - 40, y); await p.mouse.down(); await p.mouse.move(x - 15, y, { steps: 4 }); await p.mouse.move(x, y, { steps: 3 }); await p.mouse.up(); await p.waitForTimeout(2500);
    const at = await fr.evaluate(() => HS.at), scr = await read(), raw = await rawTo(at), f = path.join(out, `history-${hm.replace(/[:-]/, '')}.png`); await p.screenshot({ path: f });
    res.points.push({ asked: hm, at, at_local: new Date(at * 1000).toLocaleTimeString('en-US'), screen: scr, raw, shot: f,
      equal: { home: scr.tHome === fmt(raw.home), frontier: scr.tPrem === fmt(raw.claude), total: scr.tTot === fmt(raw.total), requests: scr.homeReq === String(raw.requests), items: scr.tItems === String(raw.items) } });
  }
  // exact check (not rounded): the server's numbers at the last cursor against the raw sums
  const last = res.points[res.points.length - 1]; const j = await (await fetch(B + '/api/viewport/live?at=' + last.at, { headers: { 'x-studio-key': rd('studio-key-4321') } })).json();
  res.exact = { at: last.at, api: { home: j.results.home, requests: j.home.requests, frontier: j.results.frontier, items: j.results.items.total }, raw: last.raw };
  res.exact.equal = j.results.home === last.raw.home && j.home.requests === last.raw.requests && j.results.frontier === last.raw.claude && j.results.items.total === last.raw.items;
  // play at 600x for 3 s, then Live
  await fr.click('[data-hs="600"]'); const t0 = await fr.evaluate(() => HS.at); await fr.click('#hPlay'); await p.waitForTimeout(3000); const t1 = await fr.evaluate(() => HS.at); await fr.click('#hPlay');
  res.play600 = { moved_s: Math.round(t1 - t0), expected: 'about 1800' }; await p.screenshot({ path: path.join(out, 'history-playing.png') });
  await fr.click('#hLive'); await p.waitForTimeout(3000); res.after_live = await read();
  await b.close(); fs.writeFileSync(path.join(out, 'history-check.json'), JSON.stringify(res, null, 1));
  console.log(JSON.stringify({ points: res.points.map((x) => ({ t: x.at_local, headline: x.screen.headline, cap: x.screen.cap, screen: [x.screen.tHome, x.screen.tPrem, x.screen.homeReq, x.screen.tItems], equal: x.equal })), exact: res.exact, play600: res.play600, live: res.after_live.clock, console: res.console }, null, 1));
})().catch((e) => { console.error('FAILED', e.stack); process.exit(1); });
