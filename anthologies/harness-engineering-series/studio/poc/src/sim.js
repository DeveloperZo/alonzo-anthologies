'use strict';
/* SIMULATED token traffic. Not real data. One model for all three POCs:
   origin machine -> caller -> route (home slots | named frontier model) -> tokens + items done. */
const Sim = (() => {
  const KINDS = ['summarize', 'lintfix', 'testgen', 'docs', 'review'];
  const SPENT_CC = [['refactor studio/server.js', .4], ['Serennovas API endpoint', .3], ['Studio viewport design', .2], ['home library board', .1]];
  const SPENT_KIRO = [['write spec tasks', .6], ['review pull request', .4]];
  const R = (a, b) => a + Math.random() * (b - a);
  const pick = l => { let x = Math.random(), s = 0; for (const [k, w] of l) { s += w; if (x <= s) return k; } return l[l.length - 1][0]; };
  const SCENARIOS = {
    busy:      { label: 'Busy',            lime: false, cinn: false, rates: { 'factory@lemonpepper': .34, 'studio@lemonpepper': .02 } },
    quiet:     { label: 'Quiet',           lime: false, cinn: false, rates: { 'studio@lemonpepper': .008 } },
    premium:   { label: 'Premium burst',   lime: false, cinn: false, rates: { 'factory@lemonpepper': .12, 'claude@lemonpepper': .16, 'kiro@lemonpepper': .05 } },
    laptop:    { label: 'Laptop online',   lime: true,  cinn: false, rates: { 'factory@lemonpepper': .2, 'studio@lemonpepper': .02, 'studio@limesalt': .06, 'claude@limesalt': .07 } },
    cinnamon:  { label: 'cinnamonsugar added', lime: true, cinn: true, rates: { 'factory@lemonpepper': .17, 'factory@cinnamonsugar': .17, 'studio@limesalt': .03, 'claude@limesalt': .04 } },
    barely:    { label: 'Barely active',   lime: false, cinn: false, rates: { 'factory@lemonpepper': .04 } },
    moderate:  { label: 'Moderate',        lime: false, cinn: false, burst: true, rates: { 'factory@lemonpepper': .1, 'studio@lemonpepper': .025, 'kiro@lemonpepper': .03 } },
    firing:    { label: 'All firing',      lime: true,  cinn: true,  burst: true, rates: { 'factory@lemonpepper': .22, 'studio@lemonpepper': .04, 'claude@lemonpepper': .1, 'kiro@lemonpepper': .06, 'studio@limesalt': .05, 'claude@limesalt': .06, 'factory@cinnamonsugar': .12 } }
  };
  function create(initial) {
    const s = {
      t: 0, speed: 1, paused: false, scenario: 'busy', nextId: 1, reqs: [], events: [], hist: [], histT: 0,
      machines: [{ id: 'lemonpepper', on: true, exists: true }, { id: 'limesalt', on: false, exists: true }, { id: 'cinnamonsugar', on: false, exists: false }],
      slots: [null, null, null, null], slotTps: [48, 50, 46, 52], ctxMax: 65536,
      callers: [
        ['factory@lemonpepper', 'Factory', 'lemonpepper', 'home'], ['studio@lemonpepper', 'Studio', 'lemonpepper', 'home'],
        ['claude@lemonpepper', 'Claude Code', 'lemonpepper', 'frontier', 'claude-opus-5-5'], ['kiro@lemonpepper', 'Kiro', 'lemonpepper', 'frontier', 'claude-sonnet-5-5'],
        ['studio@limesalt', 'Studio', 'limesalt', 'home'], ['claude@limesalt', 'Claude Code', 'limesalt', 'frontier', 'claude-opus-5-5'],
        ['factory@cinnamonsugar', 'Factory', 'cinnamonsugar', 'home']
      ].map(([id, name, origin, route, model]) => ({ id, name, origin, route, model, rate: 0, acc: 0, lastActive: -99, inflight: 0, home: 0, prem: 0, items: 0, h: [] })),
      tot: { homeGen: 0, homePrompt: 0, premGen: 0, premPrompt: 0, items: 0 }, kinds: {}, failed: 0,
      models: {}, spent: {}, cur: { id: 'busy' },
      queueLen: 0, slotsBusy: 0, SCENARIOS, KINDS
    };
    s.log = []; s.slotStat = [0, 1, 2, 3].map(() => ({ n: 0, tok: 0 }));
    KINDS.forEach(k => s.kinds[k] = 0); s.kinds.run = 0;
    s.caller = id => s.callers.find(c => c.id === id);
    s.machine = id => s.machines.find(m => m.id === id);
    s.isActive = c => c.inflight > 0 || s.t - c.lastActive < 4;
    function event(text, type, caller) { s.events.unshift({ t: s.t, text, type, caller }); if (s.events.length > 40) s.events.pop(); }
    s.set = name => {
      const sc = SCENARIOS[name]; if (!sc) return; s.scenario = name;
      s.machine('limesalt').on = sc.lime; s.machine('cinnamonsugar').on = sc.cinn; s.machine('cinnamonsugar').exists = sc.cinn;
      s.callers.forEach(c => c.rate = sc.rates[c.id] || 0);
      if (name === 'premium' || sc.burst) s.callers.forEach(c => { if (c.route === 'frontier' && c.rate > 0) spawn(c); });
      event('Scenario: ' + sc.label, 'info');
      if (name === 'laptop') event('limesalt came online', 'info');
      if (name === 'cinnamon') event('cinnamonsugar joined the tailnet', 'info');
    };
    function spawn(c) {
      const studio = c.name === 'Studio', home = c.route === 'home';
      const r = {
        id: s.nextId++, caller: c, route: c.route, model: c.model, phase: 'go', t: 0, dur: c.route === 'frontier' ? R(.25, .45) : R(.9, 1.3), done: 0,
        prompt: home ? (studio ? R(6000, 42000) : R(1500, 6000)) : R(2000, 12000), gen: home ? (studio ? R(150, 900) : R(500, 1600)) : R(300, 2200),
        kind: studio ? 'run' : KINDS[Math.floor(Math.random() * 5)], waitT: 0, slot: -1, serveT: 0, spent: c.route === 'frontier' ? pick(c.name === 'Kiro' ? SPENT_KIRO : SPENT_CC) : null,
        pass: Math.random() < .985, vx: null, vy: null, tps: R(70, 95)
      };
      c.inflight++; c.lastActive = s.t; s.reqs.push(r);
    }
    function addTok(r, key, n) { const c = r.caller; if (r.route === 'home') { s.tot['home' + key] += n; c.home += n; } else { s.tot['prem' + key] += n; c.prem += n; } }
    function sample() {
      s.hist.push({ t: s.t, hg: s.tot.homeGen, hp: s.tot.homePrompt, pg: s.tot.premGen, pp: s.tot.premPrompt, it: s.tot.items });
      if (s.hist.length > 900) s.hist.shift();
      for (const c of s.callers) { c.h.push(c.home + c.prem); if (c.h.length > 400) c.h.shift(); }
    }
    s.val = (key, i) => { const h = s.hist; const k = key; const x = h[Math.max(0, Math.min(h.length - 1, i))]; return k === 'home' ? x.hg + x.hp : k === 'prem' ? x.pg + x.pp : k === 'homeGen' ? x.hg : k === 'premGen' ? x.pg : x.it; };
    s.rate = (key, win) => { const h = s.hist; if (h.length < 2) return 0; const last = h[h.length - 1]; let i = h.length - 1; while (i > 0 && last.t - h[i].t < win) i--; const a = s.val(key, i), b = s.val(key, h.length - 1); const dt = last.t - h[i].t; return dt > 0 ? (b - a) / dt : 0; };
    s.buckets = (key, n, w) => { const h = s.hist; const out = []; if (h.length < 2) return new Array(n).fill(0); const last = h[h.length - 1]; for (let b = n - 1; b >= 0; b--) { const t1 = last.t - b * w, t0 = t1 - w; const f = tt => { let i = h.length - 1; while (i > 0 && h[i].t > tt) i--; return s.val(key, i); }; out.push(Math.max(0, f(t1) - f(t0))); } return out; };
    s.premBy = () => { const o = {}; for (const [k, v] of Object.entries(s.spent)) { const [who, what] = k.split('|'); (o[who] = o[who] || { total: 0, what: {} }); o[who].total += v; o[who].what[what] = (o[who].what[what] || 0) + v; } return o; };
    s.step = (rdt) => {
      if (s.paused) return;
      let dt = Math.min(rdt, .05) * s.speed; const n = Math.max(1, Math.ceil(dt / .05)); dt /= n;
      for (let k = 0; k < n; k++) one(dt);
    };
    function one(dt) {
      s.t += dt;
      for (const c of s.callers) { if (c.rate > 0) { c.acc += c.rate * dt * R(.4, 1.6); while (c.acc >= 1) { c.acc -= 1; spawn(c); } } }
      for (let i = 0; i < 4; i++) s.slotTps[i] += (R(44, 54) - s.slotTps[i]) * Math.min(1, dt * .5);
      let qi = 0;
      for (const r of s.reqs) {
        const c = r.caller;
        if (r.phase === 'go') { r.t += dt; if (r.t >= r.dur) { addTok(r, 'Prompt', r.prompt); if (r.route === 'frontier') { r.phase = 'serve'; s.models[r.model] = s.models[r.model] || { tok: 0, last: 0 }; } else { r.phase = 'wait'; } } }
        else if (r.phase === 'wait') {
          r.waitT += dt; const free = s.slots.indexOf(null); if (free >= 0) { s.slots[free] = r; r.slot = free; r.phase = 'serve'; r.enterT = 0; } else r.qi = qi++;
        }
        if (r.phase === 'serve') {
          r.serveT += dt; c.lastActive = s.t; const rate = r.route === 'home' ? s.slotTps[r.slot] : r.tps; const p = Math.min(r.gen - r.done, rate * dt);
          r.done += p; addTok(r, 'Gen', p);
          if (r.route === 'frontier') { const m = s.models[r.model]; m.tok += p; m.last = s.t; const key = c.name + '|' + r.spent; s.spent[key] = (s.spent[key] || 0) + p + r.prompt * (p / r.gen); }
          if (r.done >= r.gen - 1e-6) { if (r.slot >= 0) { s.slotStat[r.slot].n++; s.slotStat[r.slot].tok += r.prompt + r.gen; s.slots[r.slot] = null; } r.phase = 'back'; r.t = 0; r.dur = .9; }
        } else if (r.phase === 'back') {
          r.t += dt; if (r.t >= r.dur) {
            r.phase = 'gone'; c.inflight--; c.lastActive = s.t;
            s.log.unshift({ t: s.t, id: r.id, callerId: c.id, caller: c.name, origin: c.origin, route: r.route, model: r.model, kind: r.route === 'home' ? r.kind : r.spent, pass: r.pass, prompt: Math.round(r.prompt), gen: Math.round(r.gen) }); if (s.log.length > 400) s.log.pop();
            if (r.route === 'home') {
              if (r.pass) { s.tot.items++; s.kinds[r.kind]++; c.items++; event(c.name + ' ' + r.kind + ' passed', 'item', c); }
              else { s.failed++; event(c.name + ' ' + r.kind + ' failed check', 'fail', c); }
            } else s.tot.premItems = (s.tot.premItems || 0) + 1, event(c.name + ' spent ' + Math.round(r.gen + r.prompt).toLocaleString() + ' on ' + r.spent, 'premium', c);
          }
        }
      }
      s.reqs = s.reqs.filter(r => r.phase !== 'gone');
      s.slotsBusy = s.slots.filter(Boolean).length; s.queueLen = s.reqs.filter(r => r.phase === 'wait').length;
      s.histT += dt; if (s.histT >= 1) { s.histT -= 1; sample(); }
    }
    s.set(initial && SCENARIOS[initial] ? initial : 'busy'); sample();
    for (let i = 0; i < 1500; i++) one(.1);  // warm-up: 150 s of busy traffic so the first frame is alive
    return s;
  }
  return { create };
})();
