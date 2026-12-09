// Bots API for the Bots tab (public/bots/*). Own module; server.js calls handle() once, before its older /api/bots routes.
//   GET  /api/bots/overview        one row per bot: route, status, last run, tokens and cost today, 7-day trend
//   GET  /api/bots/tools           the tools a bot may be given, with what each one can do and whether it asks first
//   GET  /api/bots/:id/detail      threads, runs, outputs and 14 days of usage for one bot
//   POST /api/bots, PUT /api/bots/:id   create / save, checked against the security floor (below)
// The floor never widens here: tools must exist and be known; a work folder must sit inside settings.baseFolders and outside
// Studio, harness, memory and the secrets folder; only the home route is creatable (frontier is not wired into OpenCode yet).
const fs = require('fs'), path = require('path');

module.exports = function ({ DATA, BOTS_DIR, HERE, SECRETS, FLOOR_DIRS, TOOLS, loadTools, loadSettings, listBots, getBot, botFile, slug, readJson, writeJson, RUNS, artifactApi }) {
  const HOME_MODEL = /^habaneropowder/i;
  const KINDS = { read_file: 'reads files', list_dir: 'reads folders', write_file: 'writes files', run_command: 'runs commands', remember: 'keeps memories', save_artifact: 'saves pages and docs' };
  const FIELDS = ['name', 'emoji', 'purpose', 'model', 'engine', 'provider', 'tools', 'options', 'instructions', 'root'];
  const dayKey = (ts) => { const d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const lastDays = (n) => Array.from({ length: n }, (_, i) => dayKey(Date.now() - (n - 1 - i) * 86400000));
  const routeOf = (b) => (b.provider === 'habanero' || HOME_MODEL.test(b.model || '')) ? 'home' : 'frontier';
  const purposeOf = (b) => b.purpose || String(b.instructions || '').replace(/^You are [^.]*?[,.]\s*(an? )?/i, '').split(/(?<=[.!?])\s/)[0].slice(0, 120) || 'No purpose written yet.';

  const threads = () => { const d = path.join(DATA, 'threads'); return fs.existsSync(d) ? fs.readdirSync(d).map((f) => readJson(path.join(d, f))).filter((t) => t && t.id && t.bot) : []; };
  const live = (t) => RUNS.get(t.id);

  function usageFor(botThreads, days) {
    const by = Object.fromEntries(days.map((d) => [d, { day: d, calls: 0, prompt: 0, output: 0, ms: 0 }]));
    for (const t of botThreads) for (const u of t.usage || []) { const r = by[dayKey(u.ts)]; if (r) { r.calls++; r.prompt += u.prompt || 0; r.output += u.output || 0; r.ms += u.ms || 0; } }
    return days.map((d) => by[d]);
  }
  const costOf = (route, tokens) => route === 'home' ? { usd: 0, note: 'home model: no metered cost' } : { usd: null, note: tokens ? 'no price source for this model' : 'no data yet' };

  function overview() {
    const all = threads(), days = lastDays(7), today = days[6], bots = listBots();
    return bots.map((b) => {
      const mine = all.filter((t) => t.bot === b.id).sort((a, c) => String(c.updated).localeCompare(String(a.updated)));
      const u = usageFor(mine, days), route = routeOf(b);
      const running = mine.find((t) => live(t) && ['running', 'waiting'].includes(live(t).state));
      const last = mine[0];
      const tk = u[6].prompt + u[6].output;
      return { id: b.id, name: b.name, emoji: b.emoji, purpose: purposeOf(b), model: b.model || loadSettings().model, route, provider: b.provider || null, engine: b.engine || 'opencode',
        tools: b.tools || [], status: running ? live(running).state : 'idle', activeThread: running ? running.id : null,
        last: last ? { thread: last.id, title: last.title, at: last.updated, state: last.state || 'idle' } : null,
        threads: mine.length, runs: mine.reduce((s, t) => s + (t.runs || 0), 0),
        today: { calls: u[6].calls, prompt: u[6].prompt, output: u[6].output, tokens: tk, cost: costOf(route, tk) },
        week: u.map((x) => ({ day: x.day, tokens: x.prompt + x.output })), today_day: today };
    });
  }

  function detail(id) {
    const b = getBot(id); if (!b) return null;
    const mine = threads().filter((t) => t.bot === id).sort((a, c) => String(c.updated).localeCompare(String(a.updated)));
    const runs = [];
    for (const t of mine) {
      const byRun = {}; for (const u of t.usage || []) { const r = byRun[u.run] = byRun[u.run] || { prompt: 0, output: 0, ms: 0, ts: u.ts, model: u.model }; r.prompt += u.prompt || 0; r.output += u.output || 0; r.ms += u.ms || 0; r.ts = u.ts; }
      for (const [run, r] of Object.entries(byRun)) runs.push({ thread: t.id, title: t.title, run: Number(run), at: r.ts, tokens: r.prompt + r.output, prompt: r.prompt, output: r.output, ms: r.ms, model: r.model, state: Number(run) === t.runs ? (t.state || 'idle') : 'finished' });
    }
    runs.sort((a, c) => String(c.at).localeCompare(String(a.at)));
    const outputs = (artifactApi.list() || []).filter((a) => (a.versions || []).some((v) => v.by === id || v.by === b.name)).map((a) => ({ id: a.id, title: a.title, type: a.type, current: a.current, updated: a.updated }));
    const files = [];
    for (const t of mine) for (const m of t.messages || []) if (m.role === 'tool' && m.tool_name === 'write_file') { try { const j = JSON.parse(m.content); if (j.ok && j.path) files.push({ path: j.path, thread: t.id, at: m.ts, bytes: j.bytes }); } catch {} }
    return { ...overview().find((x) => x.id === id), bot: b,
      threadList: mine.slice(0, 40).map((t) => ({ id: t.id, title: t.title, updated: t.updated, state: live(t) ? live(t).state : (t.state || 'idle'), n: (t.messages || []).length, runs: t.runs || 0 })),
      runList: runs.slice(0, 40), outputs, files: files.slice(-20).reverse(), usage: usageFor(mine, lastDays(14)) };
  }

  function toolList() {
    loadTools(); const s = loadSettings();
    return Object.values(TOOLS).map((t) => ({ name: t.name, description: t.description, can: KINDS[t.name] || 'custom tool', asks: ((s.approvals || {})[t.name] || t.approval || 'auto') === 'ask' }));
  }

  // everything a client may set; anything else is dropped. Returns { bot } or { error }.
  function clean(input, prev) {
    const s = loadSettings(); const o = {};
    for (const k of FIELDS) if (input[k] !== undefined) o[k] = input[k];
    const name = String(o.name ?? (prev && prev.name) ?? '').trim();
    if (!name || name.length > 40) return { error: 'name is required (up to 40 characters)' };
    o.name = name;
    for (const k of ['emoji', 'purpose', 'instructions', 'model', 'provider', 'engine', 'root']) if (o[k] !== undefined && typeof o[k] !== 'string') return { error: k + ' must be text' };
    if (o.purpose && o.purpose.length > 160) return { error: 'purpose is up to 160 characters' };
    if (o.instructions && o.instructions.length > 8000) return { error: 'instructions are up to 8000 characters' };
    if (o.emoji && [...o.emoji].length > 4) return { error: 'emoji is up to 4 characters' };
    const route = input.route || (prev ? routeOf(prev) : 'home');
    if (route === 'frontier') return { error: 'the frontier route is not wired into OpenCode yet, so a bot cannot be created on it' };
    o.model = (o.model || (prev && prev.model) || s.model || 'habaneropowder').trim();
    if (!HOME_MODEL.test(o.model)) return { error: 'the home route runs habaneropowder; pick a habaneropowder model' };
    o.provider = prev ? prev.provider : 'habanero'; if (!o.provider) delete o.provider; // new bots are pinned to the home provider (no Ollama, no memory service); saved ones keep theirs
    o.engine = s.allowDirectEngine && o.engine === 'direct' ? 'direct' : 'opencode';
    const known = Object.keys(TOOLS); loadTools();
    if (o.tools === undefined) o.tools = (prev && prev.tools) || ['read_file', 'list_dir'];
    if (!Array.isArray(o.tools) || o.tools.some((t) => typeof t !== 'string')) return { error: 'tools must be a list of tool names' };
    const bad = o.tools.filter((t) => !TOOLS[t]); if (bad.length) return { error: 'unknown tool: ' + bad.join(', ') + ' (known: ' + Object.keys(TOOLS).join(', ') + ')' };
    o.tools = [...new Set(o.tools)];
    if (o.options !== undefined) { const t = o.options && o.options.temperature; if (typeof o.options !== 'object' || (t !== undefined && !(typeof t === 'number' && t >= 0 && t <= 2))) return { error: 'temperature must be a number from 0 to 2' }; o.options = t === undefined ? {} : { temperature: t }; }
    if (o.root) {
      const r = path.resolve(o.root); const inside = (a, b) => { const x = path.relative(b, a); return x === '' || (!x.startsWith('..') && !path.isAbsolute(x)); };
      if (!fs.existsSync(r) || !fs.statSync(r).isDirectory()) return { error: 'work folder does not exist' };
      if (!(s.baseFolders || []).some((f) => inside(r, path.resolve(f)))) return { error: 'work folder must be inside one of the base folders in Settings' };
      if (FLOOR_DIRS.some((f) => inside(r, f) || inside(f, r))) return { error: 'work folder may not be, contain or sit inside Studio, the harness, memory or the secrets folder' };
      o.root = r;
    } else delete o.root;
    return { bot: { emoji: '🤖', purpose: '', instructions: '', options: {}, ...o } };
  }

  // returns true when it answered
  async function handle(p, req, url, res, J, body) {
    let m;
    if (p === '/api/bots/overview' && req.method === 'GET') return J(res, 200, overview()), true;
    if (p === '/api/bots/tools' && req.method === 'GET') return J(res, 200, toolList()), true;
    if ((m = p.match(/^\/api\/bots\/([^/]+)\/detail$/)) && req.method === 'GET') { const d = detail(slug(m[1])); return d ? J(res, 200, d) : J(res, 404, { error: 'no bot' }), true; }
    if (p === '/api/bots' && req.method === 'POST') {
      const b = await body(req); const id = slug(b.id || b.name || ''); if (!b.name) return J(res, 400, { error: 'name required' }), true;
      if (fs.existsSync(botFile(id))) return J(res, 409, { error: 'a bot with that name exists' }), true;
      const c = clean(b, null); if (c.error) return J(res, 400, { error: c.error }), true;
      writeJson(botFile(id), c.bot); return J(res, 201, getBot(id)), true;
    }
    if ((m = p.match(/^\/api\/bots\/([^/]+)$/)) && req.method === 'PUT') {
      const id = slug(m[1]); const prev = getBot(id); if (!prev) return J(res, 404, { error: 'no bot' }), true;
      const { id: _i, ...old } = prev; const b = await body(req);
      const c = clean({ ...old, ...b }, prev); if (c.error) return J(res, 400, { error: c.error }), true;
      writeJson(botFile(id), c.bot); return J(res, 200, getBot(id)), true;
    }
    return false;
  }
  return { handle, overview, detail, clean };
};
