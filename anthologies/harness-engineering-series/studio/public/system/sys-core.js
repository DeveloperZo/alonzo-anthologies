// Studio System view: engine. One diagram, three layouts (?dir=A layers, B rooms, C stack), six lenses.
// Data: live from /api/system/probe (Studio) or the frozen real snapshot (window.SYS_SNAP) for mockups.
(function () {
  'use strict';
  const M = window.SYS_MODEL, NS = 'http://www.w3.org/2000/svg';
  const $ = (s, r = document) => r.querySelector(s);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]reduced=1/.test(location.search);
  const qs = new URLSearchParams(location.search);
  const el = (tag, attrs, parent, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs || {}) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; };
  const html = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const NODE = {}; M.nodes.forEach((n) => (NODE[n.id] = n));
// node -> its doc page (docs/system, rendered by /docs/docs.html). each node opens its 300 page.
const DOC_OF = {"habanero":"210-models/211-habanero/211-habanero.md","splash":"210-models/212-splash/212-splash.md","inkling":"210-models/213-inkling/213-inkling.md","ollama":"210-models/214-local-models/214-local-models.md","lmstudio":"210-models/214-local-models/214-local-models.md","claude":"210-models/215-claude/215-claude.md","hermes":"220-agents/221-hermes-gateway/221-hermes-gateway.md","discord":"220-agents/221-hermes-gateway/221-hermes-gateway.md","opencode":"220-agents/222-opencode/222-opencode.md","kirocrew":"220-agents/223-kiro-crew/223-kiro-crew.md","cognee":"230-memory-data/231-cognee/231-cognee.md","logs":"230-memory-data/232-logs-events/232-logs-events.md","langfuse":"230-memory-data/233-langfuse/233-langfuse.md","studio":"240-pane-of-glass/245-studio-server/245-studio-server.md","board":"240-pane-of-glass/244-board/244-board.md","factory":"250-jobs/251-factory-pipelines/251-factory-pipelines.md","replay":"250-jobs/252-replay-runner/252-replay-runner.md","relay":"260-routing/261-relay/261-relay.md","tailscale":"270-network/271-tailscale/271-tailscale.md","lemonpepper":"270-network/272-lemonpepper/272-lemonpepper.md","macstudio":"270-network/273-mac-studio/273-mac-studio.md","phone":"270-network/274-phone-limesalt/274-phone-limesalt.md","limesalt":"270-network/274-phone-limesalt/274-phone-limesalt.md","owner":"100-system/100-system.md"};
  const LAYER = {}; M.layers.forEach((l, i) => { l.i = i; LAYER[l.id] = l; });
  const EDGES = M.edges.map((e, i) => Object.assign(e, { i, step: Math.max(NODE[e.a].step, NODE[e.b].step) }));
  // ---- dependency model (what needs what). alt = any one of the group is enough. rev = dependency runs b -> a.
  const ALT = new Set(['relay>ollama', 'relay>lmstudio', 'relay>habanero', 'relay>claude']);
  const DEPS = {}; M.nodes.forEach((n) => (DEPS[n.id] = []));
  EDGES.forEach((e) => {
    if (e.faint || e.optional || e.a === 'owner' || e.b === 'tailscale') return;
    if (e.a === 'macstudio' || (e.a === 'logs' && e.b === 'cognee')) { DEPS[e.b].push({ on: e.a, kind: e.a === 'logs' ? 'soft' : 'hard' }); return; }
    if (e.a === 'factory' && e.b === 'logs' || e.a === 'board' && e.b === 'logs') { if (e.a === 'board') DEPS.board.push({ on: 'logs', kind: 'soft' }); return; }
    DEPS[e.a].push({ on: e.b, kind: ALT.has(e.a + '>' + e.b) ? 'alt' : 'hard' });
  });
  [['habanero', 'tailscale'], ['splash', 'tailscale'], ['inkling', 'tailscale'], ['factory', 'habanero'], ['replay', 'habanero'], ['discord', 'hermes']].forEach(([a, b]) => { if (!DEPS[a].some((d) => d.on === b)) DEPS[a].push({ on: b, kind: 'hard' }); });
  DEPS.discord = DEPS.discord.filter((d) => d.on !== 'hermes'); // Discord the app does not need Hermes; Hermes needs Discord
  DEPS.hermes.push({ on: 'discord', kind: 'hard' });
  M.nodes.forEach((n) => { if (n.room === 'lemonpepper' && n.id !== 'lemonpepper') DEPS[n.id].push({ on: 'lemonpepper', kind: 'hard' }); });
  // Dependents of a failing node: iterate to a fixed point. dead: no working path. degraded: lost one of several options or a soft dependency.
  function blast(id) {
    const dead = new Set([id]), deg = new Set();
    for (let k = 0; k < 12; k++) {
      let ch = false;
      M.nodes.forEach((n) => {
        if (n.id === 'owner' || dead.has(n.id)) return;
        const d = DEPS[n.id], hard = d.filter((x) => x.kind === 'hard'), alt = d.filter((x) => x.kind === 'alt'), soft = d.filter((x) => x.kind === 'soft');
        if (hard.some((x) => dead.has(x.on)) || (alt.length && alt.every((x) => dead.has(x.on)))) { dead.add(n.id); deg.delete(n.id); ch = true; }
        else if ((alt.some((x) => dead.has(x.on)) || soft.some((x) => dead.has(x.on) || deg.has(x.on)) || hard.some((x) => deg.has(x.on))) && !deg.has(n.id)) { deg.add(n.id); ch = true; }
      });
      if (!ch) break;
    }
    dead.delete(id);
    return { dead, deg };
  }
  const BLAST = {}; M.nodes.forEach((n) => { const b = blast(n.id); BLAST[n.id] = { dead: b.dead, deg: b.deg, size: [...b.dead].filter((x) => LAYER[NODE[x].layer].id !== 'people').length }; });

  // ---- loops (feedback), stores (where state lives): facts from the code and folders, flagged where a path was not checked
  const LOOPS = [
    { id: 'factory', name: 'Factory improve loop', kind: 'R', path: ['factory', 'relay', 'habanero', 'logs', 'factory'], says: 'Jobs run on the home model, their results land in the logs, and the next job reads them. Gains compound. So do mistakes.' },
    { id: 'cognee', name: 'Cognee learning loop', kind: 'R', path: ['hermes', 'logs', 'cognee', 'hermes'], says: 'Bots write notes, Cognee turns them into a graph, bots recall it next time. A better memory gives better answers.' },
    { id: 'sat', name: 'GPU saturation loop', kind: 'B', path: ['relay', 'habanero', 'relay'], says: 'More callers fill the habanero queue, replies slow down, and callers wait or retry. The queue length pushes back on use.' },
  ];
  const STORES = {
    studio: 'studio/data (threads, bots, settings)', hermes: 'hermes/home (agent state)', logs: 'board/status.json, Factory runs and events', kirocrew: '~/.kiro/crew/memory_stores',
    cognee: 'Cognee data folder (path not checked)', opencode: 'OpenCode sessions (path not checked)', langfuse: 'Langfuse database (host down, state unreachable)', ollama: 'model files in ~/.ollama', lmstudio: 'model files (LM Studio)', habanero: 'model weights only. No notes. KV cache in RAM.', board: 'reads status.json (no state of its own)', factory: 'Factory/queue and Factory/runs',
  };

  // ---- state
  const ST = { dir: (qs.get('dir') || 'A').toUpperCase(), lens: qs.get('lens') || 'topology', sel: null, selEdge: null, loop: 'factory', step: 8, target: 8, data: null, live: false, pos: {}, W: 0, H: 0, tour: 0, sim: null };
  if (!['A', 'B', 'C'].includes(ST.dir)) ST.dir = 'A';
  const stage = $('#stage'); let svg, gBack, gEdge, gPulse, gLoop, gNode, gTop, NODES = {}, EDGEL = {};
  // Layout follows the page width, not the stage width: the detail panel takes a share of the stage on a wide page only.
  const phone = () => window.innerWidth < 760;
  const narrow = () => window.innerWidth < 1180; // below this the detail panel is a drawer over the stage, shown on selection
  const syncNarrow = () => document.body.classList.toggle('narrow', narrow());
  let P = {};

  // ---- status
  function stat(n) {
    if (!n.probe) return { up: null, text: n.id === 'owner' ? 'You' : 'Not probed (cloud service)', detail: '', ms: null };
    const ps = n.probe.map((id) => P[id]).filter(Boolean);
    if (!ps.length) return { up: null, text: 'No probe data', detail: '', ms: null };
    let up = ps.every((p) => p.up === true) ? true : ps.some((p) => p.up === false) ? false : null;
    let detail = ps.map((p) => p.detail).join(' | ');
    if (n.id === 'tailscale') { const on = ps.filter((p) => p.up).length; up = ps[0].up ? true : false; detail = on + ' of ' + ps.length + ' devices online'; }
    // Three states: up, down, off on purpose. "Off" = nothing listens and it is not meant to (optional Inkling), or Factory's STOP file is set.
    if (up === false && n.offWhenRefused && ps.every((p) => /ECONNREFUSED|Timeout/.test(p.detail))) up = 'off';
    if (n.id === 'factory' && ps[0].state && /^stopped/.test(ps[0].state)) up = 'off';
    const extra = (n.info || []).map((id) => P[id]).filter(Boolean).map((p) => ({ name: p.name, up: p.up, detail: p.detail }));
    const ms = ps[0].ms || null;
    return { up, text: up === true ? 'UP' : up === false ? 'DOWN' : up === 'off' ? 'OFF on purpose' : 'IDLE or unknown', detail, ms, last: ps[0].last, ps, extra };
  }

  // ---- layouts. Each returns {pos:{id:{x,y}}, W, H, back(g)} ; cards are drawn by the core.
  const CARD = () => (phone() ? (ST.dir === 'A' ? { w: Math.min(stage.clientWidth - 64, 250), h: 38 } : { w: 116, h: 40 }) : ST.dir === 'A' ? { w: 150, h: ST.ch || 44 } : { w: 138, h: 42 });
  // Keep the x hint, but never let two cards overlap; squeeze evenly if the row runs past the right edge.
  function spread(ns, x0, x1, w) {
    const g = w + 12, out = []; let prev = -1e9;
    ns.forEach((n) => { let x = x0 + w / 2 + n.x * (x1 - x0 - w); x = Math.max(x, prev + g); out.push(x); prev = x; });
    const hi = x1 - w / 2, last = out[out.length - 1];
    if (last > hi) { const first = x0 + w / 2, k = (hi - first) / ((last - out[0]) || 1); return out.map((x) => first + (x - out[0]) * Math.min(1, k)); }
    return out;
  }
  function layoutA(W, Hs) {
    // Desktop: all eight layers always fit the stage (row pitch and card height shrink to fit, never below 44 and 30 px).
    // Phone: one column; each layer is a header then its cards stacked.
    const pos = {}, lab = phone() ? 0 : 150, padR = 16, back = [], nL = M.layers.length;
    const pitch = phone() ? 0 : Math.max(44, Math.floor((Hs - 12) / nL));
    ST.ch = phone() ? 38 : clamp(pitch - 14, 30, 44);
    const c = CARD();
    const rows = M.layers.map((l) => M.nodes.filter((n) => n.layer === l.id));
    let y = 6;
    rows.forEach((ns, i) => {
      const xs = phone() ? null : spread(ns, lab, W - padR, c.w);
      const rh = phone() ? 26 + ns.length * (c.h + 8) + 4 : pitch;
      back.push({ y, h: rh, layer: M.layers[i] });
      ns.forEach((n, k) => { pos[n.id] = phone() ? { x: W / 2 - 14, y: y + 26 + k * (c.h + 8) + c.h / 2 } : { x: xs[k], y: y + (rh - 4) / 2 }; });
      y += rh + (phone() ? 6 : 0);
    });
    return { pos, W, H: y + 6, back: (g) => back.forEach((b) => {
      el('rect', { x: 6, y: b.y, width: W - 12, height: b.h - 4, rx: 8, fill: b.layer.color, 'fill-opacity': .045, stroke: b.layer.color, 'stroke-opacity': .22 }, g);
      el('text', { x: phone() ? 14 : 16, y: b.y + 14, class: 'lay', fill: b.layer.color }, g, b.layer.name.toUpperCase());
    }) };
  }
  const ROOMS = {
    lemonpepper: { name: 'lemonpepper (PC)', r: [.02, .02, .6, .81], cols: 4 }, macstudio: { name: 'Mac Studio', r: [.64, .02, .34, .3], cols: 2 },
    cloud: { name: 'Cloud', r: [.64, .35, .15, .24], cols: 1 }, pocket: { name: 'Pocket', r: [.81, .35, .17, .24], cols: 1 }, you: { name: 'You', r: [.81, .35, .17, .24], cols: 1 },
    limesalt: { name: 'limesalt', r: [.64, .62, .15, .2], cols: 1 }, langfuse: { name: 'Langfuse box', r: [.81, .62, .17, .2], cols: 1 }, tailnet: { name: 'Tailnet', r: [.02, .86, .96, .11], cols: 1 },
  };
  function layoutB(W, H) {
    const c = CARD(), pos = {}, back = [], pk = phone();
    const names = Object.keys(ROOMS).filter((k) => k !== 'you'), occ = {}; M.nodes.forEach((n) => { const k = n.room === 'you' ? 'pocket' : n.room; (occ[k] = occ[k] || []).push(n); });
    if (pk) {
      let y = 14;
      names.forEach((k) => { const ns = occ[k]; if (!ns) return; ns.sort((a, b) => LAYER[a.layer].i - LAYER[b.layer].i); const cols = 2, rows = Math.ceil(ns.length / cols), h = rows * (c.h + 10) + 30;
        back.push({ k, x: 6, y, w: W - 12, h }); ns.forEach((n, i) => { pos[n.id] = { x: W / 4 + (i % cols) * W / 2, y: y + 38 + Math.floor(i / cols) * (c.h + 10) }; }); y += h + 10; });
      return { pos, W, H: y, back: (g) => back.forEach((b) => { el('rect', { x: b.x, y: b.y, width: b.w, height: b.h, rx: 12, class: 'room' }, g); el('text', { x: b.x + 12, y: b.y + 16, class: 'lay' }, g, ROOMS[b.k].name.toUpperCase()); }) };
    }
    names.forEach((k) => {
      const R = ROOMS[k], ns = occ[k]; if (!ns) return; ns.sort((a, b) => LAYER[a.layer].i - LAYER[b.layer].i || a.x - b.x);
      const rx = R.r[0] * W, ry = R.r[1] * H, rw = R.r[2] * W, rh = R.r[3] * H; back.push({ k, rx, ry, rw, rh });
      const cols = Math.min(R.cols, ns.length), rows = Math.ceil(ns.length / cols);
      ns.forEach((n, i) => { const cx = i % cols, cy = Math.floor(i / cols); pos[n.id] = { x: rx + (cx + .5) * rw / cols, y: ry + 30 + (cy + .5) * (rh - 34) / rows }; });
    });
    return { pos, W, H, back: (g) => back.forEach((b) => { el('rect', { x: b.rx, y: b.ry, width: b.rw, height: b.rh, rx: 14, class: 'room' }, g); el('text', { x: b.rx + 12, y: b.ry + 18, class: 'lay' }, g, ROOMS[b.k].name.toUpperCase()); }) };
  }
  function layoutC(W, H) {
    const pos = {}, back = [], n = M.layers.length, pw = W - 190, pd = 44, gap = Math.max(58, (H - 100) / n), cx = W / 2, skew = 70, cw = CARD().w;
    const proj = (u, v, i) => ({ x: cx + (u - .5) * pw + (.5 - v) * skew, y: 40 + i * gap + v * pd });
    M.layers.forEach((l, i) => {
      const a = proj(0, 0, i), b = proj(1, 0, i), c2 = proj(1, 1, i), d = proj(0, 1, i);
      back.push({ l, pts: [a, b, c2, d] });
      const ls = M.nodes.filter((q) => q.layer === l.id), xs = spread(ls, 0, pw - skew, cw);
      ls.forEach((q, k) => { pos[q.id] = proj((xs[k] + skew / 2) / pw, .5, i); });
    });
    return { pos, W, H: 60 + n * gap + 50, back: (g) => back.forEach((b, i) => {
      el('polygon', { points: b.pts.map((p) => p.x + ',' + (p.y + 10)).join(' '), fill: '#000', 'fill-opacity': .35 }, g);
      el('polygon', { points: b.pts.map((p) => p.x + ',' + p.y).join(' '), fill: b.l.color, 'fill-opacity': .07, stroke: b.l.color, 'stroke-opacity': .45 }, g);
      el('text', { x: b.pts[3].x + 14, y: b.pts[3].y - 4, class: 'lay', fill: b.l.color }, g, b.l.name.toUpperCase());
    }) };
  }

  // ---- edge geometry
  function edgeD(e) {
    const c = CARD(), A = ST.pos[e.a], B = ST.pos[e.b]; if (!A || !B) return 'M0 0';
    const dy = B.y - A.y, dx = B.x - A.x;
    if (phone() && ST.dir === 'A') { // one column: route each link down a side lane so it never crosses a card
      const ax = A.x + c.w / 2, bow = 10 + (e.i % 6) * 5; return `M${ax} ${A.y} C${ax + bow} ${A.y} ${ax + bow} ${B.y} ${ax} ${B.y}`;
    }
    if (Math.abs(dy) > c.h * .9) { const s = dy > 0 ? 1 : -1, x1 = A.x, y1 = A.y + s * c.h / 2, x2 = B.x, y2 = B.y - s * c.h / 2, m = (y1 + y2) / 2; return `M${x1} ${y1} C${x1} ${m} ${x2} ${m} ${x2} ${y2}`; }
    const s = dx > 0 ? 1 : -1, x1 = A.x + s * c.w / 2, x2 = B.x - s * c.w / 2, y1 = A.y, y2 = B.y, m = (x1 + x2) / 2, bow = Math.abs(dx) < c.w * 1.1 ? 26 : 0;
    return `M${x1} ${y1} C${m} ${y1 - bow} ${m} ${y2 - bow} ${x2} ${y2}`;
  }

  // ---- build
  function build() {
    stage.innerHTML = '';
    const W = stage.clientWidth, Hs = stage.clientHeight || 600;
    const L = ST.dir === 'A' ? layoutA(W, Hs) : ST.dir === 'B' ? layoutB(W, Math.max(Hs, 560)) : layoutC(W, Math.max(Hs, 560));
    ST.pos = L.pos; ST.W = W; ST.H = Math.max(L.H, Hs);
    svg = el('svg', { width: W, height: ST.H, viewBox: `0 0 ${W} ${ST.H}`, role: 'group', 'aria-label': 'System topology diagram' }, null); stage.appendChild(svg);
    const defs = el('defs', {}, svg);
    const mk = el('marker', { id: 'ah', viewBox: '0 0 8 8', refX: 7, refY: 4, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' }, defs); el('path', { d: 'M0 0L8 4L0 8z', fill: 'context-stroke' }, mk);
    gBack = el('g', {}, svg); L.back(gBack);
    // the hole where Cognee will join, and each bot's private notes
    gEdge = el('g', { fill: 'none' }, svg); gLoop = el('g', { fill: 'none' }, svg); gPulse = el('g', {}, svg); gNode = el('g', {}, svg); gTop = el('g', {}, svg);
    EDGEL = {}; NODES = {};
    EDGES.forEach((e) => {
      const d = edgeD(e), g = el('g', { class: 'edge' }, gEdge);
      const hit = el('path', { d, stroke: 'transparent', 'stroke-width': 14, fill: 'none', style: 'cursor:pointer' }, g);
      const p = el('path', { d, class: 'ep', pathLength: 1, 'marker-end': 'url(#ah)', 'stroke-dasharray': e.optional ? '.02 .012' : '1' }, g);
      hit.addEventListener('click', (ev) => { ev.stopPropagation(); select(null, e.i); });
      hit.addEventListener('mouseenter', () => hover(null, e.i)); hit.addEventListener('mouseleave', () => hover(null, null));
      EDGEL[e.i] = { g, p, d, pulses: [] };
    });
    M.nodes.forEach((n) => {
      const c = CARD(), p = ST.pos[n.id], col = LAYER[n.layer].color;
      const g = el('g', { class: 'node', tabindex: 0, role: 'button', transform: `translate(${p.x},${p.y})` }, gNode);
      el('rect', { x: -c.w / 2 - 5, y: -c.h / 2 - 5, width: c.w + 10, height: c.h + 10, rx: 11, class: 'ring', stroke: col }, g);
      el('rect', { x: -c.w / 2, y: -c.h / 2, width: c.w, height: c.h, rx: 8, class: 'card', stroke: col }, g);
      const lamp = el('g', { transform: `translate(${-c.w / 2 + 14},${c.h < 38 ? 0 : -c.h / 2 + 14})` }, g);
      const max = Math.floor((c.w - 30) / 5.6);
      const slim = c.h < 38; // a short card shows the name only (tag is in the detail panel)
      el('text', { x: -c.w / 2 + 28, y: slim ? 4 : -c.h / 2 + 18, class: 'nm' }, g, n.name.length > max ? n.name.slice(0, max - 1) + '…' : n.name);
      if (!slim) el('text', { x: -c.w / 2 + 28, y: -c.h / 2 + 33, class: 'tg' }, g, n.tag.length > max + 4 ? n.tag.slice(0, max + 3) + '…' : n.tag);
      const priv = n.priv ? el('g', { class: 'priv', transform: `translate(${c.w / 2 - 6},${c.h / 2 + 2})` }, g) : null;
      if (priv) { el('rect', { x: -52, y: 0, width: 52, height: 13, rx: 6, class: 'privbox' }, priv); el('text', { x: -26, y: 9.5, class: 'privt', 'text-anchor': 'middle' }, priv, 'own notes'); }
      const flag = el('g', { class: 'flag' }, g);
      const badge = el('g', { class: 'badge', transform: `translate(${c.w / 2 - 12},${-c.h / 2 + 12})` }, g);
      g.addEventListener('click', (ev) => { ev.stopPropagation(); select(n.id); });
      g.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); select(n.id); } });
      g.addEventListener('mouseenter', () => hover(n.id)); g.addEventListener('mouseleave', () => hover(null));
      NODES[n.id] = { g, lamp, priv, flag, badge, ring: $('.ring', g) };
    });
    // ghost: where shared memory is missing
    const cg = ST.pos.cognee, c = CARD();
    gTop.innerHTML = '';
    ST.ghost = el('g', { class: 'ghost', transform: `translate(${cg.x},${cg.y})` }, gBack);
    el('rect', { x: -c.w / 2, y: -c.h / 2, width: c.w, height: c.h, rx: 8, 'stroke-dasharray': '5 4' }, ST.ghost);
    el('text', { x: 0, y: -2, 'text-anchor': 'middle', class: 'tg' }, ST.ghost, 'no shared memory');
    el('text', { x: 0, y: 11, 'text-anchor': 'middle', class: 'tg' }, ST.ghost, 'each bot keeps its own');
    svg.addEventListener('click', () => select(null));
    paintStatic(); paint();
  }

  function lampShape(g, up, col) {
    g.innerHTML = '';
    if (up === true) { el('circle', { r: 5.5, fill: '#e0a84e', class: 'glow' }, g); }
    else if (up === false) { el('circle', { r: 6, fill: 'none', stroke: '#c8584e', 'stroke-width': 1.6 }, g); el('path', { d: 'M-3 -3L3 3M3 -3L-3 3', stroke: '#c8584e', 'stroke-width': 1.8 }, g); }
    else if (up === 'off') { el('circle', { r: 6, fill: 'none', stroke: '#a99880', 'stroke-width': 1.6 }, g); el('path', { d: 'M-3 0H3', stroke: '#a99880', 'stroke-width': 2 }, g); }
    else { el('circle', { r: 5.5, fill: 'none', stroke: '#a99880', 'stroke-width': 1.4, 'stroke-dasharray': '2 2' }, g); }
  }
  function paintStatic() {
    M.nodes.forEach((n) => { const s = stat(n), N = NODES[n.id]; lampShape(N.lamp, s.up); N.g.setAttribute('aria-label', `${n.name}. ${n.tag}. Status: ${s.text}.`); });
  }

  // ---- paint (cheap, called every frame while animating)
  function lit() { return ST.sel || ST.hov || null; }
  function relatedSet(id) { const s = new Set([id]); EDGES.forEach((e) => { if (e.a === id) s.add(e.b); if (e.b === id) s.add(e.a); }); return s; }
  function paint() {
    if (!NODES.owner) return; // nothing built yet (the first probe round is still running)
    const step = ST.step, focus = lit(), rel = focus ? relatedSet(focus) : null, bl = ST.lens === 'blast' && ST.sel ? BLAST[ST.sel] : null, sp = ST.lens === 'spof', st = ST.lens === 'stores', cap = ST.lens === 'capacity', lp = ST.lens === 'loops';
    const loop = lp ? LOOPS.find((x) => x.id === ST.loop) : null, loopNodes = loop ? new Set(loop.path) : null;
    M.nodes.forEach((n) => {
      const t = step - n.step + 1, a = reduce ? (t >= 1 ? 1 : 0) : clamp(t / .5), N = NODES[n.id];
      let o = a, cls = 'node';
      const isNew = Math.abs(step - n.step) < .999 && step >= n.step - .0001 && ST.lens === 'topology';
      if (focus && !rel.has(n.id) && !bl) o *= .35;
      if (bl) { if (n.id === ST.sel) cls += ' fail'; else if (bl.dead.has(n.id)) cls += ' dead'; else if (bl.deg.has(n.id)) cls += ' deg'; else o *= .3; }
      if (sp) { const sz = BLAST[n.id].size; if (sz >= 6) cls += ' spof'; else o *= sz >= 2 ? .75 : .4; }
      if (st && !STORES[n.id]) o *= .3; if (loop && !loopNodes.has(n.id)) o *= .25; if (cap && !(['habanero', 'macstudio', 'relay', 'studio', 'hermes', 'cognee', 'factory', 'replay'].includes(n.id))) o *= .3;
      if (focus === n.id) cls += ' focus';
      N.g.setAttribute('class', cls); N.g.style.opacity = o.toFixed(3); N.g.style.pointerEvents = a < .3 ? 'none' : 'auto'; N.g.style.display = a < .01 ? 'none' : '';
      const sc = .86 + .14 * a; const p = ST.pos[n.id]; N.g.setAttribute('transform', `translate(${p.x},${p.y}) scale(${sc.toFixed(3)})`);
      N.ring.style.opacity = isNew ? (a >= 1 ? 1 : 0) : 0;
      if (N.priv) N.priv.style.opacity = (a * (1 - clamp((step - 7.3) / .6))).toFixed(3);
      // lens badges
      N.badge.innerHTML = '';
      if (sp && BLAST[n.id].size > 0) { el('circle', { r: 11, class: 'bd' }, N.badge); el('text', { y: 4, 'text-anchor': 'middle', class: 'bdt' }, N.badge, BLAST[n.id].size); }
      if (st && STORES[n.id]) { el('path', { d: 'M-7 -5c0-4 14-4 14 0v10c0 4-14 4-14 0z M-7 -5c0 4 14 4 14 0', class: 'db' }, N.badge); }
    });
    const ge = clamp(1 - clamp((step - 7) / 1)) * clamp(step - 4) * (reduce ? 1 : 1);
    ST.ghost.style.opacity = (step >= 8 ? 0 : (step >= 5 ? clamp(step - 4) * (1 - clamp(step - 7.2, 0, 1)) : 0)).toFixed(3);
    EDGES.forEach((e) => {
      const L = EDGEL[e.i], t = step - e.step + 1, prog = reduce ? (t >= 1 ? 1 : 0) : clamp((t - .4) / .6);
      L.p.style.strokeDashoffset = e.optional ? 0 : (1 - prog).toFixed(3); L.p.style.opacity = prog < .01 ? 0 : 1;
      let o = e.faint ? .22 : .5, cls = 'ep', col = '';
      const touches = focus && (e.a === focus || e.b === focus);
      if (focus) o = touches ? .95 : .08;
      if (ST.selEdge === e.i || ST.hovEdge === e.i) { o = 1; cls += ' hot'; }
      if (bl) { const d1 = bl.dead.has(e.a) || bl.dead.has(e.b) || e.a === ST.sel || e.b === ST.sel; o = d1 ? .9 : .06; if (d1) cls += ' bad'; }

      if (phone() && !focus && !bl && ST.selEdge == null) o = .05; // phone: links appear when a node is tapped
      if (sp || st) o *= .35; if (loop) o = .1; if (cap) o = (e.b === 'habanero' || e.a === 'habanero' || e.b === 'relay') ? .8 : .1;
      if (e.b === 'cognee' || e.a === 'cognee') { cls += ' cog'; if (!focus && ST.lens === 'topology' && !phone()) o = 1; }
      else if (!focus && ST.lens === 'topology' && ST.target >= 7.5 && !phone()) o *= .6; // the new links stand out against the rest
      if (cap && e.b === 'habanero') { cls += ' thick'; }
      L.p.setAttribute('class', cls); L.g.style.opacity = o;
      if (!e.optional || prog >= 1) L.p.style.strokeDasharray = e.optional ? '.02 .012' : '1';
    });
  }

  // ---- pulses: a dot runs along a link when both ends are up. Speed is NOT traffic.
  let tPulse = 0;
  function pulses(dt) {
    if (!gPulse) return; // not built yet
    if (reduce || ST.lens !== 'topology') { gPulse.innerHTML = ''; return; }
    tPulse += dt; gPulse.innerHTML = '';
    EDGES.forEach((e) => {
      if (e.faint || e.optional) return; const A = stat(NODE[e.a]), B = stat(NODE[e.b]);
      if (A.up === false || B.up === false || A.up === 'off' || B.up === 'off' || ST.step < e.step - .2) return;
      if (A.up === null && e.a !== 'owner') return; if (B.up === null && !['claude'].includes(e.b)) return;
      const path = EDGEL[e.i].p; if (!path.getTotalLength) return; const len = path.getTotalLength(), f = ((tPulse * .13 + e.i * .137) % 1);
      const pt = path.getPointAtLength(f * len); el('circle', { cx: pt.x, cy: pt.y, r: 2.4, class: 'pd', opacity: Math.sin(f * Math.PI) }, gPulse);
    });
    // loop lens: a marker orbits the chosen loop
  }
  function drawLoop() {
    gLoop.innerHTML = ''; if (ST.lens !== 'loops') return;
    const L = LOOPS.find((x) => x.id === ST.loop), col = L.kind === 'R' ? '#8fb36f' : '#6fb3a8';
    const c = CARD();
    for (let i = 0; i < L.path.length - 1; i++) {
      const A = ST.pos[L.path[i]], B = ST.pos[L.path[i + 1]], dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, bow = 38 + i * 6;
      const mx = (A.x + B.x) / 2 + nx * bow, my = (A.y + B.y) / 2 + ny * bow;
      el('path', { d: `M${A.x} ${A.y} Q${mx} ${my} ${B.x} ${B.y}`, stroke: col, 'stroke-width': 3.2, 'stroke-linecap': 'round', opacity: .9, 'marker-end': 'url(#ah)', class: 'lp' }, gLoop);
    }
  }

  // ---- interaction
  function hover(id, eid) { if (id !== undefined && id !== null || (id === null && eid === undefined)) ST.hov = id; if (eid !== undefined) ST.hovEdge = eid; paint(); if (!ST.sel && !ST.selEdge) panel(); }
  function select(id, eid) { ST.sel = id; ST.selEdge = eid == null ? null : eid; if (id && ST.lens === 'topology' && false) ST.lens = 'blast'; paint(); panel(); drawLoop(); syncLens(); }
  function setLens(l) { ST.lens = l; if (l === 'blast' && !ST.sel) ST.sel = 'habanero'; if (l === 'capacity') { ST.sel = null; ST.selEdge = null; } paint(); drawLoop(); panel(); syncLens(); }
  function syncLens() { document.querySelectorAll('[data-lens]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lens === ST.lens))); }

  // ---- panel (detail on the right or below)
  const nm = (id) => NODE[id].name;
  const chip = (id) => `<button class="chip" data-go="${id}">${html(nm(id))}</button>`;
  function lampHtml(up) { return up === true ? '<i class="l up"></i>' : up === false ? '<i class="l dn">&#10005;</i>' : up === 'off' ? '<i class="l of">&minus;</i>' : '<i class="l id"></i>'; }
  function simCap() {
    if (ST.sim) return ST.sim;
    const cap = ST.data && ST.data.capacity;
    if (cap) return (ST.sim = Object.assign({ simulated: false }, cap));
    return (ST.sim = { simulated: true, slots: [{ id: 0, busy: true, who: 'replay' }, { id: 1, busy: true, who: 'replay' }, { id: 2, busy: true, who: 'cognee' }, { id: 3, busy: true, who: 'studio' }], queued: [{ who: 'replay' }, { who: 'replay' }, { who: 'hermes' }, { who: 'cognee' }, { who: 'factory' }], tps: 31.5 });
  }
  const WHO = { replay: '#8fb36f', cognee: '#a98ad9', studio: '#e0a84e', hermes: '#6fb3a8', factory: '#d98a5b', other: '#a99880' };
  function capHtml() {
    const c = simCap(), busy = c.slots.filter((s) => s.busy).length;
    const slots = c.slots.map((s) => `<div class="slot ${s.busy ? 'b' : ''}" style="--c:${WHO[s.who] || WHO.other}"><b>${s.busy ? html(s.who || 'running, caller unknown') : 'free'}</b></div>`).join('');
    const q = c.queued.map((s) => `<span class="qd" style="background:${WHO[s.who] || WHO.other}" title="${html(s.who || '')}"></span>`).join('');
    const lbl = c.simulated ? '<span class="sim">SIMULATED: no GPU reading in this snapshot (Studio live reads /slots and /metrics)</span>' : '<span class="live">LIVE: habanero /slots and /metrics</span>';
    const stats = c.simulated ? '' : `<p class="cap">${c.tps != null ? c.tps + ' tokens/s writing' : ''}${c.pps ? ', ' + c.pps + ' tokens/s reading' : ''}${c.ctx ? '; context ' + c.ctx + ' per lane' : ''}. Processing ${c.processing ?? '?'}, deferred ${c.deferred ?? '?'}.</p>`;
    const cs = c.callers || [], tot = cs.reduce((a, x) => a + x.tokens, 0) || 1;
    const who = c.simulated ? '<p class="cap"><span class="sim">SIMULATED</span> callers: replay, Cognee, Studio, Hermes, Factory share the door.</p>'
      : cs.length ? '<div class="who"><small>Who used it, last 15 min (matched from finished requests)</small>' + cs.map((x) => `<div class="wr"><span>${html(x.name)}</span><i style="width:${Math.max(4, x.tokens / tot * 100)}%"></i><b>${x.requests} req</b></div>`).join('') + '</div>'
      : '<p class="cap">No finished request has been matched to a caller in the last 15 minutes. Running requests stay unnamed until they land: llama.cpp does not say who sent them.</p>';
    return `<h3>habanero GPU: ${busy} of ${c.slots.length} lanes busy, ${c.queued.length} waiting</h3>${lbl}<div class="gpu"><div class="queue" aria-label="waiting requests">${q}<small>waiting</small></div><div class="door"></div><div class="slots">${slots}</div></div>${stats}${who}
      <p class="cap">One GPU serves ${c.slots.length} lanes. Past that, requests wait at the door.${c.splash ? ' ' + html(c.splash) + '.' : ''}</p>`;
  }
  function panel() {
    const P_ = $('#panel'); let h = '';
    const open = ST.sel || ST.selEdge != null || ['capacity', 'loops', 'spof'].includes(ST.lens);
    P_.classList.toggle('show', !!open);
    const id = ST.sel || ST.hov, eidx = ST.selEdge != null ? ST.selEdge : ST.hovEdge;
    if (ST.lens === 'capacity') h = capHtml();
    else if (ST.lens === 'loops') { const L = LOOPS.find((x) => x.id === ST.loop); h = '<h3>Feedback loops</h3><div class="loops">' + LOOPS.map((x) => `<button class="lp ${x.id === ST.loop ? 'on' : ''}" data-loop="${x.id}"><b>${x.kind}</b>${html(x.name)}</button>`).join('') + `</div><p>${html(L.says)}</p><p class="cap"><b>${L.kind === 'R' ? 'Reinforcing' : 'Balancing'}.</b> Path: ${L.path.map((q) => html(nm(q))).join(' &rarr; ')}</p>`; }
    else if (ST.lens === 'spof') {
      const rank = M.nodes.map((n) => [n, BLAST[n.id].size]).sort((a, b) => b[1] - a[1]).filter((x) => x[1] > 0).slice(0, 6);
      h = '<h3>Single points of failure</h3><p class="cap">Number = parts that stop if this one stops.</p><ol class="rank">' + rank.map(([n, s]) => `<li><button class="chip" data-go="${n.id}">${html(n.name)}</button><span class="bar"><i style="width:${s / rank[0][1] * 100}%"></i></span><b>${s}</b></li>`).join('') + '</ol><p class="cap">lemonpepper hosts almost everything. The Mac Studio GPU is the only home for every big model.</p>';
    }
    if (!h || (id && ST.lens !== 'capacity' && ST.lens !== 'loops' && ST.lens !== 'spof') || (id && ST.lens === 'spof' && ST.sel)) {
      if (eidx != null) {
        const e = EDGES[eidx], A = stat(NODE[e.a]), B = stat(NODE[e.b]);
        h = `<h3>${html(nm(e.a))} &rarr; ${html(nm(e.b))}</h3><p>${html(e.flow)}</p><p class="cap">${lampHtml(A.up)} ${html(A.text)} &nbsp; ${lampHtml(B.up)} ${html(B.text)}${B.ms ? ' &nbsp; target answered in ' + B.ms + ' ms' : ''}</p>${e.optional ? '<p class="cap">Optional link.</p>' : ''}<p class="cap">Dots on links only show that both ends are up. They do not show traffic.</p>`;
      } else if (id) {
        const n = NODE[id], s = stat(n), b = BLAST[id], needs = DEPS[id].map((d) => d.on), users = M.nodes.filter((q) => DEPS[q.id].some((d) => d.on === id)).map((q) => q.id);
        const ev = M.events.find((x) => x.step === n.step);
        h = `<h3>${lampHtml(s.up)} ${html(n.name)}</h3><div class="lay-chip" style="--c:${LAYER[n.layer].color}">${html(LAYER[n.layer].name)}</div><p>${html(n.purpose)}</p>
        <dl><dt>Status</dt><dd>${html(s.text)}${s.ms ? ', ' + s.ms + ' ms' : ''}</dd><dt>Probe</dt><dd class="mono">${html(String(s.detail || 'none').slice(0, 160))}</dd>${(s.extra || []).map((x) => '<dt>' + lampHtml(x.up) + ' ' + html(x.name.replace(/ :\d+$/, '')) + '</dt><dd class="mono">' + html(String(x.detail).slice(0, 150)) + '</dd>').join('')}${s.last ? '<dt>Last activity</dt><dd>' + html(new Date(s.last).toLocaleString()) + '</dd>' : ''}<dt>Joined</dt><dd>${html(ev ? ev.label + ' (' + ev.date + ')' : '')}</dd>
        ${STORES[id] ? '<dt>State lives in</dt><dd>' + html(STORES[id]) + '</dd>' : ''}${needs.length ? '<dt>Needs</dt><dd>' + needs.filter((v, i, a) => a.indexOf(v) === i).map(chip).join('') + '</dd>' : ''}${users.length ? '<dt>Used by</dt><dd>' + users.map(chip).join('') + '</dd>' : ''}</dl>
        <p class="cap"><b>If it stops:</b> ${b.dead.size ? [...b.dead].filter((x) => NODE[x].layer !== 'people').map(nm).join(', ') + ' stop' : 'nothing else stops'}${b.deg.size ? '; ' + [...b.deg].map(nm).join(', ') + ' run worse' : ''}.</p>
        <a class="open" href="/docs/docs.html#${DOC_OF[id] || '100-system/100-system.md'}">Read the doc</a> <a class="open" href="${html(n.settings.href)}" target="_blank" rel="noopener">${html(n.settings.label)} &#8599;</a> ${n.agents ? `<a class="open" href="${html(n.agents.href)}" target="_blank" rel="noopener">${html(n.agents.label)} &#8599;</a> ` : ''}${ST.lens !== 'blast' ? '<button class="mini" data-lens-go="blast">Show blast radius</button>' : ''}`;
      } else if (!h) {
        const ev = M.events.reduce((a, x) => (x.step <= Math.round(ST.target) ? x : a), M.events[0]);
        h = `<h3>${html(ev.label)}</h3><p class="cap">${html(ev.date)}</p><p>${html(ev.adds)}</p>${Math.round(ST.target) === 8 ? beforeAfter() : '<p class="cap">Click a part for detail, a link for what flows over it.</p>'}`;
      }
    }
    P_.innerHTML = (open ? '<button class="x" data-close aria-label="Close details">&times;</button>' : '') + h;
  }
  function beforeAfter() {
    return `<div class="ba"><div><b>Before</b><span>Studio, Hermes, OpenCode: each keeps<br>its own notes. What one learns<br>stays with it.</span></div><div><b>With Cognee</b><span>One shared graph. All three read<br>and write it. Habanero builds it.</span></div></div>`;
  }

  // ---- timeline
  function setTarget(t, snap) { ST.target = clamp(t, 0, M.events.length - 1); if (snap || reduce) ST.step = ST.target; const r = $('#scrub'); r.value = ST.target; kick(); panel(); caption(); }
  function caption() {
    const t = Math.round(ST.target), ev = M.events[t]; $('#cap').innerHTML = `<b>${t + 1}. ${html(ev.label)}</b> <em>${html(ev.date)}</em><span>${html(ev.adds)}</span>`;
    document.querySelectorAll('#ticks button').forEach((b, i) => b.classList.toggle('on', i === t));
    document.querySelectorAll('[data-ba]').forEach((b) => b.setAttribute('aria-pressed', String((t === 8) === (b.dataset.ba === 'after'))));
  }
  let raf = 0, last = 0, visible = true;
  function kick() { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  function tick(ts) {
    raf = 0; const dt = Math.min(.033, (ts - last) / 1000); last = ts;
    if (reduce) ST.step = ST.target; else ST.step += (ST.target - ST.step) * (1 - Math.exp(-dt / .42));
    if (Math.abs(ST.target - ST.step) < .003) ST.step = ST.target;
    paint(); pulses(dt);
    if (visible && (!reduce && (ST.lens === 'topology' || ST.step !== ST.target))) raf = requestAnimationFrame(tick);
    if (!reduce && ts > 0) { /* keep running for pulses */ }
  }
  let playT = 0;
  function play() { clearInterval(playT); setTarget(0, true); let i = 0; playT = setInterval(() => { i++; setTarget(i); if (i >= M.events.length - 1) clearInterval(playT); }, reduce ? 1600 : 1900); $('#play').textContent = 'Replay history'; }
  function cogneeMoment() { clearInterval(playT); setTarget(7, true); setTimeout(() => setTarget(8), reduce ? 50 : 700); }

  // ---- data
  async function load() {
    let d = null, live = false;
    if (!qs.get('snap')) { try { const r = await fetch('/api/system/probe', { cache: 'no-store' }); if (r.ok) { d = await r.json(); live = true; } } catch { /* fall back */ } }
    if (!d && ST.data) { // a later refresh failed (server restarting, network blip): keep the last good picture and say so
      $('#src').className = 'src snap'; $('#src').textContent = 'PROBE FAILED · showing ' + new Date(ST.data.snapshot_at).toLocaleTimeString(); return false;
    }
    if (!d && window.SYS_SNAP) d = window.SYS_SNAP;
    if (!d) { stage.innerHTML = '<p class="err">The probe did not answer and no snapshot is loaded. Nothing is drawn rather than invented.</p>'; return false; }
    ST.data = d; ST.live = live; P = {}; d.probes.forEach((p) => (P[p.id] = p)); ST.sim = null;
    const at = new Date(d.snapshot_at);
    $('#src').className = 'src ' + (live ? 'live' : 'snap'); $('#src').textContent = live ? 'LIVE · probed ' + at.toLocaleTimeString() : 'SNAPSHOT · real probe output frozen ' + at.toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
    return true;
  }

  // ---- boot
  function wire() {
    document.querySelectorAll('[data-dir]').forEach((b) => b.addEventListener('click', () => { qs.set('dir', b.dataset.dir); const u = new URL(location.href); u.searchParams.set('dir', b.dataset.dir); history.replaceState(null, '', u); ST.dir = b.dataset.dir; document.body.dataset.dir = ST.dir; build(); drawLoop(); panel(); syncDir(); }));
    document.querySelectorAll('[data-lens]').forEach((b) => b.addEventListener('click', () => setLens(b.dataset.lens)));
    $('#scrub').addEventListener('input', (e) => { clearInterval(playT); ST.target = +e.target.value; ST.step = reduce ? ST.target : ST.step; kick(); panel(); caption(); });
    $('#scrub').addEventListener('change', (e) => setTarget(Math.round(+e.target.value)));
    $('#prev').onclick = () => setTarget(Math.round(ST.target) - 1); $('#next').onclick = () => setTarget(Math.round(ST.target) + 1);
    $('#play').onclick = play; $('#cog').onclick = cogneeMoment;
    document.querySelectorAll('[data-ba]').forEach((b) => b.addEventListener('click', () => { clearInterval(playT); setTarget(b.dataset.ba === 'after' ? 8 : 7); }));
    $('#panel').addEventListener('click', (e) => { if (e.target.closest('[data-close]')) { ST.sel = null; ST.selEdge = null; if (['capacity', 'loops', 'spof', 'blast'].includes(ST.lens)) ST.lens = 'topology'; paint(); drawLoop(); panel(); syncLens(); return; } const g = e.target.closest('[data-go]'), l = e.target.closest('[data-loop]'), z = e.target.closest('[data-lens-go]'); if (g) select(g.dataset.go); if (l) { ST.loop = l.dataset.loop; drawLoop(); paint(); panel(); } if (z) setLens(z.dataset.lensGo); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') select(null); });
    $('#ticks').innerHTML = M.events.map((ev, i) => `<button style="left:${i / (M.events.length - 1) * 100}%" data-t="${i}" title="${html(ev.label)}"><span>${html(ev.label)}</span></button>`).join('');
    $('#ticks').addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (b) { clearInterval(playT); setTarget(+b.dataset.t); } });
    new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; if (visible) kick(); }).observe(stage);
    let rt = 0; new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => { syncNarrow(); if ((Math.abs(stage.clientWidth - ST.W) > 2 || ST.ph !== phone()) && ST.data) { ST.ph = phone(); build(); drawLoop(); } }, 120); }).observe(stage);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && ST.live) refresh(); });
  }
  function syncDir() { document.querySelectorAll('[data-dir]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.dir === ST.dir))); }
  async function refresh() { if (await load()) { paintStatic(); paint(); if (!ST.sel) panel(); } }
  (async function boot() {
    document.body.dataset.dir = ST.dir; syncNarrow(); wire(); syncDir(); syncLens();
    if (!(await load())) return;
    build(); drawLoop(); panel(); caption(); setTarget(ST.target, true); kick();
    if (qs.get('step')) setTarget(+qs.get('step'), true);
    if (qs.get('sel')) select(qs.get('sel'));
    if (ST.lens !== 'topology') setLens(ST.lens);
    if (ST.live) setInterval(() => { if (!document.hidden) refresh(); }, 15000);
    // idle tour: show Cognee joining once, 1.4 s after load, unless the user acts first or reduced motion
    if (!reduce && !qs.get('step') && !qs.get('sel') && !qs.get('notour')) { const t0 = setTimeout(() => cogneeMoment(), 1400); document.addEventListener('pointerdown', () => clearTimeout(t0), { once: true }); }
    window.__SYS = { ST, setTarget, select, setLens, BLAST, LOOPS };
  })();
})();
