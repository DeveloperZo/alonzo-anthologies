'use strict';
// Viewport data: follows requests through habanero (llama.cpp) and reports what really happened.
// Real sources only. Nothing here invents a number; a source that is down is reported as down.
//   habanero  GET /health /props /slots /metrics   (key from %USERPROFILE%\.studio\secrets\habanero-api-key, never sent to the browser)
//   meter     GET http://127.0.0.1:8099/api         (mac-studio meter: named callers that use :8081; not built here)
//   pipeline  Factory\pipelines\{queue,runs\usage.jsonl}   (queue depth, finished jobs, checks, where outputs landed)
//   studio    data\ollama-log.jsonl                 (Studio's own usage per round, with thread id)
//   claude    ~\.claude\projects\**\*.jsonl         (paid tokens from Claude Code on this PC, today)
//   factory   board\status.json                     (Factory stories)
// shortcut: llama.cpp's own counters only move when a request ends, so live tokens/s is the change in /slots n_decoded
// between two polls; a request shorter than one poll (0.5 s) is not seen live and is counted only by the meter.
const fs = require('fs'), path = require('path'), os = require('os');

module.exports = function makeViewport({ DATA, loadSettings, activeRuns }) {
  const S = () => loadSettings();
  // Version stamp: API is the contract number the page checks (public/viewport.js NEEDS_API); BUILD is a hash of this file as it
  // was when the server started, so a page and a server that disagree can be seen on screen.
  const API = 2, BUILD = require('crypto').createHash('sha1').update(fs.readFileSync(__filename)).update(fs.readFileSync(path.join(__dirname, 'server.js'))).digest('hex').slice(0, 8);
  // The Viewport reads llama-server itself (/slots, /metrics, /props), not the chat URL: habaneroUrl may point at the meter
  // proxy (:8081, which forwards /v1 only). shortcut: llama-server is assumed on port 8080 of the same host; set
  // settings.habaneroServer (e.g. http://100.99.221.23:8080) if it ever moves.
  const habUrl = () => { if (S().habaneroServer) return String(S().habaneroServer).replace(/\/$/, '');
    try { const u = new URL(S().habaneroUrl || 'http://100.99.221.23:8080/v1'); return `${u.protocol}//${u.hostname}:8080`; } catch { return 'http://100.99.221.23:8080'; } };
  const keyFile = path.join(process.env.STUDIO_SECRETS_DIR || path.join(os.homedir(), '.studio', 'secrets'), 'habanero-api-key');
  const readKey = () => { try { return fs.readFileSync(keyFile, 'utf8').trim(); } catch { return ''; } };
  const LEDGER = path.join(DATA, 'viewport-ledger.jsonl');
  const WHL = process.env.WHL_ROOT || S().whlDir || 'F:\\Programming\\williams-home-library'; // WHL_ROOT wins, like factory-belt.js, so a private copy never touches the real Factory
  const PIPE = path.join(WHL, 'Factory', 'pipelines');
  const MAXH = 360; // samples kept (3 min at 2 Hz)

  const st = {
    props: null, slots: new Map(), hist: [], recent: [], src: {}, counters: null, prevCounters: null,
    meter: null, pipeline: null, factory: null, claude: null, studioRows: [], pipeRows: [], tps: 0, pps: 0,
    lastTick: 0, ledgerToday: { req: 0, prompt: 0, gen: 0, day: '' }, ledgerAll: { req: 0, prompt: 0, gen: 0, since: null },
  };
  const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  // ---- ledger: every request this process saw finish, kept on disk so all-time survives restarts ----
  function loadLedger() {
    try {
      for (const l of fs.readFileSync(LEDGER, 'utf8').split('\n')) {
        if (!l) continue; let r; try { r = JSON.parse(l); } catch { continue; }
        if (r.fix) { st.ledgerAll.gen += r.gen; if (r.day === day()) st.ledgerToday.gen += r.gen; const o = st.recent.find((x) => x.slot === r.slot && x.task === r.task && x.end === r.end); if (o) o.gen += r.gen; continue; }
        st.ledgerAll.req++; st.ledgerAll.prompt += r.prompt || 0; st.ledgerAll.gen += r.gen || 0; st.ledgerAll.since = st.ledgerAll.since || r.end;
        if (r.day === day()) { st.ledgerToday.req++; st.ledgerToday.prompt += r.prompt || 0; st.ledgerToday.gen += r.gen || 0; }
        st.recent.push(r);
      }
      st.recent = st.recent.slice(-60);
    } catch {}
    st.ledgerToday.day = day();
  }
  function record(r) {
    if (st.ledgerToday.day !== day()) st.ledgerToday = { req: 0, prompt: 0, gen: 0, day: day() };
    st.ledgerAll.req++; st.ledgerAll.prompt += r.prompt; st.ledgerAll.gen += r.gen; st.ledgerAll.since = st.ledgerAll.since || r.end;
    st.ledgerToday.req++; st.ledgerToday.prompt += r.prompt; st.ledgerToday.gen += r.gen;
    st.recent.push(r); if (st.recent.length > 60) st.recent.shift();
    try { fs.appendFileSync(LEDGER, JSON.stringify(r) + '\n'); } catch {}
  }

  async function hget(p, text) {
    const k = readKey();
    const r = await fetch(habUrl() + p, { headers: k ? { authorization: 'Bearer ' + k } : {}, signal: AbortSignal.timeout(2500) });
    if (!r.ok) throw new Error(`${p} HTTP ${r.status}`);
    return text ? r.text() : r.json();
  }
  const parseProm = (t) => { const o = {}; for (const l of t.split('\n')) { const m = l.match(/^([a-zA-Z_:][\w:]*)\s+([-+0-9.eE]+|NaN)\s*$/); if (m) o[m[1]] = Number(m[2]); } return o; };
  const ok = (n, extra = {}) => { st.src[n] = { ok: true, t: Date.now(), ...extra }; };
  const bad = (n, e) => { st.src[n] = { ok: false, t: Date.now(), error: String(e && e.message || e).slice(0, 160) }; };

  // ---- habanero poll: the fast loop ----
  let polling = false;
  async function pollSlots() {
    if (polling) return; polling = true;
    try {
      if (!st.props) { try { st.props = await hget('/props'); } catch (e) { bad('habanero', e); } }
      const tReq = Date.now(), arr = await hget('/slots'), tMid = (tReq + Date.now()) / 2;
      // the link's real round trip: one HTTP GET to habanero over Tailscale (includes llama-server's own answer time)
      st.rtt = st.rtt == null ? Date.now() - tReq : st.rtt * 0.8 + (Date.now() - tReq) * 0.2;
      const now = Date.now(), dt = st.lastTick ? (now - st.lastTick) / 1000 : 0; st.lastTick = now;
      let dDec = 0, dPro = 0;
      const seen = new Set();
      for (const s of arr) {
        const nt = Array.isArray(s.next_token) ? s.next_token[0] || {} : s.next_token || {};
        // Measured on habanero's build: while the prompt is read, n_prompt_tokens is the prompt size and n_prompt_tokens_processed
        // counts up to it; once writing starts, n_prompt_tokens = processed + decoded (the whole slot). So the prompt is
        // processed + cache once decoded > 0. This matches the Factory's own usage rows (1830 and 9712 prompt tokens, 2026-12-08).
        const dec0 = nt.n_decoded || 0, proc = s.n_prompt_tokens_processed || 0, cache = s.n_prompt_tokens_cache || 0;
        const cur = { id: s.id, busy: !!s.is_processing, task: s.id_task, prompt: dec0 > 0 ? proc + cache : (s.n_prompt_tokens || 0), processed: proc,
          decoded: dec0, remain: nt.n_remain, max: s.params && s.params.n_predict > 0 ? s.params.n_predict : null, ctx: s.n_ctx };
        seen.add(s.id);
        const prev = st.slots.get(s.id) || { busy: false };
        // a request ends when the slot goes idle or starts another task
        if (prev.busy && (!cur.busy || cur.task !== prev.task)) finish(prev, now);
        // partial = first seen after it had already started (viewport just started, or a short gap): no start time, no TTFT
        if (cur.busy && (!prev.busy || cur.task !== prev.task)) { cur.t0 = now; cur.partial = !st.polled || cur.decoded > 60; /* > one poll of writing: it began before we looked */ cur.tFirst = cur.decoded > 0 ? now : null; cur.tps = 0; cur.hist = []; cur.all = []; }
        else if (cur.busy) {
          cur.t0 = prev.t0; cur.partial = prev.partial; cur.tFirst = prev.tFirst || (cur.decoded > 0 ? now : null); cur.hist = prev.hist || []; cur.all = prev.all || [];
          const d1 = cur.decoded - prev.decoded, p1 = cur.processed - prev.processed;
          if (dt > 0 && d1 >= 0) { dDec += d1; if (cur.decoded > 0 && prev.decoded > 0) { cur.all.push([d1, dt]); } }
          if (dt > 0 && p1 >= 0 && cur.decoded === 0) dPro += p1;
          // speed = written tokens over the last 2 s of writing, from (time, n_decoded) pairs; the time is the middle of the GET,
          // so the link's delay does not count. (The old average of per-poll rates counted the reading phase as 0 and ran ~20% low.)
          if (cur.decoded > 0) { cur.hist.push([tMid, cur.decoded]); while (cur.hist.length > 2 && tMid - cur.hist[1][0] >= 2000) cur.hist.shift(); }
          const h0 = cur.hist[0], h1 = cur.hist[cur.hist.length - 1];
          cur.tps = h0 && h1 && h1[0] - h0[0] >= 900 ? (h1[1] - h0[1]) / ((h1[0] - h0[0]) / 1000) : 0;
        }
        st.slots.set(s.id, cur);
      }
      if (dt > 0) {
        st.tps = [...st.slots.values()].reduce((a, s) => a + (s.busy ? s.tps || 0 : 0), 0); st.pps = st.pps * 0.4 + (dPro / dt) * 0.6;
        st.hist.push({ t: now, tps: Math.round(dDec / dt * 10) / 10, pps: Math.round(dPro / dt), busy: arr.filter((x) => x.is_processing).length,
          ph: [...st.slots.values()].sort((a, b) => a.id - b.id).map((s) => !s.busy ? 'i' : s.decoded > 0 ? 'g' : 'p').join('') });
        if (st.hist.length > MAXH) st.hist.shift();
      }
      ok('habanero'); st.polled = true;
    } catch (e) { bad('habanero', e); st.tps = 0; st.pps = 0; }
    polling = false;
  }
  function finish(p, now) {
    const gen = p.decoded, all = p.all || [], tk = all.reduce((a, x) => a + x[0], 0), ts = all.reduce((a, x) => a + x[1], 0);
    if (!p.prompt && !gen) return;
    // speed = tokens written / seconds, over the polls where this slot was writing (measured, not end-to-end)
    record({ day: day(), end: new Date(now).toISOString(), start: new Date(p.t0).toISOString(), partial: !!p.partial, slot: p.id, task: p.task, prompt: p.prompt, gen,
      secs: Math.round((now - p.t0) / 100) / 10, ttft: p.tFirst && !p.partial ? Math.round((p.tFirst - p.t0) / 100) / 10 : null, tps: ts > 1 ? Math.round(tk / ts * 10) / 10 : null,
      caller: null, how: null, likely: liveCaller().how === 'likely' ? liveCaller().name : null, landed: null, judged: null, cut: p.max && gen >= p.max ? 'length' : null });
  }

  // ---- slower sources ----
  async function pollSlow() {
    try { st.counters = parseProm(await hget('/metrics', true)); ok('metrics'); } catch (e) { bad('metrics', e); }
    try { const r = await fetch('http://127.0.0.1:8099/api', { signal: AbortSignal.timeout(2000) }); st.meter = await r.json(); ok('meter'); } catch (e) { st.meter = null; bad('meter', e); }
    try { readPipeline(); ok('pipeline'); } catch (e) { bad('pipeline', e); }
    // board\status.json (the old board's collector): Factory stories, service health, alerts, machines. Kept so the old board is not needed.
    try { const f = JSON.parse(fs.readFileSync(path.join(WHL, 'board', 'status.json'), 'utf8')); const inv = f.inventory || [];
      st.factory = { at: f.generated_at, ageS: Math.round((Date.now() - Date.parse(f.generated_at)) / 1000), stories: (f.factory || []).map((x) => ({ id: x.id, step: x.step, loop: x.loop, item: x.item, result: x.result, since: x.since, ending: x.ending })),
        active: (f.factory || []).filter((x) => !x.ending).length,
        services: (f.services || []).map((x) => ({ id: x.id, label: x.label, up: !!x.up, down_means: x.down_means })),
        inventory: { up: inv.filter((x) => x.up).length, total: inv.length, down: inv.filter((x) => !x.up).map((x) => x.id) },
        alerts: ((f.alerts || {}).active || []).map((x) => ({ id: x.id, level: x.level, text: x.text, since: x.since })),
        machines: (f.machines || []).map((x) => ({ name: x.name, online: !!x.online, last_seen: x.last_seen })) }; ok('factory'); } catch (e) { bad('factory', e); }
    try { readStudio(); ok('studio'); } catch (e) { bad('studio', e); }
    try { readClaude(); ok('claude'); } catch (e) { bad('claude', e); }
  }
  const count = (d) => { try { return fs.readdirSync(d).length; } catch { return 0; } };
  const tailJsonl = (f, n) => { try { return fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).slice(-n).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean); } catch { return []; } };
  function readPipeline() {
    const q = path.join(PIPE, 'queue');
    const rows = tailJsonl(path.join(PIPE, 'runs', 'usage.jsonl'), 200);
    st.pipeRows = rows;
    const waiting = []; try { for (const f of fs.readdirSync(path.join(q, 'pending')).slice(0, 6)) { const j = JSON.parse(fs.readFileSync(path.join(q, 'pending', f), 'utf8')); waiting.push({ kind: j.kind, name: String(j.path || j.id || f).split(/[\\/]/).slice(-2).join('/') }); } } catch {}
    const running = []; try { for (const f of fs.readdirSync(path.join(q, 'running'))) { const j = JSON.parse(fs.readFileSync(path.join(q, 'running', f), 'utf8')); running.push({ kind: j.kind, name: String(j.path || j.id || f).split(/[\\/]/).slice(-2).join('/') }); } } catch {}
    st.pipeline = { pending: count(path.join(q, 'pending')), running: running.length, runningJobs: running, done: count(path.join(q, 'done')), failed: count(path.join(q, 'failed')), next: waiting,
      stopped: fs.existsSync(path.join(PIPE, 'STOP')) };
  }
  function readStudio() { st.studioRows = tailJsonl(path.join(DATA, 'ollama-log.jsonl'), 200); }
  const claudeCache = new Map(); // file -> {mtime,size,today}
  function readClaude() {
    const root = path.join(os.homedir(), '.claude', 'projects'); const today = day(); let inp = 0, out = 0, calls = 0;
    const midnight = new Date(); midnight.setHours(0, 0, 0, 0);
    const walk = (d, depth) => { let es = []; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
      for (const e of es) { const p = path.join(d, e.name); if (e.isDirectory()) { if (depth < 3) walk(p, depth + 1); } else if (e.name.endsWith('.jsonl')) file(p); } };
    const file = (p) => {
      let s; try { s = fs.statSync(p); } catch { return; } if (s.mtimeMs < midnight.getTime()) return;
      let c = claudeCache.get(p);
      if (!c || c.mtime !== s.mtimeMs || c.size !== s.size || c.day !== today) {
        c = { mtime: s.mtimeMs, size: s.size, day: today, inp: 0, out: 0, calls: 0 };
        const seen = new Set();
        for (const l of fs.readFileSync(p, 'utf8').split('\n')) { if (!l.includes('"usage"')) continue; let j; try { j = JSON.parse(l); } catch { continue; }
          const u = j.message && j.message.usage; if (!u || !j.timestamp || new Date(j.timestamp) < midnight) continue;
          const id = (j.message.id || '') + (j.requestId || ''); if (id && seen.has(id)) continue; seen.add(id);
          c.inp += (u.input_tokens || 0); c.out += (u.output_tokens || 0); c.calls++; }
        claudeCache.set(p, c);
      }
      inp += c.inp; out += c.out; calls += c.calls;
    };
    walk(root, 0); st.claude = { day: today, input: inp, output: out, calls };
    // paid tokens in the last minute: change of the day's totals over the samples kept (one per 5 s)
    const nowT = Date.now(); (st.paidHist = st.paidHist || []).push([nowT, inp, out]); st.paidHist = st.paidHist.filter((x) => nowT - x[0] < 75000);
    const a = st.paidHist.find((x) => nowT - x[0] <= 65000 && x[1] <= inp && x[2] <= out) || st.paidHist[0];
    st.claude.lastMin = { input: Math.max(0, inp - a[1]), output: Math.max(0, out - a[2]), spanS: Math.round((nowT - a[0]) / 1000) };
  }

  // ---- who made a request, and where it landed: matched against records the callers wrote ----
  // The last poll before a request ends can miss up to half a second of tokens (measured: 591 seen vs 600 sent,
  // 1487 vs 1500). So a caller's own count is allowed to be ahead by one poll's worth, and when it matches it replaces ours.
  const used = new Set();
  const near = (c, r) => c != null && c >= r.gen && c - r.gen <= Math.max(40, (r.tps || 60) * 0.8);
  function fix(r, c) { if (c !== r.gen) { const d = c - r.gen; r.genSeen = r.gen; r.gen = c; st.ledgerAll.gen += d; if (r.day === st.ledgerToday.day) st.ledgerToday.gen += d; try { fs.appendFileSync(LEDGER, JSON.stringify({ fix: true, day: r.day, end: r.end, slot: r.slot, task: r.task, gen: d }) + '\n'); } catch {} } }
  function attribute(r) {
    if (r.caller && r.how === 'matched') return;
    const end = Date.parse(r.end);
    // Factory pipeline: its usage row has the same prompt token count and finished within seconds of the slot going idle
    for (const p of st.pipeRows) if (!used.has('p' + p.id + p.t1) && p.prompt === r.prompt && near(p.completion, r) && Math.abs(p.t1 * 1000 - end) < 20000) {
      used.add('p' + p.id + p.t1); fix(r, p.completion); r.caller = 'Factory pipeline'; r.how = 'matched'; r.landed = `out\\${p.kind}`; r.judged = p.check ? 'check passed (mechanical)' : `check failed: ${p.why}`; r.item = p.id; r.cut = p.finish === 'length' ? 'length' : r.cut; return; }
    // Meter (named key): same prompt and completion counts, ended within seconds
    // the meter counts prompt tokens the same way (prompt incl. cache); its ts is when the reply finished at the caller
    for (const m of ((st.meter || {}).recent || [])) if (m.prompt === r.prompt && near(m.completion, r) && Math.abs(Date.parse(m.ts) - end) < 20000 && !used.has('m' + m.ts + m.prompt + m.completion)) {
      used.add('m' + m.ts + m.prompt + m.completion); fix(r, m.completion); r.caller = meterName(m.caller); r.how = 'matched'; r.landed = `reply to ${m.caller} (meter)`; return; }
    // Studio: a logged round with the same output count (OpenCode reports step tokens) inside the window
    for (const s of st.studioRows) if (near(s.eval_count, r) && s.prompt_eval_count === r.prompt && Math.abs(Date.parse(s.ts) - end) < 20000 && !used.has('s' + s.ts + s.thread)) {
      used.add('s' + s.ts + s.thread); fix(r, s.eval_count);
      r.caller = 'Studio bot'; r.how = 'matched'; r.landed = `chat thread ${s.thread}`; r.thread = s.thread; r.judged = null; return; }
  }
  // llama.cpp does not say who sent a running request. A caller is named live only when it is the ONE source that showed
  // fresh activity in the last 90 s (its own record, not a guess from a folder): Factory usage rows without errors, a Studio
  // run in progress, or a meter caller that finished a request. Otherwise the slot says unknown until the request lands.
  // meter caller key name -> the name the Viewport shows ('hermes' is the Hermes agents' own meter key, added 2026-12-09)
  function meterName(c) { return c === 'factory' ? 'Factory pipeline' : c === 'studio' ? 'Studio bot' : c === 'hermes' ? 'Hermes' : 'meter: ' + c; }
  function liveCaller() {
    const now = Date.now(), c = new Set();
    const lastPipe = st.pipeRows[st.pipeRows.length - 1];
    if (lastPipe && !lastPipe.error && now - lastPipe.t1 * 1000 < 90000) c.add('Factory pipeline');
    if (activeRuns && activeRuns() > 0) c.add('Studio bot');
    for (const m of ((st.meter || {}).recent || [])) if (now - Date.parse(m.ts) < 90000) c.add(meterName(m.caller));
    return c.size === 1 ? { name: [...c][0], how: 'likely' } : { name: null, how: c.size ? 'several' : 'unknown' };
  }

  function snapshot() {
    for (const r of st.recent) if (!(r.caller && r.how === 'matched') && Date.now() - Date.parse(r.end) < 90000) attribute(r);
    const live = liveCaller(), c = st.counters || {}, nctx = st.props && st.props.default_generation_settings && st.props.default_generation_settings.n_ctx;
    const slots = [...st.slots.values()].sort((a, b) => a.id - b.id).map((s) => {
      const phase = !s.busy ? 'idle' : s.decoded > 0 ? 'generating' : 'prompt';
      // an idle slot still reports its last request; show nothing rather than numbers that look live
      if (!s.busy) return { id: s.id, phase, task: null, prompt: 0, processed: 0, decoded: 0, max: null, ctx: s.ctx || nctx, fill: 0, tps: 0, ageS: 0, caller: null, how: null };
      return { id: s.id, phase, task: s.task, prompt: s.prompt, processed: s.processed, decoded: s.decoded, max: s.max, ctx: s.ctx || nctx,
        fill: s.busy ? (s.prompt + s.decoded) / (s.ctx || nctx || 65536) : 0, tps: Math.round((s.tps || 0) * 10) / 10, ageS: s.busy ? Math.round((Date.now() - s.t0) / 100) / 10 : 0,
        caller: s.busy ? live.name : null, how: s.busy ? live.how : null };
    });
    const m = st.meter, paid = st.claude || { input: 0, output: 0 };
    const localToday = st.ledgerToday.prompt + st.ledgerToday.gen, paidToday = paid.input + paid.output;
    return { api: API, build: BUILD, started: st.startedAt, link: { rttMs: st.rtt == null ? null : Math.round(st.rtt), host: habUrl().replace(/^https?:\/\//, '') }, t: Date.now(), up: !!(st.src.habanero && st.src.habanero.ok), model: st.props && st.props.model_alias, nSlots: (st.props && st.props.total_slots) || slots.length, ctx: nctx,
      tps: Math.round(st.tps * 10) / 10, pps: Math.round(st.pps), slots, hist: st.hist.slice(-240), recent: st.recent.slice(-30).reverse(),
      queue: { deferred: c['llamacpp:requests_deferred'] ?? null, processing: c['llamacpp:requests_processing'] ?? null, pipeline: st.pipeline, factory: st.factory },
      totals: { server: { prompt: c['llamacpp:prompt_tokens_total'] ?? null, gen: c['llamacpp:tokens_predicted_total'] ?? null, note: 'since habanero last restarted; moves only when a request ends' },
        observed: { today: st.ledgerToday, all: st.ledgerAll, note: 'requests this viewport saw finish; counting since ' + (st.ledgerAll.since || 'now') },
        meter: m ? { today: m.today, all: m.all_time, byCaller: m.by_caller_today, busy5: m.busy_pct_last_5min } : null,
        paid: { ...paid, note: 'Claude Code on this PC, input+output tokens, no cache reads' },
        share: localToday + paidToday > 0 ? { local: localToday, paid: paidToday, pct: Math.round(localToday / (localToday + paidToday) * 1000) / 10 } : null },
      sources: st.src };
  }

  // ---- history: read from the recorder (history/recorder.py) through this server; the key never reaches the browser ----
  // The recorder writes one record per request (slot, start, first token, end, tokens, caller). Totals for any range are summed here
  // from those records, one function for the timeline, the range totals and the evidence, so they cannot disagree.
  // A request counts in the range its END falls in: [from, to). shortcut: no pro-rating of a request across a range edge.
  const hURL = () => String(S().historyUrl || 'http://100.99.221.23:4390').replace(/\/$/, '');
  const hKey = () => { try { return fs.readFileSync(path.join(path.dirname(keyFile), 'viewport-history-key'), 'utf8').trim(); } catch { return ''; } };
  // The recorder lives on habanero over Tailscale and can blink. One retry after 400 ms, then the last good answer for the same path
  // (marked _stale with its time), so a page poll does not turn into a 502. With nothing to fall back on, the error stands.
  const hLast = new Map();
  async function hfetch(p) {
    const k = hKey(); if (!k) throw new Error(`the history key file is missing (${path.join(path.dirname(keyFile), 'viewport-history-key')})`);
    let lastErr;
    for (let i = 0; i < 2; i++) {
      if (i) await new Promise((r) => setTimeout(r, 400));
      let r; try { r = await fetch(hURL() + p, { headers: { authorization: 'Bearer ' + k }, signal: AbortSignal.timeout(8000) }); } catch (e) { lastErr = new Error(`history recorder not reachable at ${hURL()}: ${e.cause && e.cause.code || e.message}`); continue; }
      if (!r.ok) { lastErr = new Error(`history recorder answered HTTP ${r.status} for ${p.split('?')[0]}`); continue; }
      const v = await r.json(); hLast.set(p, { at: Date.now(), v }); return v;
    }
    const g = hLast.get(p); if (g && g.v && typeof g.v === 'object' && !Array.isArray(g.v)) return { ...g.v, _stale: new Date(g.at).toISOString() };
    throw lastErr;
  }  const dayRange = (d) => { const [y, m, dd] = d.split('-').map(Number); const a = new Date(y, m - 1, dd).getTime() / 1000; return [a, new Date(y, m - 1, dd + 1).getTime() / 1000]; };
  const jl = (f) => { try { return fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean); } catch { return []; } };
  function enrich(reqs) {   // landing, from the callers' own records, same match rule as the live view
    const [lo, hi] = reqs.length ? [Math.min(...reqs.map((r) => r.t1)) - 60, Math.max(...reqs.map((r) => r.t1)) + 60] : [0, 0];
    const fac = jl(path.join(PIPE, 'runs', 'usage.jsonl')).filter((u) => u.t1 >= lo && u.t1 <= hi), stu = jl(path.join(DATA, 'ollama-log.jsonl')).map((s) => ({ ...s, t1: Date.parse(s.ts) / 1000 })).filter((s) => s.t1 >= lo && s.t1 <= hi);
    const usedF = new Set(), usedS = new Set();
    for (const r of reqs) {
      if (r.landed) continue;
      if (r.caller === 'factory' || r.caller === 'direct') { const u = fac.find((x) => !usedF.has(x) && x.prompt === r.prompt && x.completion === r.gen && Math.abs(x.t1 - r.t1) < 20);
        if (u) { usedF.add(u); r.landed = 'out\\' + u.kind; r.judged = u.check ? 'check passed (mechanical)' : 'check failed: ' + u.why; r.item = u.id; if (r.caller === 'direct') r.caller = 'factory'; continue; } }
      if (r.caller === 'studio' || r.caller === 'direct') { const s = stu.find((x) => !usedS.has(x) && x.prompt_eval_count === r.prompt && x.eval_count === r.gen && Math.abs(x.t1 - r.t1) < 20);
        if (s) { usedS.add(s); r.landed = 'chat thread ' + s.thread; r.thread = s.thread; if (r.caller === 'direct') r.caller = 'studio'; } }
    }
    return reqs;
  }
  const emptyT = () => ({ requests: 0, prompt: 0, gen: 0, byCaller: {} });
  function sumRange(reqs, from, to) {
    const t = emptyT();
    for (const r of reqs) if (r.t1 >= from && r.t1 < to) { const c = r.caller || 'unknown'; const b = t.byCaller[c] || (t.byCaller[c] = { requests: 0, prompt: 0, gen: 0 });
      t.requests++; t.prompt += r.prompt; t.gen += r.gen; b.requests++; b.prompt += r.prompt; b.gen += r.gen; }
    return t;
  }
  function minutes(reqs, d) {
    const [lo, hi] = dayRange(d), out = new Array(Math.ceil((hi - lo) / 60)).fill(null);
    for (const r of reqs) { if (r.t1 < lo || r.t1 >= hi) continue; const i = Math.floor((r.t1 - lo) / 60), m = out[i] || (out[i] = {}); const c = r.caller || 'unknown'; m[c] = (m[c] || 0) + r.gen; }
    return out.map((m) => m || 0);
  }
  function counterDelta(samples, from, to) {   // server's own tokens-written counter between two times; a drop means the server restarted
    let gen = 0, prev = null, n = 0;
    for (const s of samples) { if (s[0] < from || s[0] > to || s[2] == null) { continue; } if (prev != null) { const d = s[2] - prev; gen += d < 0 ? s[2] : d; } prev = s[2]; n++; }
    return { gen, samples: n };
  }
  const hcache = new Map();
  async function loadDay(d) {
    const c = hcache.get(d); if (c && Date.now() - c.at < 2500) return c.v;
    const [rq, sm, hl] = await Promise.all([hfetch('/h/requests?day=' + d), hfetch('/h/samples?day=' + d + '&step=10'), hfetch('/h/health')]);
    const reqs = enrich(rq.requests.slice().sort((a, b) => a.t1 - b.t1)), samples = sm.samples;
    // coverage: the recorder samples the model's counters every second; a gap of more than 20 s is a time it was not watching
    const gaps = []; for (let i = 1; i < samples.length; i++) if (samples[i][0] - samples[i - 1][0] > 20) gaps.push([samples[i - 1][0], samples[i][0]]);
    const v = { day: d, requests: reqs, samples, health: hl, coverage: { from: samples.length ? samples[0][0] : null, to: samples.length ? samples[samples.length - 1][0] : null, gaps,
      backfilled: reqs.filter((r) => r.how === 'backfill').length },
      minutes: minutes(reqs, d), stale: [rq, sm, hl].map((x) => x._stale).filter(Boolean).sort()[0] || null };
    hcache.set(d, { at: Date.now(), v }); return v;
  }
  // ---- per-request list for the Viewport detail panels: one row per request, from the records each source keeps ----
  // GET /api/viewport/history/list?day=&route=all|home|frontier|claude|kiro&q=&limit=   Newest first. Nothing invented:
  // a field the source does not keep is null (Claude and Kiro keep no duration; Kiro keeps credits, not tokens; home requests cost $0).
  async function requestList(d, url) {
    const [lo, hi] = dayRange(d), want = url.searchParams.get('route') || 'all', q = (url.searchParams.get('q') || '').toLowerCase(), limit = Math.min(500, Number(url.searchParams.get('limit')) || 200);
    const rows = [], errors = {}, has = (r) => want === 'all' || want === r || (want === 'frontier' && (r === 'claude' || r === 'kiro'));
    if (has('home')) { try { const v = await loadDay(d); for (const r of v.requests) rows.push({ t: r.t1, route: 'home', caller: r.caller === 'direct' ? 'unknown' : r.caller, tin: r.prompt, tout: r.gen, secs: r.t0 ? Math.round((r.t1 - r.t0) * 10) / 10 : null, credits: null, usd: 0, note: r.landed || (r.slot != null ? 'slot ' + r.slot : null) }); } catch (e) { errors.home = String(e.message || e); } }
    if (has('claude')) { try { for (const r of claudeRows(lo, hi)) rows.push({ t: r[0], route: 'claude', caller: 'Claude Code', tin: r[1] + r[2] + r[3], tout: r[4], secs: null, credits: null, usd: claudeCost([r]).usd, note: r[5] }); } catch (e) { errors.claude = String(e.message || e); } }
    if (has('kiro')) { const led = kiroLedger(d); if (!led) errors.kiro = 'no Kiro Crew usage ledger for ' + d; else for (const r of led) rows.push({ t: r[0], route: 'kiro', caller: r[2], tin: null, tout: null, secs: r[4] == null ? null : r[4], credits: Math.round(r[1] * 100) / 100, usd: kiroCost(r[1]), note: r[5] || r[3] || null }); }
    const to = Number(url.searchParams.get('to')) || Infinity, byCost = url.searchParams.get('sort') === 'cost', out = rows.filter((r) => r.t <= to && (!q || [r.route, r.caller, r.note].some((x) => String(x || '').toLowerCase().includes(q)))).sort(byCost ? (a, b) => (b.usd || 0) - (a.usd || 0) || b.t - a.t : (a, b) => b.t - a.t);
    const sm = (k) => Math.round(out.reduce((a, r) => a + (r[k] || 0), 0) * 100) / 100;
    return { day: d, count: out.length, shown: Math.min(limit, out.length), rows: out.slice(0, limit), errors, totals: { credits: sm('credits'), usd: sm('usd'), tin: sm('tin'), tout: sm('tout') }, sort: byCost ? 'cost' : 'newest' };
  }  const today = () => day();
  async function history(p, url, res, J) {
    try {
      const d = url.searchParams.get('day') || today();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return J(res, 400, { error: 'day must be YYYY-MM-DD' });
      if (p.endsWith('/flows')) return J(res, 200, await flows(url));
      if (p.endsWith('/live')) { const at = Number(url.searchParams.get('at')); if (at) { if (!(at > 0 && at <= Date.now() / 1000 + 1)) return J(res, 400, { error: 'at is epoch seconds, not in the future' });
        return J(res, 200, await liveAt(at, url.searchParams.has('since') ? Number(url.searchParams.get('since')) : null)); } return J(res, 200, await live(url)); }
      if (p.endsWith('/live/day')) return J(res, 200, await liveDay(d));
      if (p.endsWith('/factory/status')) return J(res, 200, factoryStatus());
      if (p.endsWith('/factory/jobs')) return J(res, 200, factoryJobs(url));
      if (p.endsWith('/factory/output')) { const o = factoryOutput(url); return J(res, o.code || 200, o); }
      if (p.endsWith('/days')) return J(res, 200, { ...(await hfetch('/h/days')), today: today(), health: await hfetch('/h/health'), build: BUILD, api: API });
      if (p.endsWith('/list')) return J(res, 200, await requestList(d, url));
      const v = await loadDay(d);
      if (p.endsWith('/day')) return J(res, 200, { ...v, samples: v.samples.map((s) => [s[0], s[3], s[4]]), samples_step_s: 10, samples_note: 'the recorder samples every 1 s; this view keeps the last sample of each 10 s', build: BUILD, api: API, now: Date.now() / 1000 });
      if (p.endsWith('/totals')) { const from = Number(url.searchParams.get('from')), to = Number(url.searchParams.get('to'));
        if (!(from < to)) return J(res, 400, { error: 'from and to are epoch seconds, from < to' });
        const t = sumRange(v.requests, from, to); return J(res, 200, { day: d, from, to, ...t, server: { ...counterDelta(v.samples, from, to), recorded: sumRange(v.requests.filter((r) => r.how !== 'backfill'), Math.max(from, v.coverage.from || to), to).gen }, coverage: v.coverage, backfilled: v.requests.filter((r) => r.how === 'backfill' && r.t1 >= from && r.t1 < to).length }); }
      return J(res, 404, { error: 'no such history route' });
    } catch (e) { return J(res, e.code === 400 ? 400 : 502, { error: String(e.message || e), source: 'history' }); }
  }

  // ---- flows: tokens per model source x consumer x machine, for any time range, from history ----
  // GET /api/viewport/flows?from=<epoch s>&to=<epoch s>[&step=<s>]. One record set per source; every number is summed from records.
  //   habaneropowder  the history recorder (one record per request; consumer = the 8081 meter key that sent it)
  //   claude          Claude Code transcripts (~/.claude/projects/**/*.jsonl, usage on each assistant message, deduplicated by message id)
  //   anthropic-api   the Factory relay (LiteLLM): no token data (it runs without a database; its log has request lines only)
  //   kiro            no readable usage file on this PC
  // A request or message counts in the range its end time falls in.
  const ccCache = new Map();   // transcript file -> { mtime, size, rows: [t, input, cacheRead, cacheCreate, output, model, id] }
  function claudeRows(from, to) {
    const root = path.join(os.homedir(), '.claude', 'projects'), out = [], seen = new Map();
    const walk = (d, depth) => { let es = []; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch { return; } for (const e of es) { const p = path.join(d, e.name); if (e.isDirectory()) { if (depth < 3) walk(p, depth + 1); } else if (e.name.endsWith('.jsonl')) file(p, e.name); } };
    const file = (p) => { let s; try { s = fs.statSync(p); } catch { return; } if (s.mtimeMs / 1000 < from) return;   // a file last written before the range has nothing in it
      let c = ccCache.get(p);
      if (!c || c.mtime !== s.mtimeMs || c.size !== s.size) { c = { mtime: s.mtimeMs, size: s.size, rows: [], turns: [] };
        for (const l of fs.readFileSync(p, 'utf8').split('\n')) {
          // a turn = a prompt the person typed (a user line whose content is text, not a tool result)
          if (l.includes('"type":"user"')) { let j; try { j = JSON.parse(l); } catch { continue; } const m = j.message; if (j.timestamp && m && typeof m.content === 'string' && !j.isMeta) c.turns.push(Date.parse(j.timestamp) / 1000); continue; }
          if (!l.includes('"usage"')) continue; let j; try { j = JSON.parse(l); } catch { continue; }
          const m = j.message, u = m && m.usage; if (!u || !j.timestamp || !m.model || m.model === '<synthetic>') continue;
          const cw = u.cache_creation || {};   // Claude Code splits cache writes into 1-hour and 5-minute ones; they are priced differently
          c.rows.push([Date.parse(j.timestamp) / 1000, u.input_tokens || 0, u.cache_read_input_tokens || 0, u.cache_creation_input_tokens || 0, u.output_tokens || 0, m.model, (m.id || '') + (j.requestId || ''),
            cw.ephemeral_1h_input_tokens || 0, cw.ephemeral_5m_input_tokens || 0]); }
        ccCache.set(p, c); }
      // one message is written as several lines (one per content block) with the same id; the usage grows, so keep the largest
      for (const r of c.rows) if (r[0] >= from && r[0] < to) { const k = r[6] || out.length + ':' + r[0], o = seen.get(k); if (!o) { const n = r.slice(); seen.set(k, n); out.push(n); } else for (const i of [1, 2, 3, 4, 7, 8]) o[i] = Math.max(o[i] || 0, r[i] || 0); }
      for (const t of c.turns || []) if (t >= from && t < to) out.turns.push(t); };
    out.turns = []; walk(root, 0); return out;
  }
  // Minimal v1 shape: one row per origin machine x route, plus one reconciled total and the live speed per route.
  //   route 'habaneropowder' = the home model (history recorder records); route '<model name>' = a frontier model (Claude Code transcripts).
  //   items_done = real completion records only: a Factory job whose check passed (Factory/pipelines/runs/usage.jsonl), a Studio run
  //   that finished (data/runs.jsonl). Anything unmeasured is null with a reason, never 0.
  // Origin: requests carry no host in any record here; the meter key says which program sent it, and those programs run on this PC.
  async function flows(url) {
    const now = Date.now() / 1000, to = Math.min(Number(url.searchParams.get('to')) || now, now + 1), from = Number(url.searchParams.get('from')) || dayRange(today())[0];
    if (!(from < to)) throw Object.assign(new Error('from and to are epoch seconds, from < to'), { code: 400 });
    if (to - from > 31 * 86400) throw Object.assign(new Error('a range can be at most 31 days'), { code: 400 });
    const rows = {}, notes = [], row = (origin, route, kind) => rows[origin + '|' + route] || (rows[origin + '|' + route] = { origin, route, kind, tokens_in: 0, tokens_out: 0, requests: 0, items_done: null, items_reason: null });
    const ORIGIN = { factory: 'lemonpepper', studio: 'lemonpepper' }, origin = (c) => ORIGIN[c] || null;
    // home model
    const days = []; for (const d = new Date(from * 1000); d.setHours(0, 0, 0, 0) / 1000 < to && days.length < 32; d.setDate(d.getDate() + 1)) days.push(day(d));
    let covFrom = null;
    try { for (const d of days) { const v = await loadDay(d); if (v.coverage.from != null) covFrom = covFrom == null ? v.coverage.from : Math.min(covFrom, v.coverage.from);
      for (const r of v.requests) if (r.t1 >= from && r.t1 < to) { const x = row(origin(r.caller), 'habaneropowder', 'home'); x.tokens_in += r.prompt; x.tokens_out += r.gen; x.requests++;
        if (to >= now - 5 && r.t1 >= now - 60) x._out60 = (x._out60 || 0) + r.gen; } } }
    catch (e) { notes.push('habaneropowder: ' + (e.message || e)); }
    const unknownHome = rows['null|habaneropowder']; if (unknownHome) unknownHome.origin_reason = 'sent straight to 8080, not through the meter, so nothing records who sent it';
    // items done on the home model, from this PC: Factory checks passed + Studio runs finished
    const home = rows['lemonpepper|habaneropowder'];
    if (home) {
      const fac = jl(path.join(PIPE, 'runs', 'usage.jsonl')).filter((u) => u.t1 >= from && u.t1 < to && u.check === true).length;
      const runs = jl(path.join(DATA, 'runs.jsonl')), firstRun = runs.length ? Date.parse(runs[0].ts) / 1000 : null;
      const stu = runs.filter((r) => r.state === 'finished' && Date.parse(r.ts) / 1000 >= from && Date.parse(r.ts) / 1000 < to).length;
      home.items_done = fac + stu; home.items_parts = { factory_checks_passed: fac, studio_runs_finished: stu };
      if (firstRun == null || firstRun > from) home.items_reason = `Studio runs are counted only since the run log started (${firstRun == null ? 'no run finished yet' : new Date(firstRun * 1000).toISOString()}); Factory jobs are counted for the whole range`;
    }
    if (unknownHome) unknownHome.items_reason = 'no completion record for traffic that skips the meter';
    // frontier models: Claude Code transcripts on this PC, by exact model name
    try { for (const r of claudeRows(from, to)) { const x = row('lemonpepper', r[5], 'frontier'); x.tokens_in += r[1] + r[2] + r[3]; x.tokens_out += r[4]; x.requests++; x.items_reason = 'Claude Code writes no task-done signal; tokens only'; } }
    catch (e) { notes.push('claude transcripts: ' + (e.message || e)); }
    // per origin x route rate: written tokens of the requests that ended in the last 60 s, divided by 60 (exact, about a minute behind).
    // llama.cpp does not say who sent a running request, so a live per-origin rate can only come from finished, attributed records.
    const live = to >= now - 5;
    const out = Object.values(rows).map(({ _out60, ...x }) => ({ ...x, items_per_million_tokens: x.items_done == null || !(x.tokens_in + x.tokens_out) ? null : Math.round(x.items_done / ((x.tokens_in + x.tokens_out) / 1e6) * 10) / 10,
      tok_s_last_60s: !live ? null : x.kind === 'home' ? Math.round((_out60 || 0) / 60 * 10) / 10 : null,
      tok_s_reason: !live ? 'the range ends in the past' : x.kind === 'home' ? 'written tokens of requests that ended in the last 60 s, / 60' : 'transcripts are written after each message; no rate' }));
    const routes = {}; for (const x of out) { const r = routes[x.route] || (routes[x.route] = { route: x.route, kind: x.kind, tokens_in: 0, tokens_out: 0, requests: 0, live_tok_s: null }); r.tokens_in += x.tokens_in; r.tokens_out += x.tokens_out; r.requests += x.requests; }
    const hp = routes.habaneropowder || (routes.habaneropowder = { route: 'habaneropowder', kind: 'home', tokens_in: 0, tokens_out: 0, requests: 0 });
    hp.live_tok_s = st.src.habanero && st.src.habanero.ok ? Math.round(st.tps * 10) / 10 : null; if (hp.live_tok_s == null) hp.live_reason = 'habanero not answering';
    // each slot's own speed: its n_decoded change over the last 2 s (the route figure is their sum). llama.cpp decodes all busy
    // slots in one batch, one token per slot per step, so slots that are all writing show the same speed; a slot reading its prompt shows 0.
    hp.live_slots = hp.live_tok_s == null ? null : [...st.slots.values()].sort((a, b) => a.id - b.id).map((s) => ({ slot: s.id, phase: !s.busy ? 'idle' : s.decoded > 0 ? 'writing' : 'reading', task: s.busy ? s.task : null, tok_s: s.busy ? Math.round((s.tps || 0) * 10) / 10 : 0 }));
    // one day total for habanero: llama-server's own counters (prompt incl. cached + written) since it started today, plus the recorded
    // requests that ended earlier today on the server it replaced. The records say who; this says how much.
    const dayTotal = await habDayTotal();
    for (const r of Object.values(routes)) if (r.kind === 'frontier') r.live_reason = 'transcripts are written after each message; no live rate';
    return { api: API, from, to, rule: 'a request counts in the range its end falls in; tokens_in counts cached prompt tokens too',
      rows: out, routes: Object.values(routes), recorder_from: covFrom, habanero_day_total: dayTotal,
      unmeasured: [{ route: 'frontier models through the Factory relay (claude-fable, claude-opus, claude-sonnet, claude-haiku)', reason: 'the relay (LiteLLM) runs without a database and logs request lines only, no model or tokens' },
        { route: 'Kiro', reason: 'no readable usage file on this PC' }, { origin: 'limesalt', reason: 'no records from it reach this PC yet' }], notes };
  }
  async function habDayTotal() {
    let dayTotal = null;
    try { const v = await loadDay(today()), ls = v.health && v.health.llama_started, mid = dayRange(today())[0], s = v.samples[v.samples.length - 1];
      const drop = v.samples.some((x, i) => i && x[2] != null && v.samples[i - 1][2] != null && x[2] < v.samples[i - 1][2]);
      if (!ls || !s) dayTotal = { tokens: null, reason: !ls ? 'the recorder cannot read when llama-server started' : 'no counter samples today' };
      else if (ls < mid) dayTotal = { tokens: null, reason: 'llama-server started before midnight, so its counters include yesterday' };
      else if (drop) dayTotal = { tokens: null, reason: 'the counters dropped today (a restart the recorder saw), so they do not cover the whole day' };
      else { const pre = v.requests.filter((r) => r.t1 < ls), recs = v.requests, cin = (s[1] || 0) + (s[5] || 0), cout = s[2] || 0;
        const pin = pre.reduce((a, r) => a + r.prompt, 0), pout = pre.reduce((a, r) => a + r.gen, 0), rin = recs.reduce((a, r) => a + r.prompt, 0), rout = recs.reduce((a, r) => a + r.gen, 0);
        dayTotal = { day: today(), at: s[0], tokens: cin + cout + pin + pout, tokens_in: cin + pin, tokens_out: cout + pout,
          parts: { server_counters_since_start: { since: ls, tokens_in: cin, tokens_out: cout, cached_in: s[5] }, records_before_server_start: { requests: pre.length, tokens_in: pin, tokens_out: pout } },
          records: { requests: recs.length, tokens: rin + rout }, not_in_records: cin + cout + pin + pout - rin - rout,
          not_in_records_reason: 'traffic sent straight to 8080 before the recorder started (20:09), and requests still running at this time' }; } }
    catch (e) { dayTotal = { tokens: null, reason: 'history: ' + (e.message || e) }; }
    return dayTotal;
  }

  // ---- GET /api/viewport/live: exactly what the layers view (public/poc/layers.html) draws, in one call ----
  // Devices come from `tailscale status`; this PC is lemonpepper. Apps on the HOME lane are named by the 8081 meter key that sent the
  // request (factory, studio); those programs run here, so their device is lemonpepper. Apps on the FRONTIER lane: Claude from Claude
  // Code's transcripts on this PC; Kiro from Kiro Crew's own turn log (credits, no tokens); Cursor and OpenAI have no local usage source.
  // Rates: home route = live, the sum of each slot's own decode speed; per app = tokens of requests that ended in the last 30 s / 30.
  const THIS_DEVICE = 'lemonpepper';   // shortcut: the PC's Tailscale name; its Windows hostname differs
  const LIVE_DEVICES = [{ id: 'limesalt', kind: 'laptop' }, { id: 'lemonpepper', kind: 'desktop' }, { id: 'cinnamonsugar', kind: 'phone' }];
  const HOME_APP = { factory: 'factory', studio: 'studio', hermes: 'hermes', 'Factory pipeline': 'factory', 'Studio bot': 'studio', Hermes: 'hermes' };
  const TS_EXE = process.platform === 'win32' ? 'C:\\Program Files\\Tailscale\\tailscale.exe' : 'tailscale';
  const tsState = { at: 0, peers: null, err: 'not read yet' };
  function tailscale() {
    if (Date.now() - tsState.at < 30000) return tsState; tsState.at = Date.now();
    require('child_process').execFile(TS_EXE, ['status', '--json'], { timeout: 5000, windowsHide: true }, (e, out) => {
      if (e) { tsState.err = 'tailscale status: ' + String(e.message).slice(0, 120); return; }
      try { const j = JSON.parse(out), all = [{ ...j.Self, Online: true }, ...Object.values(j.Peer || {})];
        tsState.peers = Object.fromEntries(all.map((p) => [String(p.DNSName || p.HostName || '').split('.')[0].toLowerCase(), { online: !!p.Online, ip: (p.TailscaleIPs || [])[0] || null, lastSeen: p.LastSeen || null }]));
        tsState.err = null; } catch (x) { tsState.err = 'tailscale status: ' + x.message; } });
    return tsState;
  }
  const kiroCache = new Map();   // crew-log file -> { mtime, size, turns: [[t, credits]] }
  function kiroTurns(from) {
    const root = path.join(os.homedir(), '.kiro', 'crew', 'crew-log', 'sessions'), out = []; out.starts = [];
    let ds = []; try { ds = fs.readdirSync(root); } catch { return null; }
    for (const d of ds) { const p = path.join(root, d, 'log.jsonl'); let s; try { s = fs.statSync(p); } catch { continue; } if (s.mtimeMs / 1000 < from) continue;
      let c = kiroCache.get(p);
      if (!c || c.mtime !== s.mtimeMs || c.size !== s.size) {
        // the log only grows: read just the new bytes (from the last complete line), or all of it if it shrank
        let from0 = 0; if (c && s.size > c.size) from0 = c.size; else c = null;
        c = c || { turns: [], starts: [] }; c.mtime = s.mtimeMs;
        const fd = fs.openSync(p, 'r'), buf = Buffer.alloc(s.size - from0); fs.readSync(fd, buf, 0, buf.length, from0); fs.closeSync(fd);
        const txt = buf.toString('utf8'), cut = txt.lastIndexOf('\n') + 1; c.size = from0 + Buffer.byteLength(txt.slice(0, cut));
        for (const l of txt.slice(0, cut).split('\n')) {
          // activity: a turn starting, or a model step starting or ending inside a turn (one turn can run many minutes)
          if (/"type":"(turn\/started|step\/started|step\/completed)"/.test(l)) { const m = l.match(/"time":(\d+)/); if (m) c.starts.push(Number(m[1]) / 1000); continue; }
          if (!l.includes('"type":"turn/completed"')) continue; let j; try { j = JSON.parse(l); } catch { continue; }
          if (j.data && typeof j.data.credits === 'number') c.turns.push([j.time / 1000, j.data.credits]); }
        kiroCache.set(p, c); }
      for (const t of c.turns) if (t[0] >= from) out.push(t);
      for (const t of c.starts) if (t >= from) out.starts.push(t); }
    return out;
  }
  // ---- Kiro credits: Kiro Crew's own usage ledger, one row per model turn of every session on this PC (chats, workers, subagents,
  // background jobs): ~/.kiro/crew/usage/tokens/<day>.jsonl. Read only the bytes added since the last read.
  const ledCache = new Map();
  function kiroLedger(d) {
    const p = path.join(os.homedir(), '.kiro', 'crew', 'usage', 'tokens', d + '.jsonl'); let s; try { s = fs.statSync(p); } catch { return null; }
    let c = ledCache.get(p); if (!c || s.size < c.size) c = { size: 0, rows: [] };
    if (s.size > c.size) { const fd = fs.openSync(p, 'r'), buf = Buffer.alloc(s.size - c.size); fs.readSync(fd, buf, 0, buf.length, c.size); fs.closeSync(fd);
      const txt = buf.toString('utf8'), cut = txt.lastIndexOf('\n') + 1; c.size += Buffer.byteLength(txt.slice(0, cut));
      for (const l of txt.slice(0, cut).split('\n')) { if (!l.trim()) continue; let j; try { j = JSON.parse(l); } catch { continue; } if (typeof j.credits !== 'number') continue;
        const slot = String(j.slot || ''), part = j.surface === 'subagent' ? 'subagents' : /^bg:/.test(j.surface || '') ? 'background' : /^chat-/.test(slot) ? 'workers' : 'chats';
        c.rows.push([Date.parse(j.ts) / 1000, j.credits, part, j.agent || null, j.duration_ms ? Math.round(j.duration_ms / 100) / 10 : null, slot]); } }
    ledCache.set(p, c); return c.rows;
  }
  // ---- prices: data/prices.json, editable. Seeded once from the official pages; a model with no row has no cost (null).
  const PRICES_FILE = path.join(DATA, 'prices.json');
  const PRICES_SEED = { note: 'USD. Token prices per million tokens. Edit freely; each row says where its numbers came from and when.',
    models: { 'claude-opus-5-5': { in: 4, cache_write_5m: 5, cache_write_1h: 8, cache_read: 0.20, out: 20, billing: 'subscription (flat)', source: 'https://platform.claude.com/docs/en/about-claude/pricing', as_of: '2026-12-08' } },
    credits: { kiro: { per_credit: 0.02, billing: 'subscription (flat)', source: 'https://kiro.dev/pricing/ (every paid plan: $20 for 1,000 included credits; add-on credits are $0.04)', as_of: '2026-12-08' } } };
  function prices() { try { return JSON.parse(fs.readFileSync(PRICES_FILE, 'utf8')); } catch { try { fs.writeFileSync(PRICES_FILE, JSON.stringify(PRICES_SEED, null, 1)); } catch {} return PRICES_SEED; } }
  function claudeCost(rows) {   // rows from claudeRows; per model, at that model's row in prices.json
    const P = prices().models || {}, by = {}; let usd = 0, unpriced = [];
    for (const r of rows) { const p = P[r[5]]; if (!p) { if (!unpriced.includes(r[5])) unpriced.push(r[5]); continue; }
      const w1h = r[7] || 0, w5m = r[8] || Math.max(0, (r[3] || 0) - w1h);
      const c = (r[1] * p.in + r[2] * (p.cache_read ?? p.in) + w5m * (p.cache_write_5m ?? p.in) + w1h * (p.cache_write_1h ?? p.cache_write_5m ?? p.in) + r[4] * p.out) / 1e6;
      by[r[5]] = (by[r[5]] || 0) + c; usd += c; }
    return { usd: rows.length && !Object.keys(by).length ? null : usd, by_model: by, unpriced };
  }
  function kiroCost(credits) { const k = (prices().credits || {}).kiro; return k && credits != null ? credits * k.per_credit : null; }
  const priceInfo = () => { const p = prices(); return { models: Object.fromEntries(Object.entries(p.models || {}).map(([k, v]) => [k, { billing: v.billing, source: v.source, as_of: v.as_of }])),
    credits: Object.fromEntries(Object.entries(p.credits || {}).map(([k, v]) => [k, { per_credit: v.per_credit, billing: v.billing, source: v.source, as_of: v.as_of }])), file: PRICES_FILE }; };
  const costBlock = (claude, kiro) => ({ claude_usd: claude ? claude.usd ?? null : null, kiro_usd: kiro ? kiro.usd ?? null : null,
    frontier_usd: (claude && claude.usd || 0) + (kiro && kiro.usd || 0), left_out: [...(claude && claude.unpriced || []).map((m) => m + ': no rate set')], prices: priceInfo() });
  const parts = (rows) => { const o = { chats: 0, workers: 0, subagents: 0, background: 0 }; for (const r of rows) o[r[2]] += r[1]; for (const k in o) o[k] = Math.round(o[k] * 100) / 100; return o; };
  const liveHist = [];   // [t, home written tok/s, frontier tok/s], one per second, last 180 s
  function liveTick() {
    const now = Date.now() / 1000; if (liveHist.length && now - liveHist[liveHist.length - 1][0] < 0.95) return;
    let fr = 0; try { for (const r of claudeRows(now - 60, now)) fr += r[1] + r[2] + r[3] + r[4]; } catch {}
    liveHist.push([Math.round(now), st.src.habanero && st.src.habanero.ok ? Math.round(st.tps * 10) / 10 : null, Math.round(fr / 60 * 10) / 10]);
    if (liveHist.length > 180) liveHist.shift();
  }
  async function live(url) {
    const now = Date.now() / 1000, mid = dayRange(today())[0], since = Number(url.searchParams.get('since')) || now - 10, srcs = {};
    for (const r of st.recent) if (!(r.caller && r.how === 'matched') && Date.now() - Date.parse(r.end) < 90000) attribute(r);
    // home: one day total (counters), split by app from the recorder's records; what no record covers is 'unattributed'
    const dt = await habDayTotal(); let recs = [];
    try { const v0 = await loadDay(today()); recs = v0.requests; srcs.history = { ok: true, stale: v0.stale }; } catch (e) { srcs.history = { ok: false, error: String(e.message || e) }; }
    const apps = { factory: { tokens_in: 0, tokens_out: 0, requests: 0, r30: 0 }, studio: { tokens_in: 0, tokens_out: 0, requests: 0, r30: 0 }, hermes: { tokens_in: 0, tokens_out: 0, requests: 0, r30: 0 } };
    for (const r of recs) { const a = HOME_APP[r.caller]; if (!a) continue; const x = apps[a]; x.tokens_in += r.prompt; x.tokens_out += r.gen; x.requests++; if (r.t1 >= now - 30) x.r30 += r.gen; }
    // the recorder writes a record only after the meter match (up to 25 s); Studio's own poll sees a request end at once
    for (const r of st.recent) { const a = HOME_APP[r.caller], t1 = Date.parse(r.end) / 1000; if (a && t1 >= now - 30 && !recs.some((x) => x.task === r.task && x.slot === r.slot)) apps[a].r30 += r.gen; }
    const pipe = st.pipeline || {}, busyRun = activeRuns ? activeRuns() : 0;
    const fromRecs = !(dt && dt.tokens != null) && recs.length > 0, homeTok = dt && dt.tokens != null ? dt.tokens : fromRecs ? recs.reduce((a, r) => a + r.prompt + r.gen, 0) : null, attributed = apps.factory.tokens_in + apps.factory.tokens_out + apps.studio.tokens_in + apps.studio.tokens_out + apps.hermes.tokens_in + apps.hermes.tokens_out;
    const slots = [...st.slots.values()].sort((a, b) => a.id - b.id).map((s) => ({ slot: s.id, phase: !s.busy ? 'idle' : s.decoded > 0 ? 'writing' : 'reading', tok_s: s.busy ? Math.round((s.tps || 0) * 10) / 10 : 0,
      fill: s.busy ? Math.round((s.prompt + s.decoded) / (s.ctx || 65536) * 1000) / 1000 : 0 }));
    srcs.habanero = st.src.habanero || { ok: false, error: 'not polled yet' };
    const home = { tokens: homeTok, tokens_reason: homeTok == null ? dt && dt.reason : fromRecs ? 'summed from the recorded requests (' + (dt && dt.reason || 'the server counter is not usable today') + ')' : null, requests: recs.length, tok_s: srcs.habanero.ok ? Math.round(st.tps * 10) / 10 : null,
      slots, slots_busy: slots.filter((s) => s.phase !== 'idle').length, queue: { length: (st.counters && st.counters['llamacpp:requests_deferred'] || 0) + (pipe.pending || 0), at_model: st.counters ? st.counters['llamacpp:requests_deferred'] ?? null : null, factory_pending: pipe.pending ?? null },
      by_app: { factory: apps.factory.tokens_in + apps.factory.tokens_out, studio: apps.studio.tokens_in + apps.studio.tokens_out, hermes: apps.hermes.tokens_in + apps.hermes.tokens_out, unattributed: homeTok == null ? null : homeTok - attributed },
      unattributed_reason: 'sent straight to 8080, or before the recorder started at 20:09 and not in the meter or Factory logs' };
    // frontier
    let cl = null; try { cl = claudeRows(mid, now + 1); srcs.claude = { ok: true }; } catch (e) { srcs.claude = { ok: false, error: String(e.message || e) }; }
    const sum = (rows, f) => rows.reduce((a, r) => a + f(r), 0);
    const claude = cl && { tokens: sum(cl, (r) => r[1] + r[2] + r[3] + r[4]), tokens_in: sum(cl, (r) => r[1] + r[2] + r[3]), tokens_out: sum(cl, (r) => r[4]), requests: cl.length,
      tok_s: Math.round(sum(cl.filter((r) => r[0] >= now - 60), (r) => r[1] + r[2] + r[3] + r[4]) / 60 * 10) / 10, models: [...new Set(cl.map((r) => r[5]))], turns: cl.turns.length,
      source: '~/.claude/projects/**/*.jsonl on ' + THIS_DEVICE + ' (usage per message)' };
    // Kiro: credits from Kiro Crew's usage ledger (every session, worker, subagent and background job on this PC); activity also
    // from the session logs' step events, because one turn can run for many minutes. No tokens exist in either.
    const kact = kiroTurns(mid), led = kiroLedger(today()), kt = led ? led.filter((r) => r[0] >= mid && r[0] <= now + 1) : null;
    if (kt) kt.starts = kact ? kact.starts : [];
    srcs.kiro = kt ? { ok: true } : { ok: false, error: 'no Kiro Crew usage ledger for today (~/.kiro/crew/usage/tokens/' + today() + '.jsonl)' };
    const k60 = kt ? kt.filter((t) => t[0] >= now - 60) : [], kcred = kt ? Math.round(sum(kt, (t) => t[1]) * 100) / 100 : null;
    const frontier = { claude, cursor: null, openai: null, kiro: { tokens: null, requests: kt ? kt.length : null, credits: kcred, credits_parts: kt ? parts(kt) : null, tok_s: null,
      turns_per_min: kt ? k60.length : null, credits_per_min: kt ? Math.round(sum(k60, (t) => t[1]) * 100) / 100 : null, last_turn_t: kt && kt.length ? Math.max(...kt.map((t) => t[0])) : null,
      usd: kiroCost(kcred), reason: 'Kiro Crew records credits per model turn, not tokens', source: '~/.kiro/crew/usage/tokens/' + today() + '.jsonl (credits); crew-log/sessions/*/log.jsonl (activity)' } };
    if (claude) { const cc = claudeCost(cl); claude.usd = cc.usd; claude.unpriced = cc.unpriced; }
    const reasons = { cursor: 'no token counts in Cursor\'s local files on ' + THIS_DEVICE + ' (globalStorage, ~/.cursor); its usage stays on Cursor\'s servers',
      openai: 'no OpenAI client logs (no ~/.codex sessions) and no OPENAI_API_KEY on ' + THIS_DEVICE };
    // devices x apps
    const ts = tailscale(); srcs.tailscale = ts.err ? { ok: false, error: ts.err } : { ok: true };
    const appLive = (a) => a === 'factory' ? { tokens_in: apps.factory.tokens_in, tokens_out: apps.factory.tokens_out, tok_s: Math.round(apps.factory.r30 / 30 * 10) / 10, active: apps.factory.r30 > 0 || (pipe.running || 0) > 0 }
      : a === 'studio' ? { tokens_in: apps.studio.tokens_in, tokens_out: apps.studio.tokens_out, tok_s: Math.round(apps.studio.r30 / 30 * 10) / 10, active: apps.studio.r30 > 0 || busyRun > 0 }
      : a === 'hermes' ? { tokens_in: apps.hermes.tokens_in, tokens_out: apps.hermes.tokens_out, tok_s: Math.round(apps.hermes.r30 / 30 * 10) / 10, active: apps.hermes.r30 > 0 }
      : a === 'claude' && claude ? { tokens_in: claude.tokens_in, tokens_out: claude.tokens_out, tok_s: claude.tok_s, active: claude.tok_s > 0 }
      : a === 'kiro' && kt ? { tokens_in: null, tokens_out: null, tok_s: null, credits: frontier.kiro.credits, turns_per_min: frontier.kiro.turns_per_min, credits_per_min: frontier.kiro.credits_per_min,
        active: kt.some((t) => t[0] >= now - 30) || kt.starts.some((t) => t >= now - 30), reason: frontier.kiro.reason }
      : { tokens_in: null, tokens_out: null, tok_s: null, active: false, reason: reasons[a] || 'no data yet' };
    const devices = LIVE_DEVICES.map((d) => { const p = ts.peers && ts.peers[d.id];
      const here = d.id === THIS_DEVICE;
      return { id: d.id, kind: d.kind, online: p ? p.online : null, last_seen: p ? p.lastSeen : null, in_tailnet: ts.peers ? !!p : null,
        apps: here ? Object.fromEntries(['claude', 'cursor', 'openai', 'kiro', 'factory', 'studio', 'hermes'].map((a) => [a, appLive(a)]))
          : null, reason: here ? null : !ts.peers ? 'tailscale status not read' : !p ? 'not in the tailnet yet' : 'no usage records from this device reach ' + THIS_DEVICE + ' yet' }; });
    // results
    const fac = jl(path.join(PIPE, 'runs', 'usage.jsonl')).filter((u) => u.t1 >= mid && u.check === true), kinds = {};
    for (const u of fac) kinds[u.kind] = (kinds[u.kind] || 0) + 1;
    const runs = jl(path.join(DATA, 'runs.jsonl')), sruns = runs.filter((r) => r.state === 'finished' && Date.parse(r.ts) / 1000 >= mid).length;
    const front = claude ? claude.tokens : 0;
    const results = { total: homeTok == null ? null : homeTok + front, home: homeTok, frontier: claude ? front : null, frontier_known: claude ? ['claude'] : [],
      by_app: home.by_app, by_provider: { claude: claude ? claude.tokens : null, cursor: null, openai: null, kiro: null },
      items: { total: fac.length, by_kind: kinds, source: 'Factory jobs whose check passed today' },
      chats: { total: sruns + (claude ? claude.turns : 0), studio_runs: sruns, claude_code_turns: claude ? claude.turns : null,
        note: runs.length ? 'Studio runs are logged since ' + runs[0].ts : 'no Studio run has finished since the run log began' },
      items_per_million_home: homeTok ? Math.round(fac.length / (homeTok / 1e6) * 10) / 10 : null,
      cost: costBlock(claude, frontier.kiro) };
    // completions since the last poll, for the request orbs
    const events = [];
    // the caller is known exactly once the meter row matches (seconds later); until then the one program with fresh activity in
    // its own records at the moment the request ended (r.likely), marked likely:true
    for (const r of st.recent) { const t1 = Date.parse(r.end) / 1000; if (t1 <= since) continue; const a = HOME_APP[r.caller] || HOME_APP[r.likely] || null;
      events.push({ t: t1, device: a ? THIS_DEVICE : null, app: a, likely: !HOME_APP[r.caller] && !!a, route: 'home', tokens: r.prompt + r.gen }); }
    if (cl) for (const r of cl) if (r[0] > since) events.push({ t: r[0], device: THIS_DEVICE, app: 'claude', route: 'claude', tokens: r[1] + r[2] + r[3] + r[4] });
    if (kt) for (const t of kt) if (t[0] > since) events.push({ t: t[0], device: THIS_DEVICE, app: 'kiro', route: 'kiro', tokens: null, credits: Math.round(t[1] * 100) / 100 });   // this gateway runs on lemonpepper
    events.sort((a, b) => a.t - b.t);
    liveTick();
    return { api: API, build: BUILD, t: now, day: today(), devices, frontier, frontier_reasons: reasons, home, results, history: liveHist.slice(-120), events, sources: srcs, day_total: dt };
  }

  // ---- the same view at a past moment, from history only (GET /api/viewport/live?at=<epoch s>[&since=<epoch s>]) ----
  // Totals are the recorded requests summed from midnight to the cursor, so they equal the records exactly. Rates at the cursor:
  // home = each running request's written tokens over its writing time; an app = its requests that ended in the 30 s before; a slot
  // is busy when a request with that slot (or, for log rows without a slot, any free lane) was running. Device online state and
  // the Factory queue are not kept in history, so they are null.
  async function liveAt(T, since) {
    const d = day(new Date(T * 1000)), [mid] = dayRange(d), srcs = {};
    let v = null; try { v = await loadDay(d); srcs.history = { ok: true, stale: v.stale }; } catch (e) { srcs.history = { ok: false, error: String(e.message || e) }; }
    const recs = v ? v.requests.filter((r) => r.t1 <= T) : [], running = v ? v.requests.filter((r) => r.t0 <= T && r.t1 > T) : [];
    const apps = { factory: { tokens_in: 0, tokens_out: 0, requests: 0, r30: 0 }, studio: { tokens_in: 0, tokens_out: 0, requests: 0, r30: 0 }, hermes: { tokens_in: 0, tokens_out: 0, requests: 0, r30: 0 } };
    let hin = 0, hout = 0, other = 0;
    for (const r of recs) { hin += r.prompt; hout += r.gen; const a = HOME_APP[r.caller]; if (!a) { other += r.prompt + r.gen; continue; } const x = apps[a]; x.tokens_in += r.prompt; x.tokens_out += r.gen; x.requests++; if (r.t1 > T - 30) x.r30 += r.gen; }
    const rate = (r) => { const s = r.tf && r.tf < r.t1 ? r.tf : r.t0; return T >= s && r.t1 > s ? r.gen / (r.t1 - s) : 0; };
    const lanes = [0, 1, 2, 3].map((i) => running.find((r) => r.slot === i) || null); for (const r of running) if (r.slot == null) { const k = lanes.indexOf(null); if (k >= 0) lanes[k] = r; }
    const slots = lanes.map((r, i) => ({ slot: i, phase: !r ? 'idle' : r.tf && T < r.tf ? 'reading' : 'writing', tok_s: r ? Math.round(rate(r) * 10) / 10 : 0, fill: null, recorded_slot: r ? r.slot != null : null }));
    const S0 = v ? v.samples.filter((s) => Math.abs(s[0] - T) <= 15).pop() : null;
    let cl = null; try { cl = claudeRows(mid, T + 0.001); srcs.claude = { ok: true }; } catch (e) { srcs.claude = { ok: false, error: String(e.message || e) }; }
    const sum = (rows, f) => rows.reduce((a, r) => a + f(r), 0), hTok = hin + hout;
    const claude = cl && { tokens: sum(cl, (r) => r[1] + r[2] + r[3] + r[4]), tokens_in: sum(cl, (r) => r[1] + r[2] + r[3]), tokens_out: sum(cl, (r) => r[4]), requests: cl.length,
      tok_s: Math.round(sum(cl.filter((r) => r[0] > T - 60), (r) => r[1] + r[2] + r[3] + r[4]) / 60 * 10) / 10, turns: cl.turns.length };
    const ktT = (kiroLedger(d) || []).filter((t) => t[0] <= T);
    if (claude) { const cc = claudeCost(cl); claude.usd = cc.usd; claude.unpriced = cc.unpriced; }
    const home = { tokens: hTok, tokens_reason: 'recorded requests from midnight to the cursor', requests: recs.length, tok_s: Math.round(sum(running, rate) * 10) / 10, slots,
      slots_busy: slots.filter((s) => s.phase !== 'idle').length, queue: { length: S0 && S0[4] != null ? S0[4] : 0, at_model: S0 ? S0[4] : null, factory_pending: null },
      by_app: { factory: apps.factory.tokens_in + apps.factory.tokens_out, studio: apps.studio.tokens_in + apps.studio.tokens_out, hermes: apps.hermes.tokens_in + apps.hermes.tokens_out, unattributed: other }, unattributed_reason: 'recorded requests with no named caller (sent straight to 8080)' };
    const app = (a) => a === 'factory' || a === 'studio' || a === 'hermes' ? { tokens_in: apps[a].tokens_in, tokens_out: apps[a].tokens_out, tok_s: Math.round(apps[a].r30 / 30 * 10) / 10, active: apps[a].r30 > 0 || running.some((r) => HOME_APP[r.caller] === a) }
      : a === 'claude' && claude ? { tokens_in: claude.tokens_in, tokens_out: claude.tokens_out, tok_s: claude.tok_s, active: claude.tok_s > 0 }
      : a === 'kiro' ? { tokens_in: null, tokens_out: null, tok_s: null, credits: Math.round(sum(ktT, (t) => t[1]) * 100) / 100, turns_per_min: ktT.filter((t) => t[0] > T - 60).length, credits_per_min: Math.round(sum(ktT.filter((t) => t[0] > T - 60), (t) => t[1]) * 100) / 100, active: ktT.some((t) => t[0] > T - 60), reason: 'Kiro Crew logs credits per turn, not tokens' }
      : { tokens_in: null, tokens_out: null, tok_s: null, active: false, reason: 'no data yet' };
    const devices = LIVE_DEVICES.map((x) => ({ id: x.id, kind: x.kind, online: null, in_tailnet: null, apps: x.id === THIS_DEVICE ? Object.fromEntries(['claude', 'cursor', 'openai', 'kiro', 'factory', 'studio', 'hermes'].map((a) => [a, app(a)])) : null,
      reason: x.id === THIS_DEVICE ? null : 'no usage records from this device' }));
    const fac = jl(path.join(PIPE, 'runs', 'usage.jsonl')).filter((u) => u.t1 >= mid && u.t1 <= T && u.check === true), kinds = {}; for (const u of fac) kinds[u.kind] = (kinds[u.kind] || 0) + 1;
    const sruns = jl(path.join(DATA, 'runs.jsonl')).filter((r) => r.state === 'finished' && Date.parse(r.ts) / 1000 >= mid && Date.parse(r.ts) / 1000 <= T).length;
    const results = { total: hTok + (claude ? claude.tokens : 0), home: hTok, frontier: claude ? claude.tokens : null, by_app: home.by_app, by_provider: { claude: claude ? claude.tokens : null, cursor: null, openai: null, kiro: null },
      items: { total: fac.length, by_kind: kinds }, chats: { total: sruns + (claude ? claude.turns : 0), studio_runs: sruns, claude_code_turns: claude ? claude.turns : null },
      items_per_million_home: hTok ? Math.round(fac.length / (hTok / 1e6) * 10) / 10 : null };
    const kcr = Math.round(sum(ktT, (t) => t[1]) * 100) / 100, kiroAt = { tokens: null, requests: ktT.length, credits: kcr, turns_per_min: ktT.filter((t) => t[0] > T - 60).length, credits_per_min: Math.round(sum(ktT.filter((t) => t[0] > T - 60), (t) => t[1]) * 100) / 100, credits_parts: parts(ktT), usd: kiroCost(kcr), tok_s: null, reason: 'Kiro Crew records credits per model turn, not tokens' };
    results.cost = costBlock(claude, kiroAt);
    // 120 s before the cursor, one point a second, for the sparkline and trends
    const hist = []; for (let t = Math.floor(T) - 119; t <= T; t++) { let h = 0; for (const r of v ? v.requests : []) if (r.t0 <= t && r.t1 > t) { const s = r.tf && r.tf < r.t1 ? r.tf : r.t0; if (t >= s) h += r.gen / (r.t1 - s); }
      hist.push([t, Math.round(h * 10) / 10, cl ? Math.round(sum(cl.filter((r) => r[0] > t - 60 && r[0] <= t), (r) => r[1] + r[2] + r[3] + r[4]) / 60 * 10) / 10 : 0]); }
    const events = []; if (since != null && since < T) { for (const r of v ? v.requests : []) if (r.t1 > since && r.t1 <= T) { const a = HOME_APP[r.caller] || null; events.push({ t: r.t1, device: a ? THIS_DEVICE : null, app: a, route: 'home', tokens: r.prompt + r.gen }); }
      if (cl) for (const r of cl) if (r[0] > since) events.push({ t: r[0], device: THIS_DEVICE, app: 'claude', route: 'claude', tokens: r[1] + r[2] + r[3] + r[4] }); events.sort((a, b) => a.t - b.t); }
    return { api: API, build: BUILD, at: T, t: T, day: d, replay: true, devices, frontier: { claude, cursor: null, openai: null, kiro: kiroAt },
      frontier_reasons: {}, home, results, history: hist, events: events.slice(-60), sources: srcs, coverage_at: coverageKind(v, T) };
  }
  // what history holds for a moment: 'recorded' (the recorder was watching every request), 'partial' (only the meter's own log:
  // named callers through 8081), 'not recorded' (nothing watched; only a few rows from the Studio and Factory logs may exist)
  function coverageKind(v, T) {
    if (!v) return 'not recorded'; const c = v.coverage;
    if (c.from != null && T >= c.from - 5 && T <= c.to + 5 && !c.gaps.some((g) => T > g[0] && T < g[1])) return 'recorded';
    if (v._mlStart === undefined) v._mlStart = v.requests.reduce((m, r) => r.how === 'meter-log' && (m == null || r.t0 < m) ? r.t0 : m, null);
    if (v._mlStart != null && T >= v._mlStart && (c.from == null || T < c.from)) return 'partial';
    return 'not recorded';
  }
  // the strip: per minute of a day, home and frontier tokens (by end time), items done, and what was recorded
  async function liveDay(d) {
    const [mid, end] = dayRange(d); let v = null, err = null; try { v = await loadDay(d); } catch (e) { err = String(e.message || e); }
    const N = Math.round((end - mid) / 60), home = new Array(N).fill(0), front = new Array(N).fill(0), items = new Array(N).fill(0), bin = (t) => Math.floor((t - mid) / 60);
    for (const r of v ? v.requests : []) { const i = bin(r.t1); if (i >= 0 && i < N) home[i] += r.prompt + r.gen; }
    try { for (const r of claudeRows(mid, end)) { const i = bin(r[0]); if (i >= 0 && i < N) front[i] += r[1] + r[2] + r[3] + r[4]; } } catch {}
    for (const u of jl(path.join(PIPE, 'runs', 'usage.jsonl'))) if (u.check === true && u.t1 >= mid && u.t1 < end) items[bin(u.t1)]++;
    const kiro = new Array(N).fill(0); try { for (const r of kiroLedger(d) || []) { const i = bin(r[0]); if (i >= 0 && i < N) kiro[i] += r[1]; } } catch {}
    // coverage as runs of minutes
    const cov = []; const nowM = Math.min(N, Math.ceil((Date.now() / 1000 - mid) / 60));
    for (let i = 0; i < nowM; i++) { const k = coverageKind(v, mid + i * 60 + 30); const last = cov[cov.length - 1]; if (last && last.kind === k) last.to = mid + (i + 1) * 60; else cov.push({ from: mid + i * 60, to: mid + (i + 1) * 60, kind: k }); }
    return { api: API, day: d, from: mid, minutes: N, home, frontier: front, items, kiro: kiro.map((x) => Math.round(x * 100) / 100), coverage: cov, error: err, stale: v ? v.stale : null };
  }

  // ---- Factory: status, jobs and their outputs, read-only (GET /api/viewport/factory/{status,jobs,output}) ----
  // Only Factory/pipelines/{queue,runs,out} are read. An output is named by kind (one of KINDS) and job id (letters, digits, '-'),
  // and the resolved file must sit inside out\<kind>\, so no other path can be reached. Nothing here starts or stops Factory.
  const F_KINDS = ['review', 'docs', 'testgen', 'lintfix', 'summarize'], F_OUT = path.join(PIPE, 'out');
  const F_START = 'powershell -NoProfile -File F:\\Programming\\williams-home-library\\Factory\\pipelines\\start.ps1';
  const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
  function factoryStatus() {
    const q = path.join(PIPE, 'queue'), n = (d) => { try { return fs.readdirSync(path.join(q, d)).filter((f) => f.endsWith('.json')).length; } catch { return null; } };
    let pid = null; try { pid = Number(fs.readFileSync(path.join(PIPE, 'runs', 'pid'), 'utf8').trim()) || null; } catch {}
    const rows = jl(path.join(PIPE, 'runs', 'usage.jsonl')), last = rows.length ? rows[rows.length - 1] : null, run = !!(pid && alive(pid));
    return { running: run, state: run ? 'running' : 'stopped', runner_pid: pid, stop_file: fs.existsSync(path.join(PIPE, 'STOP')), last_job_t: last ? last.t1 : null, last_job: last ? { id: last.id, kind: last.kind } : null,
      queue: { pending: n('pending'), running: n('running'), done: n('done'), failed: n('failed') }, start_command: F_START, note: 'shown, not run: Studio never starts Factory' };
  }
  function factoryJobs(url) {
    const kind = url.searchParams.get('kind'), lim = Math.min(500, Math.max(1, Number(url.searchParams.get('limit')) || 200));
    if (kind && !F_KINDS.includes(kind)) return { error: 'kind must be one of ' + F_KINDS.join(', '), jobs: [] };
    const rows = jl(path.join(PIPE, 'runs', 'usage.jsonl')).filter((u) => !kind || u.kind === kind).slice(-lim).reverse(), q = path.join(PIPE, 'queue');
    const spec = (id) => { for (const d of ['done', 'failed', 'running', 'pending']) { try { return { ...JSON.parse(fs.readFileSync(path.join(q, d, id + '.json'), 'utf8')), _in: d }; } catch {} } return null; };
    const counts = {}; for (const u of jl(path.join(PIPE, 'runs', 'usage.jsonl'))) counts[u.kind] = (counts[u.kind] || 0) + 1;
    return { kinds: F_KINDS, counts, jobs: rows.map((u) => { const j = spec(u.id) || {}; return { id: u.id, kind: u.kind, repo: j.repo ? path.basename(j.repo) : null, file: j.path || null, ref: j.ref || null,
      t0: u.t0, t1: u.t1, tokens_in: u.prompt, tokens_out: u.completion, finish: u.finish, check: u.check === true, why: u.why || null, queue: j._in || null,
      has_output: /^[A-Za-z0-9-]+$/.test(u.id) && fs.existsSync(path.join(F_OUT, u.kind, u.id + '.md')) }; }) };
  }
  function factoryOutput(url) {
    const kind = url.searchParams.get('kind'), id = url.searchParams.get('id') || '';
    if (!F_KINDS.includes(kind) || !/^[A-Za-z0-9-]{1,200}$/.test(id)) return { code: 400, error: 'kind must be one of ' + F_KINDS.join(', ') + ' and id letters, digits and - only' };
    const base = path.join(F_OUT, kind), f = path.resolve(base, id + '.md');
    if (path.dirname(f) !== base) return { code: 400, error: 'outside the Factory output folder' };
    let st0; try { st0 = fs.statSync(f); } catch { return { code: 404, error: 'no output for this job' }; }
    if (!st0.isFile() || st0.size > 2e6) return { code: 400, error: 'not a readable output file' };
    return { kind, id, bytes: st0.size, modified: st0.mtimeMs / 1000, text: fs.readFileSync(f, 'utf8') };
  }

  // ---- Factory tab: state from live checks, each with its evidence (GET /api/factory/status, POST /api/factory/{start,stop}) ----
  // running = a pipeline.py runner process exists right now (process list). Nothing else can make the page say running.
  // error = the supervisor is up without a runner for over a minute (it restarts a crashed runner after 20 s), or a runner is up
  // while the relay it needs does not answer. stopped = no supervisor and no runner.
  const procCache = { at: 0, v: null, err: null };
  function procs() {
    return new Promise((resolve) => {
      if (Date.now() - procCache.at < 4000 && procCache.v) return resolve(procCache);
      const cmd = "Get-CimInstance Win32_Process -Filter \"Name='powershell.exe' or Name='python.exe' or Name='py.exe' or Name='pythonw.exe'\" | Where-Object { $_.CommandLine -match 'supervisor\\.ps1|pipeline\\.py' } | ForEach-Object { [pscustomobject]@{ pid=$_.ProcessId; started=$_.CreationDate.ToString('o'); cmd=$_.CommandLine } } | ConvertTo-Json -Compress";
      require('child_process').execFile('powershell', ['-NoProfile', '-NonInteractive', '-Command', cmd], { timeout: 8000, windowsHide: true }, (e, out) => {
        procCache.at = Date.now();
        if (e) { procCache.err = 'process list: ' + String(e.message).slice(0, 120); procCache.v = null; return resolve(procCache); }
        try { const j = out.trim() ? JSON.parse(out) : []; procCache.v = [].concat(j).map((p) => ({ pid: p.pid, started: p.started, cmd: String(p.cmd).replace(/\s+/g, ' ').slice(0, 160) })); procCache.err = null; }
        catch (x) { procCache.err = 'process list: ' + x.message; procCache.v = null; }
        resolve(procCache); }); });
  }
  const lineCount = (f) => { try { const b = fs.readFileSync(f); let n = 0; for (const c of b) if (c === 10) n++; return n; } catch { return null; } };
  async function factoryTab() {
    const now = Date.now() / 1000, checks = [], P = path.join(PIPE), at = () => new Date().toISOString();
    // 1. processes
    const pr = await procs(), list = pr.v || [];
    // only processes that RUN the scripts count: a shell that merely searches for "supervisor.ps1" (a check, a grep) must not read as STARTING
    const probe = (c) => /Get-CimInstance|Get-Process|Select-String|Where-Object|findstr|-match\b/i.test(c);
    // and only Factory's own scripts, by their exact path
    const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), SUP = new RegExp('-File\\s+"?' + esc(path.join(PIPE, 'supervisor.ps1')) + '"?(\\s|$)', 'i'), RUN = new RegExp('"?' + esc(path.join(PIPE, 'pipeline.py')) + '"?\\s+run\\b', 'i');
    const sup = list.filter((p) => !probe(p.cmd) && SUP.test(p.cmd)), run = list.filter((p) => !probe(p.cmd) && RUN.test(p.cmd));
    checks.push({ id: 'processes', what: 'Is a supervisor or runner process present?', ok: !pr.err, at: new Date(pr.at).toISOString(),
      result: pr.err ? pr.err : `${sup.length} supervisor, ${run.length} runner`, evidence: pr.err ? null : { query: "Get-CimInstance Win32_Process (powershell/python whose command line names supervisor.ps1 or pipeline.py)", supervisor: sup, runner: run } });
    let pid = null; try { pid = Number(fs.readFileSync(path.join(P, 'runs', 'pid'), 'utf8').trim()) || null; } catch {}
    checks.push({ id: 'pidfile', what: 'Is the PID in runs\\pid alive?', ok: true, at: at(), result: pid ? (alive(pid) ? `PID ${pid} is alive` : `PID ${pid} is not running`) : 'no pid file', evidence: { path: path.join(P, 'runs', 'pid'), pid } });
    // 2. relay
    let relay; const t0 = Date.now();
    try { const r = await fetch('http://127.0.0.1:4000/health/liveliness', { signal: AbortSignal.timeout(3000) }); relay = { up: r.ok, result: `HTTP ${r.status} in ${Date.now() - t0} ms` }; }
    catch (e) { relay = { up: false, result: 'no answer: ' + String(e.cause && e.cause.code || e.message) }; }
    checks.push({ id: 'relay', what: 'Does the relay answer /health/liveliness?', ok: relay.up, at: at(), result: relay.result, evidence: { url: 'http://127.0.0.1:4000/health/liveliness' } });
    // 3. usage log
    const U = path.join(P, 'runs', 'usage.jsonl'); let us = null; try { us = fs.statSync(U); } catch {}
    const rows = jl(U), last = rows[rows.length - 1];
    checks.push({ id: 'usage', what: 'When was usage.jsonl last written?', ok: !!us, at: at(), result: us ? `${new Date(us.mtimeMs).toISOString()} (${Math.round(now - us.mtimeMs / 1000)} s ago)` : 'missing',
      evidence: { path: U, lines: lineCount(U), bytes: us ? us.size : null, last_job: last ? { id: last.id, t1: last.t1 } : null } });
    const stopF = path.join(P, 'STOP'); let stopAt = null; try { stopAt = fs.statSync(stopF).mtimeMs / 1000; } catch {}
    checks.push({ id: 'stopfile', what: 'Is a STOP file present?', ok: true, at: at(), result: stopAt ? 'yes, since ' + new Date(stopAt * 1000).toISOString() : 'no', evidence: { path: stopF } });
    const startup = path.join(os.homedir(), 'AppData', 'Roaming', 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Startup'); let auto = null;
    try { const fsx = fs.readdirSync(startup).filter((f) => /factory/i.test(f)); auto = { files: fsx, enabled: fsx.some((f) => !/\.disabled$/i.test(f)) }; } catch {}
    // the last Start or Stop press from Studio (server.js logs every press, refused ones too)
    { const cf = path.join(DATA, 'factory-control.jsonl'), cl = jl(cf), lc = cl[cl.length - 1];
      checks.push({ id: 'control', what: 'Last Start or Stop press from Studio', ok: true, at: at(), result: lc ? `${lc.which} at ${lc.at}: ${lc.result}${lc.why ? ' (' + lc.why + ')' : ''}` : 'none recorded', evidence: { path: cf, presses: cl.length } }); }
    checks.push({ id: 'autostart', what: 'Does Factory start at logon?', ok: true, at: at(), result: auto ? (auto.enabled ? 'yes' : 'no (disabled)') : 'unknown', evidence: { folder: startup, files: auto && auto.files } });
    const supAge = sup.length ? Math.min(...sup.map((p) => now - Date.parse(p.started) / 1000)) : 0;
    // running needs all three: a runner process of pipeline.py, the PID in runs\pid alive and among those runners (py.exe may wrap python.exe, so a
    // runner's parent-or-self match is accepted through the pid file being alive), and the relay answering. Anything less is 'error' with the reason.
    const pidOk = !!(pid && alive(pid)), pidIsRunner = pidOk && run.some((p) => p.pid === pid);   /* pipeline.py writes os.getpid(): the python.exe runner itself */
    const runOk = run.length && pidIsRunner && relay.up;
    const state = pr.err ? 'error' : runOk ? 'running' : run.length ? 'error' : sup.length ? (supAge > 60 ? 'error' : 'starting') : 'stopped';
    const why = pr.err ? 'the process list could not be read, so Studio cannot tell' : run.length ? (runOk ? `runner PID ${pid} (runs\\pid) is alive and running pipeline.py, and the relay answers`
      : !pidIsRunner ? `a pipeline.py runner is present but runs\\pid ${pid || '(none)'} is not that runner or not alive` : `runner PID ${pid} is present but the relay does not answer`)
      : sup.length ? `supervisor PID ${sup[0].pid} is present without a runner (${Math.round(supAge)} s)` : 'no supervisor and no runner process';
    // now
    const q = path.join(P, 'queue'), dirN = (d) => { try { return fs.readdirSync(path.join(q, d)).filter((f) => f.endsWith('.json')); } catch { return null; } };
    const inflight = (dirN('running') || []).map((f) => { let j = {}; try { j = JSON.parse(fs.readFileSync(path.join(q, 'running', f), 'utf8')); } catch {} let m = null; try { m = fs.statSync(path.join(q, 'running', f)).mtimeMs / 1000; } catch {}
      return { id: f.replace(/\.json$/, ''), kind: j.kind, repo: j.repo ? path.basename(j.repo) : null, file: j.path || null, ref: j.ref || null, started: m }; });
    const r60 = rows.filter((u) => u.t1 > now - 60), tps = Math.round(r60.reduce((a, u) => a + (u.completion || 0), 0) / 60 * 10) / 10;
    // totals
    const [mid] = dayRange(today()), td = rows.filter((u) => u.t1 >= mid);
    const tot = (rs) => ({ calls: rs.length, passed: rs.filter((u) => u.check === true).length, failed: rs.filter((u) => u.check !== true).length, tokens: rs.reduce((a, u) => a + (u.prompt || 0) + (u.completion || 0), 0),
      pass_rate: rs.length ? Math.round(rs.filter((u) => u.check === true).length / rs.length * 1000) / 10 : null });
    const doneF = dirN('done') || [], failF = dirN('failed') || [], mt = (d, f) => { try { return fs.statSync(path.join(q, d, f)).mtimeMs / 1000; } catch { return 0; } };
    const src = (s) => ({ ...s });
    return { api: API, at: now, state, why, checks,
      now: { inflight, queue: { pending: (dirN('pending') || []).length, running: inflight.length, source: src({ path: path.join(q, 'pending') + ' and \\running', query: 'count of *.json' }) },
        tok_s: tps, tok_s_source: src({ path: U, query: 'completion tokens of rows with t1 in the last 60 s, / 60', rows: r60.length }) },
      totals: { today: { ...tot(td), jobs_done: doneF.filter((f) => mt('done', f) >= mid).length, jobs_failed: failF.filter((f) => mt('failed', f) >= mid).length },
        all_time: { ...tot(rows), jobs_done: doneF.length, jobs_failed: failF.length },
        sources: { calls: src({ path: U, lines: lineCount(U), query: 'one row per model call; passed = check true; today = t1 since local midnight' }),
          jobs: src({ path: path.join(q, 'done') + ' and \\failed', query: 'count of *.json; today = files written since local midnight' }) } },
      controls: { start: F_START, stop: 'powershell -NoProfile -File F:\\Programming\\williams-home-library\\Factory\\pipelines\\stop.ps1', autostart: auto } };
  }
  function factoryControl(which) {
    return new Promise((resolve) => {
      const f = path.join(PIPE, which === 'start' ? 'start.ps1' : 'stop.ps1');
      require('child_process').execFile('powershell', ['-NoProfile', '-NonInteractive', '-File', f], { timeout: 20000, windowsHide: true }, (e, out, err) =>
        resolve({ ran: f, ok: !e, output: String(out || '').trim().slice(0, 400), error: e ? String(err || e.message).slice(0, 400) : null, at: new Date().toISOString() })); });
  }

  let timers = [], subs = new Set();
  function start() {
    if (timers.length) return; loadLedger();
    pollSlow();
    timers.push(setInterval(() => { pollSlots().then(() => { if (subs.size) { const d = `event: snap\ndata: ${JSON.stringify(snapshot())}\n\n`; for (const r of subs) r.write(d); } }); }, 500));
    timers.push(setInterval(pollSlow, 5000));
    timers.push(setInterval(liveTick, 1000)); tailscale();   // the 1-s history for the sparkline and trends, kept whether or not a page is open
    for (const t of timers) t.unref();
  }
  function stream(req, res) {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' });
    res.write(`event: snap\ndata: ${JSON.stringify(snapshot())}\n\n`); subs.add(res); req.on('close', () => subs.delete(res));
  }
  st.startedAt = Date.now();
  return { start, snapshot, stream, history, factoryTab, factoryControl, _state: st, _sumRange: sumRange };
};
