'use strict';
/* POC C1: calm topology flow. Machines are regions holding their callers; ribbons with particles; one sentence, one big number. */
(() => {
  const s = Sim.create(); UI.controls(s);
  const { T, RR, fmt, fmtN } = UI;
  const C = { bg0: '#eef4fb', bg1: '#f8fafc', ink: '#1d3557', mute: '#6b7c93', home: '#2f6fd6', homeL: '#9cc0f5', prem: '#e8743b', premL: '#f6c3a6', green: '#2eb872', grey: '#a8b3c2', red: '#e5484d', region: '#ffffff' };
  const REG = { limesalt: { x: 60, y: 150, w: 430, h: 170 }, lemonpepper: { x: 60, y: 340, w: 430, h: 330 }, cinnamonsugar: { x: 60, y: 690, w: 430, h: 150 }, habanero: { x: 720, y: 250, w: 440, h: 440 }, frontier: { x: 1250, y: 150, w: 310, h: 690 } };
  const NODE = { 'factory@lemonpepper': [150, 450], 'studio@lemonpepper': [330, 450], 'claude@lemonpepper': [150, 590], 'kiro@lemonpepper': [330, 590], 'studio@limesalt': [150, 232], 'claude@limesalt': [330, 232], 'factory@cinnamonsugar': [150, 780] };
  const HAB = [940, 480], MOD = { 'claude-opus-5-5': [1405, 330], 'claude-sonnet-5-5': [1405, 500] };
  const ema = {}; let lastTot = {};
  function region(c, id, b, on, exists, sub) {
    c.save();
    if (!exists) { c.setLineDash([10, 8]); c.strokeStyle = C.grey; c.lineWidth = 2; RR(c, b.x, b.y, b.w, b.h, 28); c.stroke(); c.restore();
      T(c, id, b.x + 28, b.y + 44, 22, C.grey, 'left', 600); T(c, 'room for a 4th machine', b.x + 28, b.y + 72, 15, C.grey); return; }
    c.shadowColor = 'rgba(29,53,87,.10)'; c.shadowBlur = 30; c.shadowOffsetY = 10; c.fillStyle = on ? C.region : 'rgba(255,255,255,.5)'; RR(c, b.x, b.y, b.w, b.h, 28); c.fill(); c.restore();
    c.strokeStyle = on ? 'rgba(46,184,114,.55)' : C.grey; c.lineWidth = 2; if (!on) c.setLineDash([8, 7]); RR(c, b.x, b.y, b.w, b.h, 28); c.stroke(); c.setLineDash([]);
    c.fillStyle = on ? C.green : C.grey; c.beginPath(); c.arc(b.x + 34, b.y + 38, 7, 0, 7); c.fill();
    T(c, id, b.x + 52, b.y + 46, 22, on ? C.ink : C.mute, 'left', 700); if (sub) T(c, sub, b.x + b.w - 26, b.y + 45, 15, C.mute, 'right');
  }
  function curve(a, b) { const dx = (b[0] - a[0]) * .5; return [a, [a[0] + dx, a[1]], [b[0] - dx, b[1]], b]; }
  function bez(p, u) { const v = 1 - u; return [v * v * v * p[0][0] + 3 * v * v * u * p[1][0] + 3 * v * u * u * p[2][0] + u * u * u * p[3][0], v * v * v * p[0][1] + 3 * v * v * u * p[1][1] + 3 * v * u * u * p[2][1] + u * u * u * p[3][1]]; }
  function draw(c, W, H, t, dt) {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, C.bg0); g.addColorStop(1, C.bg1); c.fillStyle = g; c.fillRect(0, 0, W, H);
    // per-caller rate (tokens/s, smoothed)
    for (const cl of s.callers) { const tot = cl.home + cl.prem, d = Math.max(0, tot - (lastTot[cl.id] ?? tot)); lastTot[cl.id] = tot; const inst = dt > 0 ? d / dt : 0; ema[cl.id] = (ema[cl.id] || 0) + (inst - (ema[cl.id] || 0)) * Math.min(1, dt * .8); }
    // headline + big number
    const hs = s.rate('homeGen', 10), ps = s.rate('premGen', 10), home = s.tot.homeGen + s.tot.homePrompt, prem = s.tot.premGen + s.tot.premPrompt;
    const active = s.callers.filter(cl => s.machine(cl.origin).on && s.isActive(cl));
    const pb = s.premBy(); let topSpend = null; for (const [who, o] of Object.entries(pb)) for (const [what, v] of Object.entries(o.what)) if (!topSpend || v > topSpend[2]) topSpend = [who, what, v];
    let head;
    if (s.slotsBusy === 4 && s.queueLen > 0) head = `All 4 home slots are busy, and ${s.queueLen} request${s.queueLen > 1 ? 's are' : ' is'} waiting.`;
    else if (ps > hs && topSpend) head = `${topSpend[0]} is spending premium tokens on ${topSpend[1]}.`;
    else if (!active.length) head = 'Quiet. Nothing is running right now.';
    else head = `${active.length} caller${active.length > 1 ? 's are' : ' is'} active. ${Math.round(100 * home / Math.max(1, home + prem))}% of tokens are free.`;
    T(c, head, 60, 82, 34, C.ink, 'left', 700);
    T(c, fmtN(hs), W - 40, 92, 72, C.home, 'right', 800); T(c, 'home tok/s', W - 40, 120, 16, C.mute, 'right', 600);
    T(c, 'SIMULATED', 60, 118, 14, C.prem, 'left', 800);
    // regions
    for (const m of ['limesalt', 'lemonpepper', 'cinnamonsugar']) { const mm = s.machine(m); region(c, m, REG[m], mm.on, mm.exists, mm.exists ? (mm.on ? 'online' : 'offline') : ''); }
    region(c, 'habanero', REG.habanero, true, true, 'Mac Studio');
    const F = REG.frontier; c.save(); c.fillStyle = 'rgba(232,116,59,.06)'; RR(c, F.x, F.y, F.w, F.h, 28); c.fill(); c.setLineDash([3, 6]); c.strokeStyle = C.premL; c.lineWidth = 2; RR(c, F.x, F.y, F.w, F.h, 28); c.stroke(); c.restore();
    T(c, 'frontier', F.x + 28, F.y + 46, 22, C.prem, 'left', 700); T(c, 'premium, in the cloud', F.x + 28, F.y + 70, 14, C.mute);
    // ribbons + particles
    for (const cl of s.callers) {
      const m = s.machine(cl.origin); if (!m.exists || !m.on) continue; const a = NODE[cl.id], b = cl.route === 'home' ? [HAB[0] - 130, HAB[1] + (a[1] - HAB[1]) * .25] : [MOD[cl.model][0] - 44, MOD[cl.model][1]];
      const tot = cl.route === 'home' ? cl.home : cl.prem; if (tot <= 0 && !s.isActive(cl)) continue;
      const p = curve([a[0] + 30, a[1]], b), col = cl.route === 'home' ? C.homeL : C.premL, dot = cl.route === 'home' ? C.home : C.prem;
      const w = Math.max(3, Math.min(44, 4 + Math.sqrt(tot) / 22));
      c.strokeStyle = col; c.globalAlpha = s.isActive(cl) ? .55 : .25; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(...p[0]); c.bezierCurveTo(...p[1], ...p[2], ...p[3]); c.stroke(); c.globalAlpha = 1;
      const rate = ema[cl.id] || 0, n = Math.min(40, Math.round(rate / 25));
      for (let i = 0; i < n; i++) { const u = ((t * .18 + i / n + (cl.id.length * .13)) % 1); const [x, y] = bez(p, u); const j = Math.sin(i * 12.9 + cl.id.length) * w * .3; c.fillStyle = dot; c.globalAlpha = .85; c.beginPath(); c.arc(x, y + j, 2.6, 0, 7); c.fill(); }
      c.globalAlpha = 1;
    }
    // caller nodes
    for (const [id, [x, y]] of Object.entries(NODE)) {
      const cl = s.caller(id), m = s.machine(cl.origin); if (!m.exists) continue; const act = m.on && s.isActive(cl), col = cl.route === 'home' ? C.home : C.prem;
      if (act) { c.fillStyle = cl.route === 'home' ? 'rgba(47,111,214,.12)' : 'rgba(232,116,59,.12)'; c.beginPath(); c.arc(x, y, 34 + Math.sin(t * 3) * 2, 0, 7); c.fill(); }
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 26, 0, 7); c.fill(); c.strokeStyle = act ? col : C.grey; c.lineWidth = act ? 4 : 2; c.stroke();
      T(c, cl.name[0], x, y + 8, 22, act ? col : C.grey, 'center', 800);
      T(c, cl.name, x, y + 50, 16, act ? C.ink : C.mute, 'center', 700);
      T(c, fmt(cl.route === 'home' ? cl.home : cl.prem) + ' tok', x, y + 69, 13, C.mute, 'center', 600);
    }
    // habaneropowder node with 4 slot arcs
    const [hx, hy] = HAB; c.save(); c.shadowColor = 'rgba(47,111,214,.25)'; c.shadowBlur = 40; c.fillStyle = '#fff'; c.beginPath(); c.arc(hx, hy, 118, 0, 7); c.fill(); c.restore();
    for (let i = 0; i < 4; i++) { const a0 = -Math.PI / 2 + i * Math.PI / 2 + .08, a1 = a0 + Math.PI / 2 - .16, r = s.slots[i];
      c.strokeStyle = '#e3ebf6'; c.lineWidth = 14; c.beginPath(); c.arc(hx, hy, 104, a0, a1); c.stroke();
      if (r) { c.strokeStyle = C.home; c.beginPath(); c.arc(hx, hy, 104, a0, a0 + (a1 - a0) * (r.done / r.gen)); c.stroke(); } }
    T(c, 'habaneropowder', hx, hy - 18, 18, C.ink, 'center', 800); T(c, s.slotsBusy + ' of 4 slots busy', hx, hy + 10, 16, C.mute, 'center', 600);
    T(c, fmt(home) + ' tokens', hx, hy + 40, 18, C.home, 'center', 700);
    if (s.queueLen) { for (let i = 0; i < Math.min(12, s.queueLen); i++) { c.fillStyle = C.red; c.beginPath(); c.arc(REG.habanero.x + 36 + (i % 6) * 12, REG.habanero.y + REG.habanero.h - 100 + Math.floor(i / 6) * 12, 4, 0, 7); c.fill(); } T(c, s.queueLen + ' waiting', REG.habanero.x + 118, REG.habanero.y + REG.habanero.h - 90, 14, C.red, 'left', 700); }
    T(c, fmtN(s.tot.items) + ' items done', REG.habanero.x + REG.habanero.w - 30, REG.habanero.y + REG.habanero.h - 54, 20, C.ink, 'right', 700);
    T(c, s.KINDS.map(k => k + ' ' + s.kinds[k]).join(' · '), REG.habanero.x + 30, REG.habanero.y + REG.habanero.h - 28, 13, C.mute);
    // frontier models + spent on
    for (const [m, [x, y]] of Object.entries(MOD)) { const info = s.models[m], act = info && t - info.last < 3;
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 44, 0, 7); c.fill(); c.strokeStyle = act ? C.prem : C.premL; c.lineWidth = act ? 4 : 2; c.stroke();
      T(c, m.replace('claude-', '').replace('-5-5', ''), x, y + 6, 17, act ? C.prem : C.mute, 'center', 800); T(c, m, x, y + 64, 12, C.mute, 'center'); T(c, info ? fmt(info.tok) + ' out' : 'no calls', x, y + 82, 13, C.ink, 'center', 600); }
    let y = 640; T(c, 'spent on', F.x + 28, y, 15, C.mute, 'left', 700); y += 26;
    const rows = []; for (const [who, o] of Object.entries(pb)) for (const [what, v] of Object.entries(o.what)) rows.push([who, what, v]); rows.sort((a, b) => b[2] - a[2]);
    if (!rows.length) T(c, 'nothing yet', F.x + 28, y, 14, C.grey);
    rows.slice(0, 5).forEach(([who, what, v]) => { T(c, what, F.x + 28, y, 14, C.ink, 'left', 600); T(c, fmt(v), F.x + F.w - 26, y, 14, C.prem, 'right', 700); T(c, who, F.x + 28, y + 15, 11, C.mute); y += 34; });
    T(c, 'ribbon width = tokens so far · moving dots = tokens per second · red dots = waiting for a home slot', 190, 108, 14, C.mute);
  }
  draw.pageBg = C.bg1;
  UI.run(document.getElementById('c'), s, draw);
})();
