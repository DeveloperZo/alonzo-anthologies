'use strict';
// Factory belt data: packages (cards, batch jobs, stories) and the gates each one really passed through, read-only.
// Every gate comes from a record on disk: runs\<card>\result.json (stages), judge-usage.jsonl (frontier tokens), pipelines\runs\usage.jsonl
// (home calls), board\floor.json (story steps). A gate that left no record is not shown. Nothing here starts or stops Factory.
const fs = require('fs'), path = require('path');
const WHL = process.env.WHL_ROOT || 'F:\\Programming\\williams-home-library';
const FAC = path.join(WHL, 'Factory'), PIPE = path.join(FAC, 'pipelines'), FLOOR = path.join(WHL, 'board', 'floor.json');
const CARD_ROOTS = [path.join(FAC, 'runs'), path.join(FAC, 'smoke', 'root', 'runs')];
const CARD_QUEUES = [path.join(FAC, 'queue'), path.join(FAC, 'smoke', 'root', 'queue')];
const rj = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const jl = (f) => { try { return fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean); } catch { return []; } };
const num = (s) => { const m = /^([\d.]+)(k?)$/i.exec(String(s)); return m ? Math.round(parseFloat(m[1]) * (m[2] ? 1000 : 1)) : null; };
const toS = (iso) => { const t = Date.parse(iso); return Number.isFinite(t) ? t / 1000 : null; };
const lineCount = (f) => { try { const b = fs.readFileSync(f); let n = 0; for (const c of b) if (c === 10) n++; return n; } catch { return null; } };
// any absolute path in free text (a drive-letter path or a UNC path) is cut to its basename before it leaves the server
const redact = (s) => String(s == null ? '' : s).replace(/(?:[A-Za-z]:[\\/]|\\\\)[^\s'"`<>|]*/g, (m) => { const b = m.replace(/[\\/]+$/, '').split(/[\\/]/).pop(); return b || '[path]'; });
const ID = /^(?!.*\.\.)[A-Za-z0-9_][A-Za-z0-9._-]{0,119}$/;   // starts with a letter, digit or '_', no '..' anywhere: '..' and '.x' are refused (400)

// ---- cards: the runner's own result.json ----
function cardPackage(dir, id, root) {
  const f = path.join(dir, 'result.json'), r = rj(f); if (!r) return null;
  const st = r.stages || {}, gates = [], src = { result: f };
  const stageNames = Object.keys(st), reason = String(r.reason || '');
  if (!stageNames.length) {   // died before any stage: the runner error names the step
    gates.push({ key: 'worktree', label: 'Worktree', lane: 'code', status: 'fail', detail: reason.split('\n')[0].slice(0, 200) });
  } else {
    if (st.worktree) gates.push({ key: 'worktree', label: 'Worktree', lane: 'code', status: 'pass', detail: `branch ${st.worktree.branch} at ${String(st.worktree.base || '').slice(0, 8)}` });
    if (st.setup) { const ok = st.setup.every((c) => c.code === 0); gates.push({ key: 'setup', label: 'Setup', lane: 'code', status: ok ? 'pass' : 'fail', seconds: sum(st.setup, 'seconds'), detail: st.setup.map((c) => `${c.cmd} -> ${c.code}`).join('; ') }); }
    if (st.baseline) { const rs = st.baseline.results || [], red = (st.baseline.red_at_base || []).length; gates.push({ key: 'baseline', label: 'Baseline', lane: 'code', status: 'pass', seconds: sum(rs, 'seconds'), detail: `${rs.length} checks before the change, ${red} red at base` }); }
    const atts = stageNames.filter((k) => /^attempt-\d+$/.test(k)).map((k) => ({ k, ...st[k] }));
    if (atts.length) {
      let tin = 0, tout = 0, known = 0;
      for (const a of atts) { const m = /Tokens: ([\d.]+k?) sent, ([\d.]+k?) received/.exec(String((a.worker || {}).tail || '')); if (m) { tin += num(m[1]) || 0; tout += num(m[2]) || 0; known++; } }
      const last = atts[atts.length - 1];
      gates.push({ key: 'worker', label: 'Worker', lane: 'home', status: (last.worker || {}).code === 0 ? 'pass' : 'fail', seconds: atts.reduce((a, x) => a + ((x.worker || {}).seconds || 0), 0), attempts: atts.length,
        tokens_in: known ? tin : null, tokens_out: known ? tout : null, route: 'habanero-worker / local model', tokens_note: known ? `from the worker's own "Tokens:" line (rounded to 0.1k), ${known} of ${atts.length} attempts` : 'the worker log kept no token line',
        detail: `${atts.length} attempt${atts.length > 1 ? 's' : ''}; files: ${((last.files || []).join(', ') || 'none')}${(last.out_of_scope || []).length ? '; out of scope: ' + last.out_of_scope.join(', ') : ''}` });
      const gl = last.gate || [], pass = last.passed === true;
      gates.push({ key: 'gate', label: 'Gate', lane: 'code', status: pass ? 'pass' : 'fail', seconds: sum(gl, 'seconds'), detail: gl.length ? gl.map((c) => `${c.cmd} -> ${c.code}`).join('; ') : 'no gate commands recorded' });
    }
    const js = stageNames.filter((k) => /^judge-\d+$/.test(k)), jfinal = st.judge;
    if (js.length || jfinal) {
      const uf = path.join(dir, 'judge-usage.jsonl'), us = jl(uf), v = jfinal || st[js[js.length - 1]] || {};
      const fl = String(r.reason || '').startsWith('judge error') || /^judge error/.test(String(v.reason || ''));
      gates.push({ key: 'judge', label: 'Judge', lane: 'frontier', status: v.verdict === 'accept' ? 'pass' : fl ? 'blocked' : 'fail', seconds: sum(us, 'seconds') || null, calls: us.length || null,
        tokens_in: us.length ? sum(us, 'prompt_tokens') : null, tokens_out: us.length ? sum(us, 'completion_tokens') : null, route: us[0] ? us[0].route : null,
        tokens_note: us.length ? 'judge-usage.jsonl, exact' : 'no judge-usage.jsonl in this run', detail: v.verdict ? `verdict ${v.verdict}${(v.reasons || []).length ? ': ' + v.reasons.join(' ').slice(0, 300) : ''}` : 'no verdict recorded' });
      if (us.length) src.judge_usage = uf;
    }
  }
  let outcome = r.outcome === 'output' ? 'passed' : 'failed', why = reason;
  if (outcome === 'failed' && /^(judge error|runner error)/.test(reason)) { outcome = 'blocked'; why = 'harness fault, not the work: ' + reason.split('\n')[0]; }
  if (outcome === 'failed') { const bad = gates.find((g) => g.status === 'fail'); if (!why && bad) why = bad.label + ' failed'; }
  const bad = gates.find((g) => g.status === 'fail' || g.status === 'blocked');
  const diff = path.join(dir, 'diff.patch'); if (fs.existsSync(diff)) src.diff = diff;
  for (const g of gates) if (g.detail) g.detail = redact(g.detail);
  return { id, source: 'card', root, title: id, outcome, reason: redact(why).slice(0, 600), stopped_at: outcome === 'passed' ? 'done' : (bad ? bad.key : 'worktree'), gates, seconds: r.seconds || null, t: toS(r.finished), started: toS(r.started),
    attempts: r.attempts || null, commit: r.commit || null, has_diff: !!src.diff, src };
}
const sum = (a, k) => Math.round((a || []).reduce((s, x) => s + (Number(x[k]) || 0), 0) * 10) / 10;

function cards() {
  const out = [], seen = new Set();
  for (const root of CARD_ROOTS) { let ds = []; try { ds = fs.readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory()); } catch {}
    for (const d of ds) { const key = root + '|' + d.name; if (seen.has(key)) continue; seen.add(key); const p = cardPackage(path.join(root, d.name), d.name, root); if (p) out.push(p); } }
  // cards waiting or being worked: a card file with no result yet
  for (const q of CARD_QUEUES) for (const d of ['inbox', 'process']) { let fs_ = []; try { fs_ = fs.readdirSync(path.join(q, d)).filter((f) => f.endsWith('.json') && !f.endsWith('.result.json')); } catch {}
    for (const f of fs_) { const id = f.replace(/\.json$/, ''), c = rj(path.join(q, d, f)) || {}; let m = 0; try { m = fs.statSync(path.join(q, d, f)).mtimeMs / 1000; } catch {}
      out.push({ id, source: 'card', title: c.title || id, outcome: 'blocked', reason: d === 'inbox' ? 'waiting in the inbox: the runner is not running' : 'marked in process but no runner is working it', stopped_at: 'intake', gates: [], t: m, src: { card: path.join(q, d, f) } }); } }
  return out.sort((a, b) => (b.t || 0) - (a.t || 0));
}

// ---- batch jobs: the pipeline's usage rows (one home call and one mechanical check each) ----
function jobs(limit, stopped) {
  const rows = jl(path.join(PIPE, 'runs', 'usage.jsonl')), pend = path.join(PIPE, 'queue', 'pending'), run = path.join(PIPE, 'queue', 'running');
  const list = (d) => { try { return fs.readdirSync(d).filter((f) => f.endsWith('.json')); } catch { return []; } };
  const out = rows.slice(-limit).reverse().map((u) => ({ id: u.id, source: 'job', kind: u.kind, title: u.id, outcome: u.check === true ? 'passed' : 'failed', reason: u.check === true ? '' : 'check failed: ' + (u.why || 'no reason recorded'),
    stopped_at: u.check === true ? 'done' : 'check', t: u.t1, seconds: Math.round((u.t1 - u.t0) * 10) / 10, has_output: fs.existsSync(path.join(PIPE, 'out', u.kind, u.id + '.md')),
    gates: [{ key: 'worker', label: 'Worker', lane: 'home', status: u.finish === 'stop' || u.finish === 'length' ? 'pass' : 'fail', seconds: Math.round((u.t1 - u.t0) * 10) / 10, tokens_in: u.prompt, tokens_out: u.completion, route: 'habanero-worker, slot ' + u.worker, tokens_note: 'usage.jsonl, exact', detail: 'finish: ' + u.finish },
      { key: 'check', label: 'Check', lane: 'code', status: u.check === true ? 'pass' : 'fail', detail: 'mechanical (non-empty, parses, size): ' + (u.why || '') }], src: { usage: path.join(PIPE, 'runs', 'usage.jsonl') } }));
  const waiting = list(pend), running = list(run);
  const blocked = [...running.map((f) => [f, 'running']), ...waiting.slice(0, 40).map((f) => [f, 'pending'])].map(([f, d]) => ({ id: f.replace(/\.json$/, ''), source: 'job', title: f.replace(/\.json$/, ''), outcome: 'blocked', t: null,
    reason: stopped ? (d === 'running' ? 'was running when Factory stopped' : 'waiting: Factory is stopped') : 'waiting for a free slot', stopped_at: 'queue', gates: [], src: { queue: path.join(PIPE, 'queue', d, f) } }));
  return { packages: [...blocked, ...out], waiting_total: waiting.length, running_total: running.length };
}

// ---- stories: the old board's belt (floor.json forge steps) ----
const ST_ORDER = ['designate', 'define', 'compile', 'execute', 'judge', 'verify', 'accept', 'deploy', 'observe'];
const ST_LANE = { define: 'frontier', judge: 'frontier', execute: 'home' };
function floorStories() {
  const f = rj(FLOOR); if (!f || !f.forge) return [];
  return f.forge.map((s) => {
    const by = {}; for (const x of s.steps || []) (by[x.step] = by[x.step] || []).push(x);
    const gates = ST_ORDER.filter((k) => by[k]).map((k) => { const xs = by[k], last = xs[xs.length - 1], tin = xs.reduce((a, x) => a + (x.tokens_in || 0), 0), tout = xs.reduce((a, x) => a + (x.tokens_out || 0), 0);
      const res = last.result === 'pass' ? 'pass' : last.result === 'fail' ? 'fail' : 'blocked';
      return { key: k, label: k[0].toUpperCase() + k.slice(1), lane: ST_LANE[k] || 'code', status: res, attempts: xs.length, tokens_in: tin || null, tokens_out: tout || null, route: (xs.find((x) => x.route) || {}).route || null,
        tokens_note: tin || tout ? 'floor.json step records' : null, detail: `${xs.length} step record${xs.length > 1 ? 's' : ''}; last result ${last.result}` }; });
    const lastG = gates[gates.length - 1], bad = [...gates].reverse().find((g) => g.status !== 'pass');
    const outcome = !lastG ? 'blocked' : lastG.status === 'pass' && lastG.key === 'observe' ? 'passed' : lastG.status === 'pass' ? 'blocked' : lastG.status === 'fail' ? 'failed' : 'blocked';
    return { id: s.id, source: 'story', title: s.id, outcome, reason: outcome === 'passed' ? '' : bad ? `${bad.label}: last result ${bad.status === 'blocked' ? 'wait' : 'fail'}` : 'no steps', stopped_at: lastG ? lastG.key : 'designate', gates, t: toS(s.end || s.start), started: toS(s.start), src: { floor: FLOOR } };
  });
}

function belt({ stopped = true } = {}) {
  const cs = cards(), js = jobs(120, stopped), ss = floorStories();
  const tally = (ps) => ps.reduce((a, p) => { a[p.outcome] = (a[p.outcome] || 0) + 1; return a; }, { passed: 0, failed: 0, blocked: 0 });
  const tok = (ps, lane) => { let i = 0, o = 0, n = 0, un = 0; for (const p of ps) for (const g of p.gates) if (g.lane === lane) { if (g.tokens_in == null && g.tokens_out == null) un++; else { i += g.tokens_in || 0; o += g.tokens_out || 0; n++; } } return { tokens_in: i, tokens_out: o, gates_counted: n, gates_unmeasured: un }; };
  return { at: Date.now() / 1000, lanes: {
    cards: { title: 'Cards', blurb: 'Runner cards: worktree, setup, baseline, worker on the home model, gate, judge on a frontier model.', packages: cs, tally: tally(cs), home: tok(cs, 'home'), frontier: tok(cs, 'frontier'), sources: [CARD_ROOTS[0], CARD_ROOTS[1], CARD_QUEUES[0]] },
    jobs: { title: 'Batch jobs', blurb: 'Pipeline jobs: one home-model call and a mechanical check. No frontier gate.', packages: js.packages, tally: tally(js.packages), home: tok(js.packages, 'home'), frontier: tok(js.packages, 'frontier'),
      waiting_total: js.waiting_total, running_total: js.running_total, shown: js.packages.length, sources: [path.join(PIPE, 'runs', 'usage.jsonl'), path.join(PIPE, 'queue')] },
    stories: { title: 'Stories', blurb: 'The older ForgeAgent stories from the old board.', packages: ss, tally: tally(ss), home: tok(ss, 'home'), frontier: tok(ss, 'frontier'), sources: [FLOOR] } } };
}

// read-only detail for one card: its diff and the judge's words, from the run folder only
function card(id, root) {
  if (!ID.test(id || '')) return { code: 400, error: 'bad card id' };
  const rt = CARD_ROOTS.find((r) => r === root) || CARD_ROOTS[0], dir = path.resolve(rt, id); if (path.dirname(dir) !== rt) return { code: 400, error: 'outside the runs folder' };
  const r = rj(path.join(dir, 'result.json')); if (!r) return { code: 404, error: 'no result.json for this card' };
  let diff = null; try { const b = fs.readFileSync(path.join(dir, 'diff.patch'), 'utf8'); diff = b.slice(0, 60000); } catch {}
  // only the documented parts: diff.patch, and the reason and judge verdict from result.json
  const j = r.stages && r.stages.judge || null;
  return { id, diff, reason: redact(r.reason), judge: j ? { verdict: j.verdict || null, reasons: (j.reasons || []).map(redact) } : null };
}
// ---- the floor: one day of packages, compact, with start and finish times for the replay scrubber ----
const dayKey = (t) => { const d = new Date(t * 1000), p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
const GMAP = { worktree: 'prep', setup: 'prep', baseline: 'prep', worker: 'worker', gate: 'check', check: 'check', judge: 'judge' };
function floor(day) {
  const rows = jl(path.join(PIPE, 'runs', 'usage.jsonl')), cs = cards().filter((c) => c.t && c.source === 'card' && c.gates);
  const days = {}; const bump = (t, k) => { const d = dayKey(t); (days[d] = days[d] || { day: d, jobs: 0, jobs_passed: 0, jobs_failed: 0, cards: 0, cards_passed: 0, cards_failed: 0, cards_blocked: 0 })[k]++; return days[d]; };
  for (const u of rows) { const d = bump(u.t1, 'jobs'); d[u.check === true ? 'jobs_passed' : 'jobs_failed']++; }
  for (const c of cs) { const d = bump(c.t, 'cards'); d['cards_' + c.outcome]++; }
  const list = Object.values(days).sort((a, b) => a.day.localeCompare(b.day)), want = /^\d{4}-\d{2}-\d{2}$/.test(day || '') ? day : (list.length ? list[list.length - 1].day : dayKey(Date.now() / 1000));
  const pk = [];
  for (const u of rows) if (dayKey(u.t1) === want) pk.push({ id: u.id, s: 'job', kind: u.kind, w: u.worker, t0: u.t0, t1: u.t1, o: u.check === true ? 'passed' : 'failed', why: u.check === true ? '' : (u.why || ''), out: fs.existsSync(path.join(PIPE, 'out', u.kind, u.id + '.md')),
    g: [{ k: 'worker', l: 'home', s: 'pass', sec: Math.round((u.t1 - u.t0) * 10) / 10, ti: u.prompt, to: u.completion }, { k: 'check', l: 'code', s: u.check === true ? 'pass' : 'fail' }] });
  for (const c of cs) if (dayKey(c.t) === want) {
    const t1 = c.t, t0 = c.started || (t1 - (c.seconds || 30)); pk.push({ id: c.id, s: 'card', root: c.root, t0, t1, o: c.outcome, why: c.reason ? c.reason.slice(0, 300) : '', diff: c.has_diff, att: c.attempts,
      g: c.gates.map((g) => ({ k: GMAP[g.key] || g.key, raw: g.key, l: g.lane, s: g.status, sec: g.seconds || null, ti: g.tokens_in, to: g.tokens_out, route: g.route || null, d: String(g.detail || '').slice(0, 160) })) });
  }
  pk.sort((a, b) => a.t0 - b.t0);
  const waiting = (() => { try { return fs.readdirSync(path.join(PIPE, 'queue', 'pending')).filter((f) => f.endsWith('.json')).length; } catch { return null; } })();
  const running = (() => { try { return fs.readdirSync(path.join(PIPE, 'queue', 'running')).filter((f) => f.endsWith('.json')).length; } catch { return null; } })();
  const inbox = CARD_QUEUES.reduce((a, q) => a + ['inbox', 'process'].reduce((b, d) => { try { return b + fs.readdirSync(path.join(q, d)).filter((f) => f.endsWith('.json') && !f.endsWith('.result.json')).length; } catch { return b; } }, 0), 0);
  return { at: Date.now() / 1000, day: want, days: list, packages: pk, queue: { pending: waiting, running, cards_waiting: inbox }, sources: { jobs: path.join(PIPE, 'runs', 'usage.jsonl'), cards: CARD_ROOTS, queue: path.join(PIPE, 'queue') } };
}
// ---- stories: the real Factory (ForgeAgent). One events.jsonl per story packet, one line per step (board\README.md "The Factory belt") ----
const STORY_ROOTS = [path.join(FAC, 'packets'), path.join(WHL, 'stories')];
const STEPS = ['designate', 'define', 'compile', 'execute', 'judge', 'verify', 'accept', 'deploy', 'observe'];
const WHO = { designate: 'zo', define: 'frontier', compile: 'code', execute: 'home', judge: 'frontier', verify: 'code', accept: 'zo', deploy: 'code', observe: 'code' };
const ALIAS = { build: 'execute', work: 'execute', worker: 'execute', attempt: 'execute', aider: 'execute' };
const PACKET_DOCS = /^[A-Za-z0-9._-]{1,80}\.md$/;
function storyList() {
  const out = [];
  for (const root of STORY_ROOTS) { let ds = []; try { ds = fs.readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory()); } catch {}
    for (const d of ds) {
      const f = path.join(root, d.name, 'events.jsonl'); if (!fs.existsSync(f)) continue;
      const raw = jl(f), ev = []; let prevT = null;
      raw.forEach((e, i) => { const step = ALIAS[e.step] || e.step; if (!STEPS.includes(step) && step !== 'stop') return;
        // a line without times (the open Accept wait, for one) is placed at the previous line's finish and marked untimed
        let t0 = toS(e.started) ?? toS(e.finished), t1 = toS(e.finished) ?? t0; const untimed = t0 == null;
        if (untimed) { if (prevT == null) return; t0 = t1 = prevT; } prevT = t1;
        // a 'running' line marks a start; the line that finishes it comes later with the same step and item
        ev.push({ i: i + 1, step, loop: e.loop || null, item: e.item || null, att: e.attempt ?? null, r: e.result || null, label: e.label || null, route: e.route || null,
          t0, t1, untimed: untimed || undefined, ti: e.tokens_in ?? null, to: e.tokens_out ?? null, cap: e.output_cap ?? null, vp: e.passed ?? null, vf: e.failed ?? null, vt: e.total ?? null }); });
      if (!ev.length) continue;
      let st = null; try { st = fs.statSync(f); } catch {}
      const docs = (() => { try { return fs.readdirSync(path.join(root, d.name)).filter((x) => PACKET_DOCS.test(x)); } catch { return []; } })();
      out.push({ id: d.name, root, file: f, lines: raw.length, modified: st ? st.mtimeMs / 1000 : null, docs, ev });
    } }
  return out;
}
// a story's state at time T (Infinity = now), from its own lines only
function storyAt(s, T) {
  const ev = s.ev.filter((e) => (e.r === 'running' ? e.t0 : e.t1) <= T), last = ev[ev.length - 1];
  const gates = {}; for (const k of STEPS) gates[k] = { pass: 0, fail: 0, wait: 0, running: 0, ti: 0, to: 0, tok_lines: 0, labels: {}, last: null };
  let loops = new Set();
  for (const e of ev) { if (e.step === 'stop') continue; const g = gates[e.step]; if (e.loop) loops.add(e.loop);
    if (e.r === 'pass') g.pass++; else if (e.r === 'fail') g.fail++; else if (e.r === 'wait') g.wait++; else if (e.r === 'running') g.running++;
    if (e.ti != null || e.to != null) { g.ti += e.ti || 0; g.to += e.to || 0; g.tok_lines++; }
    if (e.label && e.r === 'fail') g.labels[e.label] = (g.labels[e.label] || 0) + 1; g.last = e; }
  let state = 'not started', at = null, why = '';
  if (last) {
    at = last.step;
    // an open 'running' line is closed by a later line with the same step and item
    const open = last.r === 'running';
    if (last.step === 'stop') { state = 'stopped'; why = 'stopped' + (last.label ? ': ' + last.label : ''); }
    else if (last.step === 'observe' && last.r === 'pass' && last.loop !== 'skeleton') { state = 'done'; why = 'observed working'; }
    else if (last.r === 'wait') { state = 'waiting'; why = WHO[last.step] === 'zo' || last.step === 'define' ? 'waiting on Zo at ' + last.step : 'waiting at ' + last.step; }
    else if (open) { state = 'running'; why = `${last.step}${last.item ? ' ' + last.item : ''} started, no finish line`; }
    else if (last.r === 'fail') { state = 'failed'; why = `${last.step}${last.item ? ' ' + last.item : ''} failed${last.label ? ': ' + last.label : ''}${last.att ? ', try ' + last.att : ''}`; }
    else { state = 'between'; why = `${last.step} passed; the next step has no line yet`; }
  }
  return { state, at, why, loop: last ? last.loop : null, loops: [...loops], gates, n: ev.length, last: last || null };
}
function stories(T) {
  const list = storyList(), at = T == null ? Infinity : T;
  return { at: Date.now() / 1000, steps: STEPS, who: WHO, roots: STORY_ROOTS,
    stories: list.map((s) => ({ id: s.id, file: s.file, lines: s.lines, modified: s.modified, docs: s.docs, t0: s.ev[0].t0, t1: Math.max(...s.ev.map((e) => e.t1 || 0)), ev: s.ev, now: storyAt(s, at) })) };
}
function packetDoc(id, name) {
  if (!ID.test(id || '') || !PACKET_DOCS.test(name || '')) return { code: 400, error: 'story id and a .md name only' };
  for (const root of STORY_ROOTS) { const dir = path.resolve(root, id), f = path.resolve(dir, name);
    if (path.dirname(dir) !== root || path.dirname(f) !== dir) continue;
    try { const st = fs.statSync(f); if (!st.isFile() || st.size > 1e6) return { code: 400, error: 'not a readable file' }; return { id, name, bytes: st.size, lines: lineCount(f), modified: st.mtimeMs / 1000, text: fs.readFileSync(f, 'utf8') }; } catch {} }
  return { code: 404, error: 'no such packet file' };
}
// Nothing leaves these routes with an absolute path in it. Paths inside williams-home-library become relative to its parent
// ("williams-home-library\Factory\packets\...\events.jsonl", still a usable source pointer); any other absolute path becomes its basename.
const HOME_PARENT = path.dirname(WHL);
const pub = (v) => {
  if (typeof v === 'string') return v.replace(/(?<![\w.+-])(?:[A-Za-z]:[\\/]|\\\\)[^\s'"`<>|]*/g, (m) => { const r = path.relative(HOME_PARENT, m); if (r && !r.startsWith('..') && !path.isAbsolute(r)) return r; const b = m.replace(/[\\/]+$/, '').split(/[\\/]/).pop(); return b || '[path]'; });
  if (Array.isArray(v)) return v.map(pub);
  if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) o[k] = (k === 'text' || k === 'diff') && typeof v[k] === 'string' && /\n/.test(v[k]) ? v[k] : pub(v[k]); return o; }   // file contents (packet text, diff) are the documented output, kept as written
  return v;
};
// card() takes the root it was given: relative (as published) or absolute
const cardPub = (id, root) => pub(card(id, root && !path.isAbsolute(root) ? path.resolve(HOME_PARENT, root) : root));
module.exports = { pub, belt: (o) => pub(belt(o)), card: cardPub, floor: (d) => pub(floor(d)), stories: (T) => pub(stories(T)), packetDoc: (id, name) => pub(packetDoc(id, name)) };
