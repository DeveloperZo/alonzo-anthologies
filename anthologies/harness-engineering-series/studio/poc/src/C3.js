'use strict';
/* POC C3: River. Left to right: callers -> routes -> what got done. Ribbon width = tokens. Machines are small tags on each caller. */
(() => {
  const s = Sim.create(); UI.controls(s);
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
        ribbon(c, curve([450, y], tgt), Math.max(3, Math.min(30, 4 + Math.sqrt(tot) / 28)), cl.route === 'home' ? C.homeL : C.premL, cl.route === 'home' ? C.home : C.prem, act ? .55 : .25, Math.max(act ? 5 : 0, Math.min(30, Math.round((ema[cl.id] || 0) / 30))), t, cl.id.length);
      }
    }
    // route -> out ribbons
    ribbon(c, curve([HOMEN.x + HOMEN.w, HOMEN.y + 150], [OUT.x, 300]), Math.max(4, Math.min(60, 4 + Math.sqrt(home) / 12)), C.homeL, C.home, .5, Math.min(40, Math.round(hs / 8)), t, 3);
    for (const [m, b] of Object.entries(MOD)) { const info = s.models[m]; if (!info) continue; ribbon(c, curve([b.x + b.w, b.y + 45], [OUT.x, 640]), Math.max(3, Math.min(34, 4 + Math.sqrt(info.tok) / 16)), C.premL, C.prem, t - info.last < 3 ? .55 : .25, t - info.last < 3 ? 14 : 0, t, m.length); }
    // output
    T(c, fmtN(home >= 1e6 ? home : Math.round(home)), 1560, 330, 80, C.home, 'right', 800); T(c, 'home tokens, free', 1560, 360, 16, C.mute, 'right', 600);
    T(c, fmtN(s.tot.items), 1560, 460, 60, C.ink, 'right', 800); T(c, 'items done', 1560, 488, 16, C.mute, 'right', 600);
    T(c, s.KINDS.map(k => k + ' ' + s.kinds[k]).join(' \u00b7 '), 1560, 514, 13, C.mute, 'right');
    T(c, fmt(prem), 1560, 620, 44, C.prem, 'right', 800); T(c, 'premium tokens', 1560, 646, 16, C.mute, 'right', 600);
    const rows = []; for (const [who, o] of Object.entries(pb)) for (const [what, v] of Object.entries(o.what)) rows.push([who, what, v]); rows.sort((a, b) => b[2] - a[2]);
    if (!rows.length) T(c, 'spent on: nothing yet', 1560, 674, 14, C.grey, 'right');
    if (rows.length) T(c, 'spent on', 1560, 674, 12, C.mute, 'right', 700);
    rows.slice(0, 4).forEach(([who, what, v], i) => { T(c, who + ': ' + what + '  ' + fmt(v), 1560, 696 + i * 22, 14, C.ink, 'right', 600); });
    T(c, 'ribbon width = tokens so far \u00b7 moving dots = tokens per second', 1560, 870, 13, C.mute, 'right');
  }
  draw.pageBg = C.bg1;
  UI.run(document.getElementById('c'), s, draw);
})();
