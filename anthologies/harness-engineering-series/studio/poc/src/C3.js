'use strict';
/* POC C3: River. Left to right: callers -> routes -> what got done. Ribbon width = tokens. Machines are small tags on each caller. */
(() => {
  const s = Sim.create(new URLSearchParams(location.search).get('s') || 'moderate'); s.visible = ['barely', 'moderate', 'firing']; UI.controls(s);
  const { T, RR, fmt, fmtN } = UI;
  const C = { bg0: '#eef4fb', bg1: '#f8fafc', ink: '#1d3557', mute: '#6b7c93', home: '#2f6fd6', homeL: '#9cc0f5', prem: '#e8743b', premL: '#f6c3a6', green: '#2eb872', grey: '#a8b3c2', red: '#e5484d' };
  const ORDER = ['factory@lemonpepper', 'studio@lemonpepper', 'claude@lemonpepper', 'kiro@lemonpepper', 'studio@limesalt', 'claude@limesalt', 'factory@cinnamonsugar'];
  const ROWY = id => 222 + ORDER.indexOf(id) * 88;
  const HOMEN = { x: 640, y: 190, w: 260, h: 330 }, MOD = { 'claude-opus-5-5': { x: 640, y: 570, w: 260, h: 90 }, 'claude-sonnet-5-5': { x: 640, y: 690, w: 260, h: 90 } };
  const OUT = { x: 1130 };
  const ema = {}, lastTot = {};
  function bez(p, u) { const v = 1 - u, a = v * v * v, b = 3 * v * v * u, d = 3 * v * u * u, e = u * u * u; return [a * p[0][0] + b * p[1][0] + d * p[2][0] + e * p[3][0], a * p[0][1] + b * p[1][1] + d * p[2][1] + e * p[3][1]]; }
  const curve = (a, b) => { const dx = (b[0] - a[0]) * .5; return [a, [a[0] + dx, a[1]], [b[0] - dx, b[1]], b]; };
  function ribbon(c, p, w, col, dot, alpha, n, t, seed) {
    c.strokeStyle = col; c.globalAlpha = alpha; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(...p[0]); c.bezierCurveTo(...p[1], ...p[2], ...p[3]); c.stroke(); c.globalAlpha = 1;
    for (let i = 0; i < n; i++) { const u = (t * .16 + i / n + seed * .13) % 1, [x, y] = bez(p, u); c.fillStyle = dot; c.globalAlpha = .85; c.beginPath(); c.arc(x, y + Math.sin(i * 12.9 + seed) * w * .25, 2.6, 0, 7); c.fill(); }
    c.globalAlpha = 1;
  }
  const P = {}, mr = {}, ml = {};
  // thick glowing stream: width and brightness follow the live rate (tok/s); a bright pulse runs along it
  function stream(c, p, rate, full, col, on, maxW, t) {
    const f = Math.min(1, Math.sqrt(Math.max(0, rate) / full)), w = 6 + f * maxW, path = () => { c.beginPath(); c.moveTo(...p[0]); c.bezierCurveTo(...p[1], ...p[2], ...p[3]); };
    c.save(); c.lineCap = 'round';
    c.strokeStyle = col; c.globalAlpha = .08; c.lineWidth = w + 2; path(); c.stroke();
    if (on && f > 0) {
      c.shadowColor = col; c.shadowBlur = 10 + f * 26; c.globalAlpha = .25 + f * .45; c.lineWidth = w; path(); c.stroke(); c.shadowBlur = 0;
      c.globalAlpha = .35 + f * .5; c.strokeStyle = '#fff'; c.lineWidth = Math.max(1.5, w * .22); c.setLineDash([18, 26]); c.lineDashOffset = -t * (60 + f * 160); path(); c.stroke();
    }
    c.restore();
  }
  function packet(c, [x, y], r, col) { c.save(); c.shadowColor = col; c.shadowBlur = 12; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.shadowBlur = 0; c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(x - r * .3, y - r * .3, r * .35, 0, 7); c.fill(); c.restore(); }
  const PILE = { x: 1236, y: 414, cols: 19, h: 130 }; PILE.cap = PILE.cols * Math.floor(PILE.h / 17);
  const KC = { summarize: '#3b82c4', lintfix: '#c99a1a', testgen: '#2e9e62', docs: '#8a5cc7', review: '#d0603a', run: '#5b6b82' };
  const KL = { summarize: 'S', lintfix: 'L', testgen: 'T', docs: 'D', review: 'R', run: '\u25b8' }, KN = { run: 'studio runs', summarize: 'summary', lintfix: 'lint', testgen: 'tests', docs: 'docs', review: 'review' };
  const COLS = { x: 1090, y: 640, h: 150 };
  const TANK = { x: 1090, y: 200, w: 110, h: 300 }, shown = { home: 0, prem: 0, cap: 1e5 };
  const niceCap = v => { const p = Math.pow(10, Math.floor(Math.log10(Math.max(1e4, v)))); for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p; return 10 * p; };
  function tank(c, b, f, col, t) {
    f = Math.max(0, Math.min(1, f)); const top = b.y + b.h * (1 - f);
    c.save(); RR(c, b.x, b.y, b.w, b.h, 16); c.fillStyle = '#fff'; c.fill(); c.clip();
    const g = c.createLinearGradient(0, top, 0, b.y + b.h); g.addColorStop(0, col); g.addColorStop(1, '#173f86'); c.fillStyle = g; c.globalAlpha = .9;
    c.beginPath(); c.moveTo(b.x, b.y + b.h); for (let x = 0; x <= b.w; x += 4) c.lineTo(b.x + x, top + Math.sin(x / 14 + t * 3) * 3); c.lineTo(b.x + b.w, b.y + b.h); c.fill();
    c.globalAlpha = .25; c.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { const yy = b.y + b.h - ((t * 40 + i * 53) % (b.h * f + 1)); c.beginPath(); c.arc(b.x + 18 + (i * 37) % (b.w - 30), yy, 3, 0, 7); c.fill(); }
    c.restore(); c.strokeStyle = col; c.lineWidth = 3; RR(c, b.x, b.y, b.w, b.h, 16); c.stroke();
    c.fillStyle = 'rgba(29,53,87,.25)'; for (let i = 1; i < 4; i++) c.fillRect(b.x + b.w - 14, b.y + b.h * i / 4, 14, 1.5);
  }
  function spark(c, v, x, y, w, h, col) {
    const mx = Math.max(1, ...v), bw = w / v.length; c.fillStyle = col;
    v.forEach((a, i) => { const hh = Math.max(1.5, h * a / mx); c.globalAlpha = i === v.length - 1 ? 1 : .55; RR(c, x + i * bw + 1, y + h - hh, bw - 3, hh, 2); c.fill(); }); c.globalAlpha = 1;
  }
  function card(c, b, col, on) { c.save(); c.shadowColor = 'rgba(29,53,87,.10)'; c.shadowBlur = 26; c.shadowOffsetY = 8; c.fillStyle = '#fff'; RR(c, b.x, b.y, b.w, b.h, 22); c.fill(); c.restore(); c.strokeStyle = on ? col : C.grey; c.lineWidth = on ? 3 : 2; RR(c, b.x, b.y, b.w, b.h, 22); c.stroke(); }
  function draw(c, W, H, t, dt) {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, C.bg0); g.addColorStop(1, C.bg1); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (const cl of s.callers) { const tot = cl.home + cl.prem, d = Math.max(0, tot - (lastTot[cl.id] ?? tot)); lastTot[cl.id] = tot; ema[cl.id] = (ema[cl.id] || 0) + ((dt > 0 ? d / dt : 0) - (ema[cl.id] || 0)) * Math.min(1, dt * .8); }
    const hs = s.rate('homeGen', 10), ps = s.rate('premGen', 10), home = s.tot.homeGen + s.tot.homePrompt, prem = s.tot.premGen + s.tot.premPrompt, share = home / Math.max(1, home + prem);
    const active = s.callers.filter(cl => s.machine(cl.origin).on && s.isActive(cl)); const pb = s.premBy(); let top = null; for (const [who, o] of Object.entries(pb)) for (const [what, v] of Object.entries(o.what)) if (!top || v > top[2]) top = [who, what, v];
    let head;
    if (s.slotsBusy === 4 && s.queueLen > 0) head = `All 4 home slots are busy, and ${s.queueLen} request${s.queueLen > 1 ? 's are' : ' is'} waiting.`;
    else if (ps > hs && top) head = `${top[0]} is spending premium tokens on ${top[1]}.`;
    else if (!active.length) head = 'Quiet. Nothing is running right now.';
    else head = `${active.length} caller${active.length > 1 ? 's are' : ' is'} active. ${Math.round(100 * share)}% of tokens are free.`;
    T(c, head, 60, 80, 32, C.ink, 'left', 700); T(c, 'SIMULATED', 60, 110, 14, C.prem, 'left', 800);
    T(c, 'callers', 60, 160, 15, C.mute, 'left', 700); T(c, 'routes', HOMEN.x, 160, 15, C.mute, 'left', 700); T(c, 'what got done', OUT.x + 20, 160, 15, C.mute, 'left', 700);
    // home node (habaneropowder)
    card(c, HOMEN, C.home, true);
    T(c, 'habaneropowder', HOMEN.x + 24, HOMEN.y + 42, 22, C.ink, 'left', 800); T(c, 'home model on habanero', HOMEN.x + 24, HOMEN.y + 66, 14, C.mute);
    for (let i = 0; i < 4; i++) { const r = s.slots[i], x = HOMEN.x + 24 + i * 58, y = HOMEN.y + 92; c.fillStyle = '#e3ebf6'; RR(c, x, y, 50, 70, 10); c.fill(); if (r) { const f = r.done / r.gen; c.fillStyle = C.home; RR(c, x, y + 70 * (1 - f), 50, 70 * f, 10); c.fill(); } T(c, 'slot ' + (i + 1), x + 25, y + 90, 12, C.mute, 'center', 600); }
    T(c, s.slotsBusy + ' of 4 slots busy', HOMEN.x + 24, HOMEN.y + 216, 16, C.ink, 'left', 700); T(c, fmt(home) + ' tokens', HOMEN.x + 24, HOMEN.y + 244, 18, C.home, 'left', 800);
    if (s.queueLen) { for (let i = 0; i < Math.min(12, s.queueLen); i++) { c.fillStyle = C.red; c.beginPath(); c.arc(HOMEN.x + 30 + (i % 6) * 12, HOMEN.y + HOMEN.h - 44 + Math.floor(i / 6) * 12, 4, 0, 7); c.fill(); } T(c, s.queueLen + ' waiting', HOMEN.x + 112, HOMEN.y + HOMEN.h - 34, 14, C.red, 'left', 700); }
    for (const [m, b] of Object.entries(MOD)) { const info = s.models[m], act = info && t - info.last < 3; card(c, b, C.prem, act); T(c, m, b.x + 24, b.y + 36, 18, act ? C.prem : C.ink, 'left', 800); T(c, info ? fmt(info.tok) + ' tokens out' : 'no calls', b.x + 24, b.y + 62, 14, C.mute, 'left', 600); }
    T(c, 'frontier, in the cloud', 640, 555, 13, C.prem, 'left', 700);
    // callers rows
    for (const id of ORDER) {
      const cl = s.caller(id), m = s.machine(cl.origin), y = ROWY(id), x = 90;
      if (!m.exists) { T(c, 'cinnamonsugar', 60, y + 6, 16, C.grey, 'left', 600); T(c, 'room for a 4th machine', 60, y + 28, 13, C.grey); continue; }
      const act = m.on && s.isActive(cl), col = cl.route === 'home' ? C.home : C.prem;
      if (act) { c.fillStyle = cl.route === 'home' ? 'rgba(47,111,214,.12)' : 'rgba(232,116,59,.12)'; c.beginPath(); c.arc(x, y, 33 + Math.sin(t * 3) * 2, 0, 7); c.fill(); }
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 25, 0, 7); c.fill(); c.strokeStyle = act ? col : C.grey; c.lineWidth = act ? 4 : 2; c.stroke(); T(c, cl.name[0], x, y + 8, 21, act ? col : C.grey, 'center', 800);
      T(c, cl.name, x + 40, y - 4, 17, act ? C.ink : C.mute, 'left', 700);
      c.font = '700 12px "Segoe UI",system-ui,sans-serif'; const tw = c.measureText(cl.origin + (m.on ? '' : ' (offline)')).width + 18; c.fillStyle = m.on ? '#e3f6ec' : '#eceff3'; RR(c, x + 40, y + 6, tw, 20, 10); c.fill(); T(c, cl.origin + (m.on ? '' : ' (offline)'), x + 49, y + 21, 12, m.on ? '#1f8a54' : C.mute, 'left', 700);
      T(c, fmt(cl.route === 'home' ? cl.home : cl.prem) + ' tok', 430, y + 5, 14, C.mute, 'right', 600);
      if (m.on && (cl.route === 'home' ? cl.home : cl.prem) > 0 || act) {
        const tot = cl.route === 'home' ? cl.home : cl.prem, tgt = cl.route === 'home' ? [HOMEN.x, HOMEN.y + 60 + ORDER.indexOf(id) * 38] : [MOD[cl.model].x, MOD[cl.model].y + 45];
        const pp = curve([450, y], tgt); P[cl.id] = pp; stream(c, pp, ema[cl.id] || 0, 1500, cl.route === 'home' ? C.home : C.prem, act, 26, t);
      }
    }
    // route -> out ribbons
    P.homeOut = curve([HOMEN.x + HOMEN.w, HOMEN.y + 150], [TANK.x, 300]); stream(c, P.homeOut, hs, 220, C.home, hs > 1, 40, t);
    for (const [m, b] of Object.entries(MOD)) { const info = s.models[m]; P[m] = curve([b.x + b.w, b.y + 45], [COLS.x, COLS.y + COLS.h - 40]); if (!info) continue; mr[m] = (mr[m] || 0) + ((info.tok - (ml[m] ?? info.tok)) / Math.max(dt, 1e-3) - (mr[m] || 0)) * Math.min(1, dt * .8); ml[m] = info.tok; stream(c, P[m], mr[m], 400, C.prem, t - info.last < 3, 28, t); }
    // token packets: one per live request, sized by request size (prompt going in, output coming back)
    for (const r of s.reqs) {
      const col = r.route === 'home' ? C.home : C.prem;
      if (r.phase === 'go' && P[r.caller.id]) packet(c, bez(P[r.caller.id], Math.min(1, r.t / r.dur)), 3 + Math.min(11, Math.sqrt(r.prompt) / 16), col);
      else if (r.phase === 'back') { const q = r.route === 'home' ? P.homeOut : P[r.model]; if (q) packet(c, bez(q, Math.min(1, r.t / r.dur)), 3 + Math.min(9, Math.sqrt(r.gen) / 5), col); }
    }
    // output
    // home reservoir: fills as home tokens arrive; counter ticks up; sparkline = home tokens per 10 s, last 3 min
    shown.home += (home - shown.home) * Math.min(1, dt * 4);
    const cap = niceCap(Math.max(home, prem) * 1.15); shown.cap += (cap - shown.cap) * Math.min(1, dt * 2);
    tank(c, TANK, shown.home / shown.cap, C.home, t);
    T(c, 'full = ' + fmt(cap), TANK.x + TANK.w / 2, TANK.y - 10, 11, C.mute, 'center', 600);
    T(c, fmtN(shown.home), 1560, 268, 60, C.home, 'right', 800); T(c, 'home tokens, free', 1560, 294, 16, C.mute, 'right', 600);
    spark(c, s.buckets('home', 18, 10), 1300, 304, 260, 44, C.home); T(c, 'per 10 s, last 3 min', 1560, 364, 12, C.mute, 'right', 600);
    // finished items pile: one tile per item (or per N when the pile is full), new ones drop in
    const done = s.log.filter(e => e.route === 'home' && e.pass), per = s.tot.items > PILE.cap ? Math.ceil(s.tot.items / PILE.cap / 5) * 5 : 1, nT = Math.ceil(s.tot.items / per);
    T(c, fmtN(s.tot.items), 1230, 404, 30, C.ink, 'left', 800); c.font = '800 30px "Segoe UI",system-ui,sans-serif'; const iw = c.measureText(fmtN(s.tot.items)).width;
    T(c, 'items done' + (s.failed ? ' \u00b7 ' + s.failed + ' failed' : '') + (per > 1 ? ' \u00b7 1 tile = ' + per : ''), 1238 + iw, 404, 14, C.mute, 'left', 600);
    for (let i = 0; i < Math.min(nT, PILE.cap); i++) {
      const col = i % PILE.cols, row = Math.floor(i / PILE.cols), x = PILE.x + col * 17, y0 = PILE.y + PILE.h - 16 - row * 17;
      const e = per === 1 ? done[nT - 1 - i] : null, kind = e ? e.kind : s.KINDS[i % 5], age = e ? s.t - e.t : 9, y = y0 - Math.max(0, 1 - age / .5) * 60;
      c.globalAlpha = Math.min(1, .3 + age * 2); c.fillStyle = KC[kind] || C.home; RR(c, x, y, 15, 15, 3); c.fill(); T(c, KL[kind] || '?', x + 7.5, y + 11.5, 10, '#fff', 'center', 800); c.globalAlpha = 1;
    }
    let lx = 1560; for (const k of ['run', ...[...s.KINDS].reverse()]) { const str = KN[k] + ' ' + s.kinds[k]; c.font = '600 12px "Segoe UI",system-ui,sans-serif'; const w2 = c.measureText(str).width; T(c, str, lx, 568, 12, C.mute, 'right', 600); c.fillStyle = KC[k]; RR(c, lx - w2 - 14, 558, 10, 10, 2); c.fill(); lx -= w2 + 22; }
    // home vs premium: two columns on one scale, with share and items per million tokens
    shown.prem += (prem - shown.prem) * Math.min(1, dt * 4);
    const mxv = Math.max(1, shown.home, shown.prem), pi = s.tot.premItems || 0, tot2 = Math.max(1, home + prem);
    [['premium', shown.prem, prem, pi, C.prem, COLS.x], ['home', shown.home, home, s.tot.items, C.home, COLS.x + 84]].forEach(([nm, v, real, it, col, x]) => {
      const hh = Math.max(2, COLS.h * v / mxv), y = COLS.y + COLS.h - hh;
      c.fillStyle = '#e8eef6'; RR(c, x, COLS.y, 56, COLS.h, 8); c.fill();
      c.save(); c.shadowColor = col; c.shadowBlur = 14; c.fillStyle = col; RR(c, x, y, 56, hh, 8); c.fill(); c.restore();
      T(c, fmt(v), x + 28, y - 8, 15, col, 'center', 800);
      T(c, nm + ' ' + Math.round(100 * real / tot2) + '%', x + 28, COLS.y + COLS.h + 20, 13, C.ink, 'center', 700);
      T(c, real > 0 ? fmtN(it / (real / 1e6)) + ' items/M' : '-', x + 28, COLS.y + COLS.h + 38, 12, C.mute, 'center', 600);
    });
    T(c, fmtN(shown.prem), 1560, 624, 34, C.prem, 'right', 800); T(c, 'premium tokens, paid', 1560, 646, 14, C.mute, 'right', 600);
    const rows = []; for (const [who, o] of Object.entries(pb)) for (const [what, v] of Object.entries(o.what)) rows.push([who, what, v]); rows.sort((a, b) => b[2] - a[2]);
    if (!rows.length) T(c, 'spent on: nothing yet', 1560, 674, 14, C.grey, 'right');
    if (rows.length) T(c, 'spent on', 1560, 674, 12, C.mute, 'right', 700);
    rows.slice(0, 4).forEach(([who, what, v], i) => { T(c, who + ': ' + what + '  ' + fmt(v), 1560, 696 + i * 22, 14, C.ink, 'right', 600); });
    T(c, 'click a caller, a route or the items to see detail \u00b7 stream width = tokens per second now \u00b7 balls = requests, sized by tokens', 1560, 870, 13, C.mute, 'right');
  }
  draw.pageBg = C.bg1;
  UI.run(document.getElementById('c'), s, draw);

  // ---- drill-down drawer (one level): click a caller, a route, or the items pile ----
  const st = document.createElement('style');
  st.textContent = `#dr{position:fixed;top:0;right:0;bottom:56px;width:400px;background:#fff;border-left:1px solid #d5deea;box-shadow:-12px 0 40px rgba(29,53,87,.14);font:14px "Segoe UI",system-ui,sans-serif;color:#1d3557;transform:translateX(105%);transition:transform .22s ease;z-index:6;display:flex;flex-direction:column}
#dr.open{transform:none}#dr header{display:flex;align-items:center;gap:10px;padding:16px 18px 10px;border-bottom:1px solid #eef3f9}#dr h2{margin:0;font-size:19px;flex:1}#dr .x{font:inherit;font-size:20px;line-height:1;border:1px solid #d5deea;background:#f5f8fc;border-radius:8px;width:34px;height:34px;cursor:pointer;color:#1d3557}
#dr .b{overflow:auto;padding:12px 18px 18px}#dr .sub{color:#6b7c93;font-size:13px;margin-top:2px}#dr h3{font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:#6b7c93;margin:16px 0 6px}
#dr table{width:100%;border-collapse:collapse;font-size:13px}#dr td{padding:5px 4px;border-bottom:1px solid #eef3f9}#dr td.n{text-align:right;font-variant-numeric:tabular-nums}#dr .k{display:inline-block;width:16px;height:16px;border-radius:3px;color:#fff;font-size:10px;font-weight:800;text-align:center;line-height:16px;margin-right:6px}
#dr .big{font-size:28px;font-weight:800}#dr .row{display:flex;gap:18px}#dr .bar{height:8px;background:#e8eef6;border-radius:4px;overflow:hidden}#dr .bar i{display:block;height:100%;background:#2f6fd6}`;
  document.head.appendChild(st);
  const dr = document.createElement('aside'); dr.id = 'dr'; dr.setAttribute('aria-label', 'Details'); dr.innerHTML = '<header><h2 id="drt"></h2><button class="x" aria-label="Close details" title="Close (Esc)">\u00d7</button></header><div class="b" id="drb"></div>'; document.body.appendChild(dr);
  let sel = null;
  const esc = v => String(v).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const chip = k => `<span class="k" style="background:${KC[k] || '#e8743b'}">${KL[k] || '$'}</span>`;
  const sparkSvg = (v, col) => { const mx = Math.max(1, ...v), w = 360 / Math.max(1, v.length); return `<svg width="360" height="60" role="img" aria-label="tokens per 10 seconds">${v.map((a, i) => `<rect x="${i * w + 1}" y="${60 - Math.max(1, 58 * a / mx)}" width="${w - 2}" height="${Math.max(1, 58 * a / mx)}" rx="2" fill="${col}" opacity="${i === v.length - 1 ? 1 : .6}"/>`).join('')}</svg>`; };
  const reqRows = list => list.length ? '<table>' + list.map(e => `<tr><td>${chip(e.route === 'home' ? e.kind : '$')}${esc(e.kind)}</td><td>${esc(e.caller)}</td><td class="n">${fmt(e.prompt + e.gen)} tok</td><td>${e.route === 'home' ? (e.pass ? 'passed' : 'failed') : 'paid'}</td></tr>`).join('') + '</table>' : '<div class="sub">nothing yet</div>';
  function render() {
    if (!sel) return; let t = '', h = '';
    if (sel.type === 'caller') {
      const cl = s.caller(sel.id), m = s.machine(cl.origin), d = []; for (let i = Math.max(1, cl.h.length - 180); i < cl.h.length; i += 10) d.push(Math.max(0, cl.h[Math.min(cl.h.length - 1, i + 9)] - cl.h[i - 1]));
      t = cl.name; h = `<div class="sub">on ${esc(cl.origin)}${m.on ? '' : ' (offline)'} \u2192 ${cl.route === 'home' ? 'habaneropowder (home)' : esc(cl.model) + ' (premium)'}</div>
<div class="row" style="margin-top:12px"><div><div class="big" style="color:${cl.route === 'home' ? C.home : C.prem}">${fmt(cl.route === 'home' ? cl.home : cl.prem)}</div><div class="sub">tokens</div></div><div><div class="big">${cl.route === 'home' ? cl.items : s.log.filter(e => e.callerId === cl.id).length}</div><div class="sub">${cl.route === 'home' ? 'items done' : 'requests'}</div></div><div><div class="big">${cl.inflight}</div><div class="sub">in flight</div></div></div>
<h3>Tokens per 10 s, last 3 min</h3>${sparkSvg(d.length ? d : [0], cl.route === 'home' ? C.home : C.prem)}<h3>Recent requests</h3>${reqRows(s.log.filter(e => e.callerId === cl.id).slice(0, 12))}`;
    } else if (sel.type === 'home') {
      const q = {}; s.reqs.filter(r => r.phase === 'wait').forEach(r => q[r.caller.name + ' (' + r.caller.origin + ')'] = (q[r.caller.name + ' (' + r.caller.origin + ')'] || 0) + 1);
      t = 'habaneropowder'; h = `<div class="sub">home model on habanero \u00b7 4 slots \u00b7 ${fmtN(s.rate('homeGen', 10))} tok/s now</div><h3>Slots</h3><table>${s.slots.map((r, i) => `<tr><td>slot ${i + 1}</td><td>${r ? chip(r.kind) + esc(r.caller.name) : '<span class="sub">idle</span>'}</td><td style="width:90px"><div class="bar"><i style="width:${r ? Math.round(100 * r.done / r.gen) : 0}%"></i></div></td><td class="n">${s.slotStat[i].n} done</td></tr>`).join('')}</table>
<h3>Queue: ${s.queueLen} waiting</h3>${Object.keys(q).length ? '<table>' + Object.entries(q).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="n">${v}</td></tr>`).join('') + '</table>' : '<div class="sub">empty</div>'}
<h3>Callers on this route</h3><table>${s.callers.filter(c2 => c2.route === 'home' && c2.home > 0).map(c2 => `<tr><td>${esc(c2.name)}</td><td>${esc(c2.origin)}</td><td class="n">${fmt(c2.home)} tok</td><td class="n">${c2.items} items</td></tr>`).join('')}</table>`;
    } else if (sel.type === 'model') {
      const info = s.models[sel.id]; t = sel.id; h = `<div class="sub">premium model in the cloud \u00b7 ${info ? fmt(info.tok) + ' tokens out' : 'no calls yet'}</div><h3>Callers on this route</h3><table>${s.callers.filter(c2 => c2.model === sel.id && c2.prem > 0).map(c2 => `<tr><td>${esc(c2.name)}</td><td>${esc(c2.origin)}</td><td class="n">${fmt(c2.prem)} tok</td></tr>`).join('') || '<tr><td class="sub">none yet</td></tr>'}</table><h3>Recent requests</h3>${reqRows(s.log.filter(e => e.model === sel.id).slice(0, 12))}`;
    } else if (sel.type === 'items') {
      t = 'Items done'; h = `<div class="sub">${fmtN(s.tot.items)} passed \u00b7 ${s.failed} failed checks \u00b7 home model only</div><h3>Recent items</h3>${reqRows(s.log.filter(e => e.route === 'home').slice(0, 20))}`;
    }
    document.getElementById('drt').textContent = t; document.getElementById('drb').innerHTML = h;
  }
  function open(x) { sel = x; render(); dr.classList.add('open'); }
  function close() { sel = null; dr.classList.remove('open'); }
  dr.querySelector('.x').onclick = close; addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  setInterval(render, 600);
  function hit(px, py) {
    const [x, y] = window.__poc.pt(px, py);
    for (const id of ORDER) { const cl = s.caller(id); if (s.machine(cl.origin).exists && x > 55 && x < 440 && Math.abs(y - ROWY(id)) < 36) return { type: 'caller', id }; }
    if (x > HOMEN.x && x < HOMEN.x + HOMEN.w && y > HOMEN.y && y < HOMEN.y + HOMEN.h) return { type: 'home' };
    for (const [m, b] of Object.entries(MOD)) if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) return { type: 'model', id: m };
    if (x > 1220 && x < 1565 && y > 380 && y < 575) return { type: 'items' };
    return null;
  }
  const cv = document.getElementById('c');
  cv.addEventListener('click', e => { const h = hit(e.clientX, e.clientY); if (h) open(h); else close(); });
  cv.addEventListener('mousemove', e => { cv.style.cursor = hit(e.clientX, e.clientY) ? 'pointer' : 'default'; });
  window.__poc.open = open;
})();
