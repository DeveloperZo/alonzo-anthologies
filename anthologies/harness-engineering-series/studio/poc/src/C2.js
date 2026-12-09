'use strict';
/* POC C2: Floor plan. Machines are big rooms, callers sit inside them, ribbons run between rooms. Home vs premium split is a thin bar along the top. */
(() => {
  const s = Sim.create(); UI.controls(s);
  const { T, RR, fmt, fmtN } = UI;
  const C = { bg0: '#eef4fb', bg1: '#f8fafc', ink: '#1d3557', mute: '#6b7c93', home: '#2f6fd6', homeL: '#9cc0f5', prem: '#e8743b', premL: '#f6c3a6', green: '#2eb872', grey: '#a8b3c2', red: '#e5484d' };
  const ROOM = { limesalt: { x: 40, y: 150, w: 360, h: 260 }, cinnamonsugar: { x: 40, y: 430, w: 360, h: 230 }, lemonpepper: { x: 430, y: 150, w: 500, h: 510 }, habanero: { x: 960, y: 150, w: 600, h: 510 } };
  const STRIP = { x: 430, y: 700, w: 1130, h: 150 };
  const NODE = { 'factory@lemonpepper': [560, 290], 'studio@lemonpepper': [800, 290], 'claude@lemonpepper': [560, 510], 'kiro@lemonpepper': [800, 510], 'studio@limesalt': [100, 290], 'claude@limesalt': [240, 290], 'factory@cinnamonsugar': [210, 540] };
  const HAB = [1260, 360], HUB = [1132, 400], MOD = { 'claude-opus-5-5': [760, 770], 'claude-sonnet-5-5': [1010, 770] };
  const ema = {}, lastTot = {};
  function room(c, id, b, on, exists, sub) {
    c.save();
    if (!exists) { c.setLineDash([10, 8]); c.strokeStyle = C.grey; c.lineWidth = 2; RR(c, b.x, b.y, b.w, b.h, 26); c.stroke(); c.restore(); T(c, id, b.x + 26, b.y + 44, 20, C.grey, 'left', 600); T(c, 'room for a 4th machine', b.x + 26, b.y + 70, 14, C.grey); return; }
    c.shadowColor = 'rgba(29,53,87,.10)'; c.shadowBlur = 30; c.shadowOffsetY = 10; c.fillStyle = on ? '#fff' : 'rgba(255,255,255,.5)'; RR(c, b.x, b.y, b.w, b.h, 26); c.fill(); c.restore();
    c.strokeStyle = on ? 'rgba(46,184,114,.55)' : C.grey; c.lineWidth = 2; if (!on) c.setLineDash([8, 7]); RR(c, b.x, b.y, b.w, b.h, 26); c.stroke(); c.setLineDash([]);
    c.fillStyle = on ? C.green : C.grey; c.beginPath(); c.arc(b.x + 32, b.y + 38, 7, 0, 7); c.fill();
    T(c, id, b.x + 50, b.y + 46, 22, on ? C.ink : C.mute, 'left', 700); if (sub) T(c, sub, b.x + b.w - 24, b.y + 45, 15, C.mute, 'right');
  }
  function bez(p, u) { const v = 1 - u, a = v * v * v, b = 3 * v * v * u, d = 3 * v * u * u, e = u * u * u; return [a * p[0][0] + b * p[1][0] + d * p[2][0] + e * p[3][0], a * p[0][1] + b * p[1][1] + d * p[2][1] + e * p[3][1]]; }
  function path(cl, a) {
    const st = [a[0] + 30, a[1]];
    if (cl.route === 'frontier') { const m = MOD[cl.model]; return cl.origin === 'limesalt' ? [[a[0], a[1] + 30], [a[0], 690], [m[0] - 160, 700], [m[0] - 44, m[1] - 10]] : [[a[0], a[1] + 30], [a[0], 640], [m[0] - 60, 660], [m[0] - 30, m[1] - 44]]; }
    if (cl.origin === 'limesalt') return [[a[0], a[1] - 30], [a[0], 118], [HUB[0] - 100, 118], [HAB[0], HAB[1] - 128]];
    if (cl.origin === 'cinnamonsugar') return [[a[0], a[1] + 30], [a[0], 690], [HUB[0] - 100, 690], [HAB[0] - 60, HAB[1] + 112]];
    return [st, [st[0] + 200, st[1]], [HUB[0] - 120, HUB[1]], HUB];
  }
  function draw(c, W, H, t, dt) {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, C.bg0); g.addColorStop(1, C.bg1); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (const cl of s.callers) { const tot = cl.home + cl.prem, d = Math.max(0, tot - (lastTot[cl.id] ?? tot)); lastTot[cl.id] = tot; ema[cl.id] = (ema[cl.id] || 0) + ((dt > 0 ? d / dt : 0) - (ema[cl.id] || 0)) * Math.min(1, dt * .8); }
    const hs = s.rate('homeGen', 10), ps = s.rate('premGen', 10), home = s.tot.homeGen + s.tot.homePrompt, prem = s.tot.premGen + s.tot.premPrompt, share = home / Math.max(1, home + prem);
    // thin split bar
    c.fillStyle = C.premL; RR(c, 40, 16, 1520, 8, 4); c.fill(); c.fillStyle = C.home; RR(c, 40, 16, Math.max(8, 1520 * share), 8, 4); c.fill();
    T(c, 'home ' + fmt(home) + ' tokens (' + Math.round(share * 100) + '%)', 40, 44, 13, C.home, 'left', 700); T(c, 'premium ' + fmt(prem) + ' tokens', 1560, 44, 13, C.prem, 'right', 700);
    const active = s.callers.filter(cl => s.machine(cl.origin).on && s.isActive(cl)); const pb = s.premBy(); let top = null; for (const [who, o] of Object.entries(pb)) for (const [what, v] of Object.entries(o.what)) if (!top || v > top[2]) top = [who, what, v];
    let head;
    if (s.slotsBusy === 4 && s.queueLen > 0) head = `All 4 home slots are busy, and ${s.queueLen} request${s.queueLen > 1 ? 's are' : ' is'} waiting.`;
    else if (ps > hs && top) head = `${top[0]} is spending premium tokens on ${top[1]}.`;
    else if (!active.length) head = 'Quiet. Nothing is running right now.';
    else head = `${active.length} caller${active.length > 1 ? 's are' : ' is'} active. ${Math.round(100 * share)}% of tokens are free.`;
    T(c, head, 40, 96, 30, C.ink, 'left', 700); T(c, 'SIMULATED', 40, 124, 14, C.prem, 'left', 800);
    T(c, fmtN(hs), 1560, 100, 56, C.home, 'right', 800); T(c, 'home tok/s', 1560, 124, 14, C.mute, 'right', 600);
    // rooms
    for (const m of ['limesalt', 'cinnamonsugar', 'lemonpepper']) { const mm = s.machine(m); room(c, m, ROOM[m], mm.on, mm.exists, mm.exists ? (mm.on ? 'online' : 'offline') : ''); }
    room(c, 'habanero', ROOM.habanero, true, true, 'Mac Studio');
    c.save(); c.fillStyle = 'rgba(232,116,59,.06)'; RR(c, STRIP.x, STRIP.y, STRIP.w, STRIP.h, 26); c.fill(); c.setLineDash([3, 6]); c.strokeStyle = C.premL; c.lineWidth = 2; RR(c, STRIP.x, STRIP.y, STRIP.w, STRIP.h, 26); c.stroke(); c.restore();
    T(c, 'frontier', STRIP.x + 26, STRIP.y + 40, 20, C.prem, 'left', 700); T(c, 'premium, in the cloud', STRIP.x + 26, STRIP.y + 62, 13, C.mute);
    // ribbons
    for (const cl of s.callers) {
      const m = s.machine(cl.origin); if (!m.exists || !m.on) continue; const tot = cl.route === 'home' ? cl.home : cl.prem; if (tot <= 0 && !s.isActive(cl)) continue;
      const p = path(cl, NODE[cl.id]), col = cl.route === 'home' ? C.homeL : C.premL, dot = cl.route === 'home' ? C.home : C.prem, w = Math.max(3, Math.min(34, 4 + Math.sqrt(tot) / 26));
      c.strokeStyle = col; c.globalAlpha = s.isActive(cl) ? .55 : .25; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(...p[0]); c.bezierCurveTo(...p[1], ...p[2], ...p[3]); c.stroke(); c.globalAlpha = 1;
      const n = Math.min(40, Math.round((ema[cl.id] || 0) / 25));
      for (let i = 0; i < n; i++) { const u = (t * .18 + i / n + cl.id.length * .13) % 1, [x, y] = bez(p, u); c.fillStyle = dot; c.globalAlpha = .85; c.beginPath(); c.arc(x, y + Math.sin(i * 12.9) * w * .25, 2.6, 0, 7); c.fill(); }
      c.globalAlpha = 1;
    }
    // callers
    for (const [id, [x, y]] of Object.entries(NODE)) {
      const cl = s.caller(id), m = s.machine(cl.origin); if (!m.exists) continue; const act = m.on && s.isActive(cl), col = cl.route === 'home' ? C.home : C.prem;
      if (act) { c.fillStyle = cl.route === 'home' ? 'rgba(47,111,214,.12)' : 'rgba(232,116,59,.12)'; c.beginPath(); c.arc(x, y, 34 + Math.sin(t * 3) * 2, 0, 7); c.fill(); }
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 26, 0, 7); c.fill(); c.strokeStyle = act ? col : C.grey; c.lineWidth = act ? 4 : 2; c.stroke();
      T(c, cl.name[0], x, y + 8, 22, act ? col : C.grey, 'center', 800);
      T(c, cl.name, x, y + 50, 16, act ? C.ink : C.mute, 'center', 700); T(c, fmt(cl.route === 'home' ? cl.home : cl.prem) + ' tok', x, y + 68, 13, C.mute, 'center', 600);
    }
    // habanero
    const [hx, hy] = HAB; c.save(); c.shadowColor = 'rgba(47,111,214,.25)'; c.shadowBlur = 40; c.fillStyle = '#fff'; c.beginPath(); c.arc(hx, hy, 118, 0, 7); c.fill(); c.restore();
    for (let i = 0; i < 4; i++) { const a0 = -Math.PI / 2 + i * Math.PI / 2 + .08, a1 = a0 + Math.PI / 2 - .16, r = s.slots[i]; c.strokeStyle = '#e3ebf6'; c.lineWidth = 14; c.beginPath(); c.arc(hx, hy, 104, a0, a1); c.stroke(); if (r) { c.strokeStyle = C.home; c.beginPath(); c.arc(hx, hy, 104, a0, a0 + (a1 - a0) * (r.done / r.gen)); c.stroke(); } }
    T(c, 'habaneropowder', hx, hy - 12, 18, C.ink, 'center', 800); T(c, s.slotsBusy + ' of 4 slots busy', hx, hy + 14, 15, C.mute, 'center', 600);
    T(c, fmtN(s.tot.items) + ' items done', hx, hy + 190, 26, C.ink, 'center', 800);
    T(c, s.KINDS.map(k => k + ' ' + s.kinds[k]).join(' \u00b7 '), hx, hy + 218, 13, C.mute, 'center');
    if (s.queueLen) { for (let i = 0; i < Math.min(12, s.queueLen); i++) { c.fillStyle = C.red; c.beginPath(); c.arc(ROOM.habanero.x + 44 + (i % 6) * 12, ROOM.habanero.y + ROOM.habanero.h - 70 + Math.floor(i / 6) * 12, 4, 0, 7); c.fill(); } T(c, s.queueLen + ' waiting', ROOM.habanero.x + 126, ROOM.habanero.y + ROOM.habanero.h - 60, 14, C.red, 'left', 700); }
    // frontier models
    for (const [m, [x, y]] of Object.entries(MOD)) { const info = s.models[m], act = info && t - info.last < 3; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 38, 0, 7); c.fill(); c.strokeStyle = act ? C.prem : C.premL; c.lineWidth = act ? 4 : 2; c.stroke();
      T(c, m.replace('claude-', '').replace('-5-5', ''), x, y + 6, 16, act ? C.prem : C.mute, 'center', 800); T(c, m, x + 50, y - 4, 13, C.mute, 'left'); T(c, info ? fmt(info.tok) + ' out' : 'no calls', x + 50, y + 15, 13, C.ink, 'left', 600); }
    const rows = []; for (const [who, o] of Object.entries(pb)) for (const [what, v] of Object.entries(o.what)) rows.push([who, what, v]); rows.sort((a, b) => b[2] - a[2]);
    T(c, 'spent on', 1230, STRIP.y + 40, 14, C.mute, 'left', 700); if (!rows.length) T(c, 'nothing yet', 1230, STRIP.y + 66, 14, C.grey);
    rows.slice(0, 3).forEach(([who, what, v], i) => { T(c, what, 1230, STRIP.y + 66 + i * 24, 14, C.ink, 'left', 600); T(c, fmt(v), 1540, STRIP.y + 66 + i * 24, 14, C.prem, 'right', 700); });
  }
  draw.pageBg = C.bg1;
  UI.run(document.getElementById('c'), s, draw);
})();
