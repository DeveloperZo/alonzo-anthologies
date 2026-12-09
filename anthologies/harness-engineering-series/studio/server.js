// Studio: thin Node backend (no dependencies) with its own tool loop over Ollama's native /api/chat.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');

const HERE = __dirname;
const DATA = path.resolve(process.env.STUDIO_DATA || path.join(HERE, 'data'));
const SETTINGS_FILE = path.resolve(process.env.STUDIO_SETTINGS || path.join(HERE, 'settings.json'));
const BOTS_DIR = path.resolve(process.env.STUDIO_BOTS || path.join(HERE, 'bots'));
const TOOLS_DIR = path.join(HERE, 'tools');
const PUBLIC = path.join(HERE, 'public');
for (const d of ['threads', 'artifacts', 'memory']) fs.mkdirSync(path.join(DATA, d), { recursive: true });

const DEFAULTS = {
  baseUrl: 'http://127.0.0.1:11434', // the one setting to change when moving to habanero
  model: 'habaneropowder',
  think: false,
  root: '', // default work root for tools; '' = the git repo Studio lives in. A bot's picked project (bot.root) wins.
  theme: 'dark', accent: '#2b7fff', baseFolders: ['F:\\Programming'], font: 'system-ui, Segoe UI, sans-serif', fontSize: 15,
  host: '127.0.0.1', port: 7800, lanPassword: '',
  maxToolRounds: 8, engine: 'opencode', allowDirectEngine: false, memoryUrl: 'http://127.0.0.1:4477', memoryCognifyDelayMs: 5000, memoryShared: ['serennovas', 'homelab'], numCtx: 32768, suggestions: true, approvals: {}, alwaysAllow: [],
};
const loadSettings = () => {
  let s = {};
  try { s = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8')); } catch {}
  return { ...DEFAULTS, ...s };
};
// write only the keys the file already had plus the changed ones, so code defaults are not frozen into the file
const saveSettings = (s) => { let cur = {}; try { cur = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8')); } catch {} fs.writeFileSync(SETTINGS_FILE, JSON.stringify({ ...cur, ...s }, null, 2) + '\n'); };
// the git repo Studio lives in (walk up to the folder holding .git); the default work root for bots
const REPO = (() => { let d = HERE; for (;;) { if (fs.existsSync(path.join(d, '.git'))) return d; const up = path.dirname(d); if (up === d) return HERE; d = up; } })();
const rootDir = () => {
  const r = process.env.STUDIO_ROOT || loadSettings().root;
  if (!r) return REPO;
  const p = path.resolve(HERE, r);
  if (!fs.existsSync(p)) return REPO; // a stale setting never creates folders; fall back to the repo
  return p;
};

// Every folder that is used (system prompt, tool root, OpenCode directory, steer, /api/file) passes the bots-api rules AND tools/_safe.js
// (not inside a forbidden folder or a .git folder). The default root may contain Studio; it may not BE inside it.
const viaSafe = (r) => { try { return require('./tools/_safe').safe(r, '.'); } catch (e) { const x = new Error('folder ' + r + ' is not allowed: ' + String(e.message).slice(0, 160)); x.code = 'ROOT_REFUSED'; throw x; } };
const safeDir = (d) => viaSafe(BOTSAPI.safeStoredDir(d, rootDir())); // a stored folder (thread.ocDir) is checked again each time it is used
const botRoot = (bot) => viaSafe(BOTSAPI.safeBotRoot(bot, rootDir())); // bots-api.js: real path, base/forbidden rules, throws ROOT_REFUSED when the folder is no longer allowed
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const rid = (n = 6) => crypto.randomBytes(n).toString('hex');
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item';
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const writeJson = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(o, null, 2)); };

// ---------- bots (files in bots\) ----------
const botFile = (id) => path.join(BOTS_DIR, slug(id) + '.json');
const listBots = () => fs.existsSync(BOTS_DIR)
  ? fs.readdirSync(BOTS_DIR).filter(f => f.endsWith('.json')).map(f => ({ id: f.slice(0, -5), ...readJson(path.join(BOTS_DIR, f), {}) }))
  : [];
const getBot = (id) => listBots().find(b => b.id === id);

// ---------- memory ----------
const memFile = (bot) => path.join(DATA, 'memory', slug(bot) + '.json');
const getMemory = (bot) => readJson(memFile(bot), []); // flat list: fallback only, used when the Cognee service is down

// ---------- OpenCode server credential ----------
// scripts\opencode-serve.ps1 creates a random password in studio\.tools\opencode-home\server-password (gitignored)
// and starts `opencode serve` with OPENCODE_SERVER_PASSWORD; OpenCode then answers 401 to any request without
// HTTP Basic auth as user "opencode". Studio reads the same file. The secret is never logged or returned.
// Secret files live OUTSIDE the repo: %USERPROFILE%\.studio\secrets\ (STUDIO_SECRETS_DIR overrides).
const SECRETS = path.resolve(process.env.STUDIO_SECRETS_DIR || path.join(require('os').homedir(), '.studio', 'secrets'));
fs.mkdirSync(SECRETS, { recursive: true });
const secretFile = (name) => path.join(SECRETS, name);
// read a long-lived secret, creating it once (random 32 bytes) if missing
const secret = (name) => { const f = secretFile(name); try { const v = fs.readFileSync(f, 'utf8').trim(); if (v) return v; } catch {} const v = crypto.randomBytes(32).toString('hex'); fs.writeFileSync(f, v); return v; };
const OC_SECRET_FILE = secretFile('opencode-server-password');
const safeEq = (a, b) => { a = Buffer.from(String(a || '')); b = Buffer.from(String(b || '')); return a.length === b.length && a.length > 0 && crypto.timingSafeEqual(a, b); };
// The key is kept in the secrets folder (the same place it was always written) and reused across restarts, so an open browser tab stays
// signed in when `node --watch` restarts the server. Delete studio-key-<port> to rotate it. shortcut: one key per port, no expiry.
const KEYPORT = Number(process.env.STUDIO_PORT || loadSettings().port);
const STUDIO_KEY = (() => { try { const v = fs.readFileSync(secretFile(`studio-key-${KEYPORT}`), 'utf8').trim(); if (/^[0-9a-f]{48}$/.test(v)) return v; } catch {} return crypto.randomBytes(24).toString('hex'); })();
// ---------- security floor check (independent of scripts\opencode-config.js, which only GENERATES the rules) ----------
// Every bot must be unable to edit Studio, the harness and the memory service, and unable to read the secrets folder.
// Studio refuses to start if the generator would not emit these rules, and refuses every run if the RUNNING OpenCode
// config (GET /config) lacks them.
const SERIES_DIR = path.resolve(HERE, '..');
const FLOOR_DIRS = [HERE, path.join(SERIES_DIR, 'harness'), path.join(SERIES_DIR, 'memory'), SECRETS];
require('./tools/_safe').setFloors([...FLOOR_DIRS, path.join(require('os').homedir(), '.studio')]); // also all of ~/.studio (history, the secrets parent) // every path a bot's file tools or /api/file serve is refused inside these, whatever the root
function floorMissing(perm) {
  const miss = []; const fw = (p) => p.replace(/\\/g, '/');
  const has = (rules, dir) => rules && typeof rules === 'object' && [fw(path.relative(REPO, dir)) + '/*', fw(dir) + '/*'].every(p => rules[p] === 'deny');
  for (const d of FLOOR_DIRS) if (!has(perm && perm.edit, d)) miss.push('edit deny ' + d);
  if (!has(perm && perm.read, SECRETS)) miss.push('read deny ' + SECRETS);
  for (const p of ['*.env', '*.env.*', '*.env*']) if (!(perm && perm.read && perm.read[p] === 'deny')) miss.push('read deny ' + p);
  if (!has(perm && perm.external_directory, SECRETS)) miss.push('external_directory deny ' + SECRETS);
  if (!perm || !perm.bash || !Object.keys(perm.bash).some(k => /secrets/.test(k) && perm.bash[k] === 'deny')) miss.push('bash deny for the secrets folder');
  return miss;
}
let floorCache = { t: 0, miss: ['not checked yet'] };
async function liveFloor() { // the running OpenCode's merged config
  if (Date.now() - floorCache.t < 20000) return floorCache.miss;
  const u = (loadSettings().opencodeUrl || 'http://127.0.0.1:4400').replace(/\/$/, '');
  try { const c = await (await fetch(u + '/config', { headers: ocHeaders(), signal: AbortSignal.timeout(3000) })).json(); floorCache = { t: Date.now(), miss: floorMissing(c.permission) }; }
  catch (e) { floorCache = { t: Date.now(), miss: ['cannot read OpenCode config: ' + e.message] }; }
  return floorCache.miss;
}
const MCP_TOKEN = secret('studio-mcp-token');            // long-lived; scripts\opencode-config.js puts it in OpenCode's MCP config
const ocHeaders = (extra = {}) => {
  let pw = ''; try { pw = fs.readFileSync(OC_SECRET_FILE, 'utf8').trim(); } catch {}
  return { ...(pw ? { authorization: 'Basic ' + Buffer.from('opencode:' + pw).toString('base64') } : {}), ...extra };
};

// ---------- Cognee memory service (memory\API.md). The flat list above is the fallback. ----------
// The key is read from memory\.env (MEMORY_API_KEY), else the MEMORY_API_KEY env var, else memory\.env.example.
// It is never logged or returned by any route.
const MEMDIR = path.resolve(process.env.STUDIO_MEMORY_DIR || path.join(HERE, '..', 'memory'));
const envVal = (file, key) => { try { const m = fs.readFileSync(file, 'utf8').match(new RegExp('^\\s*' + key + '\\s*=\\s*(.+)$', 'm')); return m ? m[1].trim() : ''; } catch { return ''; } };
// the memory key lives only in the secrets folder (memory\start.ps1 creates it); read lazily (SECRETS is defined below)
const memKey = () => { try { return fs.readFileSync(path.join(SECRETS, 'memory-api-key'), 'utf8').trim(); } catch { return ''; } };
const memBot = (bot) => String(bot).toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 48);
const MEMLOG = () => path.join(DATA, 'memory-log.jsonl');
// Memory relevance floor. shortcut: word overlap, not meaning (Cognee's CHUNKS search returns its nearest passages even when none is relevant
// and gives no score); upgrade: use a score cut-off once the Cognee service returns one.
const MEM_STOP = new Set(('the and for with that this these those from have has had are was were been will would could should can may might shall into onto over under about than then them they their there here what which who whom when where why how any all some many much more most such only just also very your you our out not but its it\'s per via use used using need want get got set new test please tell show give make made create created file files folder folders current directory list name names number count word words text thing things way one two done'.split(' ')));
const memTerms = (s) => new Set((String(s || '').toLowerCase().match(/[a-z0-9_]{3,}/g) || []).filter((w) => !MEM_STOP.has(w)));
// a passage is relevant when it shares at least `min` of the prompt's meaningful words and at least half of them
function memRelevant(query, text, min) { const q = memTerms(query); if (!q.size) return false; const t = memTerms(text); let hit = 0; for (const w of q) if (t.has(w)) hit++; return hit >= Math.min(min, q.size) && hit * 2 >= q.size; }
// shared datasets a bot reads: its own bot file's memoryShared (a list; [] means none) or the global setting
const sharedFor = (bot) => { const b = getBot(bot) || {}; return Array.isArray(b.memoryShared) ? b.memoryShared : Array.isArray(loadSettings().memoryShared) ? loadSettings().memoryShared : []; };
const memory = {
  last: { ok: false, checked: 0 },
  url: () => (loadSettings().memoryUrl || 'http://127.0.0.1:4477').replace(/\/$/, ''),
  async call(method, p, body, timeoutMs = 30000) {
    const t0 = Date.now(); let status = 0, out = null;
    try {
      const r = await fetch(memory.url() + p, { method, headers: { 'content-type': 'application/json', 'x-api-key': memKey() }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(timeoutMs) });
      status = r.status; out = await r.json().catch(() => null);
      memory.last = { ok: true, checked: Date.now() };
      if (!r.ok) throw new Error(`memory ${p} -> ${r.status} ${JSON.stringify(out).slice(0, 200)}`);
      return out;
    } catch (e) {
      if (!status) memory.last = { ok: false, checked: Date.now(), error: String(e.message) };
      throw e;
    } finally { fs.appendFileSync(MEMLOG(), JSON.stringify({ ts: new Date().toISOString(), method, path: p, request: body, status, response: out, ms: Date.now() - t0 }) + '\n'); }
  },
  async health() { try { const r = await fetch(memory.url() + '/health', { signal: AbortSignal.timeout(3000) }); const j = await r.json(); memory.last = { ok: !!j.ok, checked: Date.now() }; return { ok: !!j.ok, store: 'cognee', url: memory.url(), cognee: j.cognee_version }; } catch (e) { memory.last = { ok: false, checked: Date.now(), error: e.message }; return { ok: false, store: 'flat', url: memory.url(), error: 'memory service down: ' + e.message }; } },
  // remember: add now, cognify later in the background (debounced per bot), never blocking a reply
  timers: {}, cognifying: {},
  async add(bot, text, source) {
    const r = await memory.call('POST', '/v1/add', { bot: memBot(bot), text, source: source || 'studio-remember' });
    memory.queueCognify(bot); return r;
  },
  queueCognify(bot) {
    const b = memBot(bot); clearTimeout(memory.timers[b]);
    memory.timers[b] = setTimeout(async () => {
      memory.cognifying[b] = true;
      try { const r = await memory.call('POST', '/v1/cognify', { bot: b }, 600000); notify('memory', `Memory indexed for ${bot}: ${r.graph ? r.graph.nodes + ' nodes' : 'ok'} in ${Math.round((r.ms || 0) / 1000)}s`, { bot }); }
      catch (e) { notify('memory', `Memory indexing failed for ${bot}: ${e.message}`, { bot }); }
      finally { memory.cognifying[b] = false; }
    }, Number(loadSettings().memoryCognifyDelayMs));
  },
  // before each turn: GRAPH_COMPLETION over the bot's graph; "Not mentioned." means nothing to inject
  // plus the nearest stored passages (CHUNKS, no LLM, ~0.2 s), so a weak graph answer does not hide a stored fact.
  // shortcut: CHUNKS always returns the nearest top_k even when none is relevant; fine for a short fact list per bot.
  async recall(bot, query, meta = {}) { // meta (optional) is filled with { used: [{ from, text }], dropped } for the memory chip
    // shared datasets (settings.memoryShared, e.g. serennovas, homelab) are read by every bot: top 3 passages each, no LLM
    const shared = sharedFor(bot).map(memBot).filter(d => d && d !== memBot(bot));
    const [g, c, ...sh] = await Promise.all([
      memory.call('POST', '/v1/search', { bot: memBot(bot), query, type: 'GRAPH_COMPLETION' }, 120000),
      memory.call('POST', '/v1/search', { bot: memBot(bot), query, type: 'CHUNKS', top_k: 3 }, 30000).catch(() => ({ results: [] })),
      ...shared.map(d => memory.call('POST', '/v1/search', { bot: d, query, type: 'CHUNKS', top_k: 3 }, 30000).catch(() => ({ results: [] }))),
    ]);
    let ans = (g.results || []).map(x => x.answer || x.text || '').filter(Boolean).join('\n').trim();
    if (/^not mentioned\.?$/i.test(ans) || !memTerms(query).size) ans = ''; // a prompt with no meaningful word ("list the files") gets no memory
    const rawNotes = (c.results || []).map(x => x.text).filter(Boolean), notes = rawNotes.filter(t => memRelevant(query, t, 1));
    const rawShared = sh.flatMap((r, i) => (r.results || []).map(x => x.text).filter(Boolean).map(t => ({ from: shared[i], t })));
    const keptShared = rawShared.filter(x => memRelevant(query, x.t, 2)), sharedNotes = keptShared.map(x => x.t);
    meta.dropped = rawNotes.length - notes.length + rawShared.length - keptShared.length;
    meta.used = [...(ans ? [{ from: 'this bot', text: ans }] : []), ...notes.map(t => ({ from: 'this bot', text: t })), ...keptShared.map(x => ({ from: x.from, text: x.t }))].map(x => ({ from: x.from, text: String(x.text).slice(0, 300) }));
    return [ans && 'Answer from memory: ' + ans, notes.length && 'Stored notes:\n' + notes.map(t => '- ' + t).join('\n'),
      sharedNotes.length && 'Shared knowledge (all bots):\n' + sharedNotes.map(t => '- ' + t).join('\n')].filter(Boolean).join('\n');
  },
};

// ---------- tools (plugins-light: every tools\*.js) ----------
let TOOLS = {};
const loadTools = () => {
  TOOLS = {};
  for (const f of fs.readdirSync(TOOLS_DIR).filter(f => f.endsWith('.js'))) {
    const p = path.join(TOOLS_DIR, f);
    delete require.cache[require.resolve(p)];
    try { const t = require(p); if (t && t.name && t.run) TOOLS[t.name] = t; } catch (e) { console.error('tool load failed', f, e.message); }
  }
};
loadTools();
const toolCtx = (bot, threadId) => ({
  root: botRoot(bot), data: DATA, bot: bot && bot.id, threadId, sha, rid, slug, readJson, writeJson,
  artifacts: artifactApi, memory: { get: getMemory, file: memFile }, cognee: memory, diff: (a, b, n) => lineDiff(a, b, n),
});
async function runTool(name, args, bot, threadId) {
  const t = TOOLS[name];
  if (!t) return { ok: false, error: `unknown tool ${name}` };
  if (bot && !(bot.tools || []).includes(name)) return { ok: false, error: `tool ${name} is not enabled for bot ${bot.id}` };
  try { return await t.run(args || {}, toolCtx(bot, threadId)); }
  catch (e) { return { ok: false, error: String(e.message || e) }; }
}

// ---------- artifacts (files in data\artifacts\<id>\) ----------
const EXT = { html: 'html', markdown: 'md', mermaid: 'mmd', svg: 'svg' };
const adir = (id) => path.join(DATA, 'artifacts', id);
const artifactApi = {
  list() {
    const base = path.join(DATA, 'artifacts');
    return fs.readdirSync(base).map(id => readJson(path.join(base, id, 'meta.json'))).filter(Boolean)
      .sort((a, b) => b.updated.localeCompare(a.updated));
  },
  get: (id) => readJson(path.join(adir(id), 'meta.json')),
  content(id, n) {
    const m = this.get(id); if (!m) return null;
    const v = m.versions.find(v => v.n === Number(n)); if (!v) return null;
    return fs.readFileSync(path.join(adir(id), v.file), 'utf8');
  },
  save({ id, title, type, content, note, by }) {
    if (!EXT[type]) throw new Error('type must be one of ' + Object.keys(EXT).join(', '));
    if (typeof content !== 'string' || !content) throw new Error('content required');
    if (!id && title) { const ex = this.list().find(a => a.title === title && a.type === type); if (ex) id = ex.id; }
    let m = id ? this.get(id) : null;
    if (id && !m) throw new Error('no artifact ' + id);
    const now = new Date().toISOString();
    if (!m) { id = slug(title || 'artifact') + '-' + rid(2); m = { id, title: title || id, type, created: now, versions: [] }; }
    const n = m.versions.length + 1;
    const file = `v${n}.${EXT[m.type]}`;
    fs.mkdirSync(adir(id), { recursive: true });
    fs.writeFileSync(path.join(adir(id), file), content);
    m.versions.push({ n, file, sha256: sha(Buffer.from(content)), created: now, note: note || '', by: by || '' });
    if (title) m.title = title;
    m.updated = now; m.current = n;
    writeJson(path.join(adir(id), 'meta.json'), m);
    return { id, version: n, sha256: m.versions[n - 1].sha256 };
  },
  revert(id, n) {
    const c = this.content(id, n); if (c == null) throw new Error('no such version');
    const m = this.get(id);
    return this.save({ id, title: m.title, type: m.type, content: c, note: `revert to v${n}`, by: 'user' });
  },
};
const artifactPage = (m, content) => {
  if (m.type === 'html') return { type: 'text/html', body: content };
  if (m.type === 'svg') return { type: 'image/svg+xml', body: content };
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  if (m.type === 'mermaid') return { type: 'text/html', body: `<!doctype html><body style="margin:0;background:#fff;font-family:sans-serif"><pre class="mermaid">${esc(content)}</pre><script src="/vendor/mermaid.min.js"></script><script>mermaid.initialize({startOnLoad:true})</script>` };
  return { type: 'text/html', body: `<!doctype html><meta charset=utf-8><body style="font-family:system-ui;max-width:48em;margin:1.5em auto;padding:0 1em;line-height:1.55"><script src="/md.js"></script><div id=o></div><script>document.getElementById('o').innerHTML=renderMarkdown(${JSON.stringify(content).replace(/</g, '\\u003c')})</script>` };
};

// ---------- threads ----------
const tfile = (id) => path.join(DATA, 'threads', slug(id) + '.json');
const getThread = (id) => readJson(tfile(id));
const saveThread = (t) => writeJson(tfile(t.id), t);
// one line of what the bot last said, for the thread list
const lastReply = (t, n = 110) => { for (let i = (t.messages || []).length - 1; i >= 0; i--) { const m = t.messages[i]; if (m.role === 'assistant' && typeof m.content === 'string' && m.content.trim()) return m.content.replace(/[`*_#>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n); } return ''; };
const listThreads = (bot) => fs.readdirSync(path.join(DATA, 'threads')).map(f => readJson(path.join(DATA, 'threads', f)))
  .filter(t => t && (!bot || t.bot === bot)).map(t => ({ id: t.id, bot: t.bot, title: t.title, created: t.created, updated: t.updated, n: t.messages.length, last: lastReply(t),
    state: RUNS.has(t.id) ? RUNS.get(t.id).state : (t.state || 'idle'), runs: t.runs || 0 }))
  .sort((a, b) => b.updated.localeCompare(a.updated));

// ---------- chat engine ----------
function systemPrompt(bot, s) {
  const mem = getMemory(bot.id);
  let p = bot.instructions || 'You are a helpful assistant.';
  p += `\n\nYour name is ${bot.name}. Work root for file and command tools: ${botRoot(bot)}. Paths are relative to it. Use tools when they help; do not claim you did something unless a tool result shows it.`;
  if (!bot.provider) p += `\nTo save a fact for later threads, call your remember tool (named studio_${bot.id}_remember when you run on OpenCode). To look something up in your memory, use cognee_${bot.id}_memory_search.`;
  if (bot._memStore === 'cognee') { if (bot._recall) p += '\n\nFrom your long-term memory (Cognee search for this message):\n' + bot._recall; }
  else if (mem.length) p += '\n\nThings you remember (saved earlier with the remember tool; memory service is down, local list):\n' + mem.map(m => `- ${m.fact}`).join('\n');
  return p;
}
const toolSpecs = (bot) => (bot.tools || []).filter(n => TOOLS[n]).map(n => ({
  type: 'function', function: { name: n, description: TOOLS[n].description, parameters: TOOLS[n].parameters || { type: 'object', properties: {} } },
}));

// ---------- notifications ----------
const notifFile = () => path.join(DATA, 'notifications.json');
const notify = (kind, text, extra) => { const n = readJson(notifFile(), []); n.unshift({ id: rid(3), ts: new Date().toISOString(), kind, text, read: false, ...extra }); writeJson(notifFile(), n.slice(0, 100)); };

// ---------- line diff for file edits (LCS, files up to ~2000 lines) ----------
function lineDiff(oldT, newT, name) {
  const a = oldT == null ? [] : oldT.split('\n'), b = newT.split('\n');
  if (a.length > 2000 || b.length > 2000) return `(file too large for an inline diff: ${a.length} -> ${b.length} lines)`;
  const L = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; let i = 0, j = 0;
  while (i < a.length && j < b.length) { if (a[i] === b[j]) { out.push(' ' + a[i]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) out.push('-' + a[i++]); else out.push('+' + b[j++]); }
  while (i < a.length) out.push('-' + a[i++]);
  while (j < b.length) out.push('+' + b[j++]);
  const keep = out.map((l, k) => l[0] !== ' ' || out.slice(Math.max(0, k - 2), k + 3).some(x => x[0] !== ' '));
  const res = []; let skipped = false;
  out.forEach((l, k) => { if (keep[k]) { res.push(l); skipped = false; } else if (!skipped) { res.push('@@ ...'); skipped = true; } });
  return `--- ${oldT == null ? '/dev/null' : 'a/' + name}\n+++ b/${name}\n` + res.join('\n');
}

// ---------- approvals registry (GET /api/approvals lists every open one, from any run or tab) ----------
// shortcut: held in memory, so a server restart drops open approvals (their runs end with the restart too).
const APPROVALS = new Map();
function ask({ id, thread, bot, tool, args, send, signal, timeoutMs = 600000, notifyText }) {
  id = id || rid(4);
  return new Promise(resolve => {
    let done = false;
    const finish = (decision, by) => {
      if (done) return; done = true; APPROVALS.delete(id);
      send('approval.resolved', { id, decision, by }); resolve(decision);
    };
    APPROVALS.set(id, { id, run: thread, bot, tool, args, created: new Date().toISOString(), resolve: (d) => finish(d, 'user') });
    send('approval_request', { id, name: tool, arguments: args });
    notify('approval', notifyText || `${bot} wants to run ${tool}`, { thread, approval: id });
    if (signal) signal.addEventListener('abort', () => finish('reject', 'stop'), { once: true });
    setTimeout(() => finish('reject', 'timeout'), timeoutMs);
  });
}
async function execTool(name, args, bot, threadId, o = {}) {
  const t = TOOLS[name];
  if (!t) return { ok: false, error: `unknown tool ${name}` };
  if (bot && !(bot.tools || []).includes(name)) return { ok: false, error: `tool ${name} is not enabled for bot ${bot.id}` };
  if (t.check) { const d = t.check(String((args || {}).command || ''), botRoot(bot)); if (d) return { ok: false, denied: true, error: 'blocked by deny list: ' + d }; }
  const s = loadSettings();
  const policy = (s.approvals || {})[name] || t.approval || 'auto';
  const key = `${bot && bot.id}:${name}`;
  let decision = 'auto';
  if (policy === 'ask' && !(s.alwaysAllow || []).includes(key)) {
    if (!o.interactive) return { ok: false, rejected: true, error: 'approval required but this run has no one to ask (use Always allow in a chat first)' };
    decision = await ask({ thread: threadId, bot: bot.id, tool: name, args, send: o.send, signal: o.signal, notifyText: `${bot.name} wants to run ${name}` });
    if (decision === 'always') saveSettings({ alwaysAllow: [...(s.alwaysAllow || []), key] });
    if (decision === 'reject') return { ok: false, rejected: true, error: 'the user rejected this tool call' };
  }
  const r = await runTool(name, args, bot, threadId);
  if (decision !== 'auto') r.approval = decision;
  return r;
}

// ---------- engines (pluggable) ----------
const ENGINES = {};
const host = {
  settings: loadSettings, systemPrompt: (bot) => systemPrompt(bot, loadSettings()), toolSpecs, execTool, saveThread, getBot, listBots, notify, ocHeaders, artifactApi, rid, DATA, HERE, botRoot, safeDir, ask, liveFloor,
  async ctxMax(model) { // context window of the loaded model (from /api/ps), else settings.numCtx
    try {
      const s = loadSettings(); const j = await (await fetch(s.baseUrl.replace(/\/$/, '') + '/api/ps')).json();
      const m = (j.models || []).find(x => x.name === model || x.name === model + ':latest' || x.model === model);
      if (m && m.context_length) return m.context_length;
    } catch {}
    return loadSettings().numCtx;
  },
  async recordUsage(thread, round, kind, final, send) {
    const u = { kind, engine: final._engine || 'direct', model: final.model, prompt_eval_count: final.prompt_eval_count, eval_count: final.eval_count, total_duration: final.total_duration,
      load_duration: final.load_duration, prompt_eval_duration: final.prompt_eval_duration, eval_duration: final.eval_duration, done_reason: final.done_reason };
    fs.appendFileSync(path.join(DATA, 'ollama-log.jsonl'), JSON.stringify({ ts: new Date().toISOString(), thread: thread.id, round, ...u }) + '\n');
    u.ctx_max = final._ctx || await host.ctxMax(u.model);
    send('usage', u);
  },
};
for (const f of fs.readdirSync(path.join(HERE, 'engines')).filter(f => f.endsWith('.js'))) { const e = require(path.join(HERE, 'engines', f)).make(host); ENGINES[e.name] = e; }

async function suggest(thread, bot, send, signal) {
  const s = loadSettings(); if (!s.suggestions || signal.aborted) return;
  if (bot.provider) return;   // reply chips call Ollama (settings.baseUrl); a bot pinned to one provider never calls anything else
  const last = thread.messages.filter(m => m.role === 'assistant' && m.content).pop(); if (!last) return;
  const user = thread.messages.filter(m => m.role === 'user').pop();
  try {
    const r = await fetch(s.baseUrl.replace(/\/$/, '') + '/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, signal, body: JSON.stringify({
      model: thread.model || bot.model || s.model, stream: false, think: false, options: { temperature: 0.7, num_predict: 80 },
      messages: [{ role: 'system', content: 'You write short suggested replies for a chat user. Output ONLY a JSON array of 3 strings, each under 8 words, written as the USER speaking to the assistant.' },
        { role: 'user', content: `User said: ${String(user.content).slice(0, 300)}\nAssistant answered: ${String(last.content).slice(0, 600)}\nJSON array of 3 suggested user replies:` }] }) });
    const j = await r.json(); let arr = [];
    const txt = (j.message && j.message.content || '');
    try { arr = JSON.parse(txt.match(/\[[\s\S]*\]/)[0]); } catch { arr = txt.split('\n').map(x => x.replace(/^[-*\d.\s"'[\]]+|["',[\]\s]+$/g, '').trim()).filter(Boolean); }
    j._engine = 'studio-suggest'; // a side call for the reply chips, not the run's engine
    await host.recordUsage(thread, 99, 'suggest', j, send);
    arr = [].concat(arr).flat(3).filter(x => typeof x === 'string' && x.length > 1).slice(0, 3); // small models nest the array
    if (arr.length) send('suggestions', { items: arr });
  } catch {}
}

// ---------- normalised run events (same for every engine; the UI's RunModel reads these) ----------
// Engines keep sending their raw events (delta, tool_call, tool_result, approval_request, usage, error); this wrapper
// adds run.state, step.start, step.end, file.change and stores usage on the thread. Raw events stay for old clients.
const LIVE = new Map(); // thread id -> { ac, buf: SSE strings so far, subs: open pages }
const RUNS = new Map(); // thread id -> { run, state, started }
// Viewport: live token lifecycle from habanero and the callers' own records (viewport.js). Reads only; the key stays here.
const FACTORY_BELT = require('./factory-belt');
const SYSTEM = require('./system-probe');
const VIEWPORT = require('./viewport')({ DATA, loadSettings, activeRuns: () => [...RUNS.values()].filter(r => r.state === 'running').length });
const BOTSAPI = require('./bots-api')({ DATA, BOTS_DIR, HERE, SECRETS, FLOOR_DIRS, TOOLS, loadTools, loadSettings, listBots, getBot, botFile, slug, readJson, writeJson, RUNS, artifactApi });
const diffCount = (d) => { let added = 0, removed = 0; for (const l of String(d || '').split('\n')) { if (l[0] === '+' && !l.startsWith('+++')) added++; else if (l[0] === '-' && !l.startsWith('---')) removed++; } return { added, removed }; };
// ---------- change cards: before a write/edit tool runs, keep the file's old text so Undo can really put it back ----------
// shortcut: text files up to 1 MB; a bigger file or a binary one gets a card with no Undo. The old text is taken when the tool_call event
// arrives; if that event comes after the tool already ran, the old and new text match and no card is made (nothing wrong is ever restored).
const EDIT_TOOL = /^(write|edit|multiedit|patch|apply_patch)$/i, UNDO_MAX = 1 << 20;
const argPath = (a) => String((a && (a.filePath || a.filepath || a.file_path || a.path)) || '');
const undoFile = (tid, cid) => path.join(DATA, 'undo', slug(tid), slug(cid) + '.json');
function snapFile(p) { try { const st = fs.statSync(p); if (!st.isFile()) return { text: null }; if (st.size > UNDO_MAX) return { big: true }; return { text: fs.readFileSync(p, 'utf8') }; } catch { return { text: null }; } }
// a path Undo may touch: inside the folder the run used, outside the security floor, no .git, no .env
function undoPathOk(p, root) {
  const lo = (x) => path.resolve(x).toLowerCase(), f = lo(p), r = lo(root) + path.sep;
  return f.startsWith(r) && !FLOOR_DIRS.some((d) => f === lo(d) || f.startsWith(lo(d) + path.sep)) && !f.split(path.sep).includes('.git') && !/^\.env/i.test(path.basename(f));
}
function runEvents(thread, run, send) {
  let n = 0, failed = false; const open = [], queue = [], pre = new Map();
  // steer messages that arrive while a tool step is open wait until its result is in the thread, so the model
  // never sees a user message between a tool call and its result
  const flush = () => { if (!queue.length) return; thread.messages.push(...queue.splice(0)); saveThread(thread); };
  const state = (st) => { const prev = RUNS.get(thread.id) || {}; RUNS.set(thread.id, { ...prev, run, thread, send: (e, d) => out(e, d), state: st, started: prev.started || Date.now(),
    steer: (msg) => { if (open.length) queue.push(msg); else { thread.messages.push(msg); saveThread(thread); } } }); send('run.state', { thread: thread.id, run, state: st }); };
  const out = (ev, d) => {
    send(ev, d);
    if (ev === 'tool_call') {
      const id = `${run}.${++n}`; open.push({ id, tool: d.name, t0: Date.now() });
      send('step.start', { id, tool: d.name, args: d.arguments, ts: new Date().toISOString() });
      if (EDIT_TOOL.test(d.name) && argPath(d.arguments)) pre.set(id, { path: argPath(d.arguments), snap: snapFile(argPath(d.arguments)) });
    } else if (ev === 'tool_result') {
      const k = open.findIndex(s => s.tool === d.name); const s = k >= 0 ? open.splice(k, 1)[0] : { id: `${run}.${++n}`, tool: d.name, t0: Date.now() };
      send('step.end', { id: s.id, tool: d.name, result: d.result, ms: Date.now() - s.t0 });
      const pr = pre.get(s.id); pre.delete(s.id);
      if (pr && d.result && d.result.ok !== false) { // a finished write/edit that really changed the file -> a card the owner can Keep or Undo
        const after = snapFile(pr.path), b4 = pr.snap;
        if (after.big || b4.big || b4.text !== after.text) {
          const cid = `c${run}-${s.id.split('.').pop()}`, name = path.basename(pr.path), undoable = !after.big && !b4.big && after.text != null;
          const diff = undoable ? lineDiff(b4.text, after.text, name) : '', dc = diffCount(diff);
          const card = { id: cid, run, path: pr.path, name, a: dc.added, r: dc.removed, created: b4.text == null, undoable, state: 'pending', root: thread.ocDir || '', diff: diff.slice(0, 20000) };
          try { fs.mkdirSync(path.dirname(undoFile(thread.id, cid)), { recursive: true }); fs.writeFileSync(undoFile(thread.id, cid), JSON.stringify({ before: b4.text, after: after.text })); } catch { card.undoable = false; }
          (thread.changes = thread.changes || []).push(card); saveThread(thread); send('change.card', card);
        }
      }
      const r = d.result || {};
      if (r.ok && r.path && (r.diff || r.bytes != null)) send('file.change', { step: s.id, path: r.path, ...diffCount(r.diff), created: !!r.created });
      // engines push the tool message right after sending tool_result: hook that one push, then add the queued steer
      // messages so they reach the very next model request. shortcut: relies on that push order (true for both engines).
      if (!open.length && queue.length && !Object.prototype.hasOwnProperty.call(thread.messages, 'push')) {
        thread.messages.push = function (...a) { delete thread.messages.push; const r = Array.prototype.push.apply(this, a); flush(); return r; };
      }
    } else if (ev === 'approval_request') state('waiting');
    else if (ev === 'approval.resolved') state('running');
    else if (ev === 'usage') (thread.usage = thread.usage || []).push({ run, ts: new Date().toISOString(), kind: d.kind, engine: d.engine, model: d.model, prompt: d.prompt_eval_count || 0, output: d.eval_count || 0, ms: Math.round((d.total_duration || 0) / 1e6), ctx_max: d.ctx_max });
    else if (ev === 'error') { failed = true; (thread.errors = thread.errors || []).push({ run, ts: new Date().toISOString(), message: d.message }); }
  };
  return { send: out, state, failed: () => failed, flush: () => { if (Object.prototype.hasOwnProperty.call(thread.messages, 'push')) delete thread.messages.push; flush(); } };
}

// OpenCode is the engine for every bot. 'direct' (Studio's own loop) runs only when settings.allowDirectEngine is
// true AND the bot asks for it: a test fallback, never a silent fallback when OpenCode is down.
const pickEngine = (bot) => (loadSettings().allowDirectEngine && bot.engine === 'direct') ? ENGINES.direct : ENGINES.opencode;

async function chat(thread, bot, userText, send, signal, interactive = true, resume = false) {
  const rootProblem = BOTSAPI.rootProblem(bot, thread, rootDir()); if (rootProblem) throw new Error(rootProblem);
  try { botRoot(bot); if (thread.ocDir) safeDir(thread.ocDir); } catch (e) { if (e.code === 'ROOT_REFUSED') throw new Error('Run refused: ' + e.message); throw e; } // the work folder is re-checked on its real path before every run (bots-api.js)
  const now = () => new Date().toISOString();
  if (!resume) thread.runs = (thread.runs || 0) + 1; const run = resume ? (thread.live && thread.live.run) || thread.runs : thread.runs; // resume: the run a restart cut off
  if (!resume) thread.messages.push({ role: 'user', content: userText, ts: now(), run });
  if (!resume && thread.title === 'New thread') thread.title = userText.slice(0, 48);
  saveThread(thread);
  const engine = pickEngine(bot);
  const re = runEvents(thread, run, send);
  re.state('running'); thread.live = { run, started: now() }; // cleared when the run ends; a restart that finds it re-attaches to the OpenCode session
  // memory: search Cognee for this message before the turn; fall back to the flat list only when the service is down
  const runBot = { ...bot }, recallMeta = {};
  // a bot pinned to one provider skips Cognee recall: Cognee answers with its own model (Ollama on lemonpepper)
  // bots on the habanero provider use memory: Cognee now extracts with the same home model
  const mh = (bot.provider && bot.provider !== 'habanero') ? { ok: false, error: `${bot.name} uses no memory service: it runs only on ${bot.provider}` } : await memory.health();
  if (mh.ok && !resume) {
    runBot._memStore = 'cognee';
    // shortcut: the turn waits at most 8s for memory; a slower lookup is dropped (the model answers without it) and shown as a chip. Upgrade: run the lookup in parallel and add it to the next turn.
    try { runBot._recall = await Promise.race([memory.recall(bot.id, userText, recallMeta), new Promise((_, no) => setTimeout(() => no(new Error('memory lookup took longer than 8s, skipped')), 8000))]); thread.recalled = { store: 'cognee', query: userText, answer: runBot._recall, used: recallMeta.used || [], dropped: recallMeta.dropped || 0 }; }
    catch (e) { thread.recalled = { store: 'cognee', error: e.message }; re.send('memory', { store: 'cognee', ok: false, error: e.message }); }
  } else if (!resume) {
    runBot._memStore = 'flat'; thread.recalled = { store: 'flat', ids: getMemory(bot.id).map(m => m.id) };
    re.send('memory', { store: 'flat', ok: false, error: mh.error });
  }
  if (mh.ok && !resume && !(thread.recalled && thread.recalled.error)) re.send('memory', { store: 'cognee', ok: true, recalled: runBot._recall || '', used: recallMeta.used || [], dropped: recallMeta.dropped || 0 });
  saveThread(thread);
  try { await engine.turn({ thread, bot: runBot, send: re.send, signal, interactive, resume }); }
  catch (e) { re.send('error', { message: String(e.message || e) }); }
  re.flush();
  await suggest(thread, bot, re.send, signal);
  delete thread.live; const final = signal.aborted ? 'stopped' : re.failed() ? 'failed' : 'finished';
  thread.state = final; thread.updated = now(); saveThread(thread);
  // the run log: one line per finished run (the Viewport counts 'finished' runs as items done)
  try { fs.appendFileSync(path.join(DATA, 'runs.jsonl'), JSON.stringify({ ts: new Date().toISOString(), thread: thread.id, run, bot: bot.id, engine: engine.name, state: final }) + '\n'); } catch {}
  re.state(final); RUNS.delete(thread.id);
  send('done', { aborted: signal.aborted, engine: engine.name, state: final });
}

// ---------- runs owned by the server (page-independent), the Main conversation, and re-attach after a restart ----------
// A run is started here and keeps going when no page watches it. `res` (optional) is the first page to watch; `resume` re-attaches to an
// OpenCode session a restart cut off.
function startRun(t, bot, message, res, resume = false) {
  const L = { ac: new AbortController(), buf: [], subs: new Set() }; LIVE.set(t.id, L);
  if (res) { L.subs.add(res); res.on('close', () => L.subs.delete(res)); }
  const send = (ev, d) => { const s = `event: ${ev}\ndata: ${JSON.stringify(d)}\n\n`; if (L.buf.length < 5000) L.buf.push(s); for (const r of L.subs) if (!r.writableEnded) r.write(s); };
  L.done = (async () => {
    try { await chat(t, bot, message, send, L.ac.signal, true, resume); } catch (e) { send('error', { message: String(e.message) }); }
    LIVE.delete(t.id); for (const r of L.subs) r.end();
    try { finishMain(t.id); } catch {}
  })();
  return L;
}
function resumeLive() { // boot: a thread file with `live` set was running when Studio stopped
  const dir = path.join(DATA, 'threads');
  for (const f of fs.readdirSync(dir)) {
    const t = readJson(path.join(dir, f)); if (!t || !t.live || LIVE.has(t.id)) continue;
    const bot = getBot(t.bot), engine = bot && pickEngine(bot);
    if (!bot || !engine || engine.name !== 'opencode' || !t.ocSession) { delete t.live; t.state = 'interrupted'; saveThread(t); try { finishMain(t.id); } catch {} continue; }
    startRun(t, bot, null, null, true);
  }
}
// Main: one conversation. Each message is routed to a bot, which runs it in its own thread; Main keeps the pick, the reason and a short result.
const mainFile = () => path.join(DATA, 'main.json');
const getMain = () => readJson(mainFile(), { entries: [] });
const saveMain = (m) => writeJson(mainFile(), m);
// shortcut: keyword rules, not a model. Inkling's decision_maker (shadow mode) logs its own suggestion for each thread beside this pick, so the
// two can be compared; it never chooses. Upgrade: switch the pick to Inkling when its agreement rate is good and the owner says so.
function routeMessage(text) {
  const bots = listBots().filter((b) => !/^(test|qa)-/i.test(b.id)), byId = (id) => bots.find((b) => b.id === id);
  const at = String(text).match(/^@([\w-]+)\s+([\s\S]+)/);
  if (at) { const b = bots.find((x) => x.id === at[1].toLowerCase() || String(x.name).toLowerCase() === at[1].toLowerCase()); if (b) return { bot: b.id, text: at[2], why: `you wrote @${at[1]}`, rule: 'mention' }; }
  const RULES = [
    ['scribe', /\b(write|draft|compose|document|doc|note|notes|page|diagram|checklist|essay|summari[sz]e|summary|artifact|html)\b/i, 'it asks for writing or a page'],
    ['builder', /\b(code|bug|fix|refactor|implement|function|script|create (a |the )?file|edit|rename|compile|commit|unit tests?)\b/i, 'it asks for a change to files or code'],
  ];
  for (const [id, re, why] of RULES) if (byId(id) && re.test(text)) return { bot: id, text, why, rule: id };
  const d = byId('habanero') || bots[0]; return { bot: d.id, text, why: 'a general request, so the default bot', rule: 'default' };
}
const INKLING_LOG = process.env.INKLING_LOG || 'F:\\Programming\\williams-home-library\\mac-studio\\shadow\\inkling-shadow.jsonl';
function inklingFor(threadId) { // the shadow worker's logged suggestion for this thread's first message, if it has run yet (read-only)
  try {
    const st = fs.statSync(INKLING_LOG), n = Math.min(st.size, 600000), fd = fs.openSync(INKLING_LOG, 'r'), b = Buffer.alloc(n); fs.readSync(fd, b, 0, n, st.size - n); fs.closeSync(fd);
    const id = `studio:${threadId}:0`; const ln = b.toString('utf8').split('\n').reverse().find((l) => l.includes(id)); if (!ln) return null;
    const j = JSON.parse(ln); return { bot: j.inkling && j.inkling.bot, reason: j.inkling && j.inkling.reason, agree: j.agree };
  } catch { return null; }
}
function finishMain(threadId) { // a routed run ended: store its short result
  const m = getMain(); let hit = false; const t = getThread(threadId);
  for (const e of m.entries) if (e.thread === threadId && (e.state === 'running' || e.state === 'waiting')) { hit = true; e.state = (t && t.state) || 'finished'; e.result = t ? lastReply(t, 320) : ''; e.changes = t && t.changes ? t.changes.length : 0; e.ended = new Date().toISOString(); }
  if (hit) saveMain(m);
}

// ---------- projects (favourites + git repos found under baseFolders) ----------
const favFile = () => path.join(DATA, 'favourites.json');
function scanGit(bases) {
  const found = [];
  const walk = (dir, depth) => {
    let ents; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    if (ents.some(e => e.name === '.git')) { found.push({ name: path.basename(dir), path: dir }); return; }
    if (depth <= 0) return;
    for (const e of ents) if (e.isDirectory() && !['node_modules', '.git', '.venv', '.browsers'].includes(e.name) && !e.name.startsWith('$')) walk(path.join(dir, e.name), depth - 1);
  };
  for (const b of bases) walk(b, 2); // shortcut: depth 2 under each base folder, raise if repos are nested deeper
  return found;
}

// ---------- schedule (real timer: runs a prompt on a bot every N minutes) ----------
const schedFile = () => path.join(DATA, 'schedule.json');
const getSched = () => readJson(schedFile(), []);
// returns the stored item after the run (with lastRun / lastThread), or { error }
async function runScheduled(item) {
  const bot = getBot(item.bot);
  if (!bot) { // bot deleted: pause the item so the timer stops retrying it every tick
    const all = getSched(); const it = all.find(x => x.id === item.id); if (it) { it.enabled = false; it.lastError = 'bot not found: ' + item.bot; writeJson(schedFile(), all); }
    return { error: 'bot not found: ' + item.bot };
  }
  const t = { id: rid(5), bot: bot.id, title: '⏰ ' + item.prompt.slice(0, 40), created: new Date().toISOString(), updated: new Date().toISOString(), messages: [], scheduled: item.id };
  saveThread(t);
  const all = getSched(); const it = all.find(x => x.id === item.id);
  if (it) { it.lastRun = new Date().toISOString(); it.lastThread = t.id; it.nextRun = new Date(Date.now() + it.everyMinutes * 60000).toISOString(); writeJson(schedFile(), all); }
  await chat(t, bot, item.prompt, () => {}, new AbortController().signal, false).catch(() => {});
  const fin = getSched().find(x => x.id === item.id);
  if (fin && fin.once) { const all2 = getSched(); all2.find(x => x.id === item.id).enabled = false; writeJson(schedFile(), all2); }
  const reply = (getThread(t.id).messages.filter(m => m.role === 'assistant' && m.content).pop() || {}).content || '(no reply)';
  notify('schedule', `Scheduled run finished (${bot.name}): ${reply.slice(0, 80)}`, { thread: t.id, bot: bot.id });
  // the item can be deleted while it runs; still report what this run did
  return getSched().find(x => x.id === item.id) || { ...item, lastRun: it ? it.lastRun : new Date().toISOString(), lastThread: t.id, deleted: true };
}
let schedBusy = false;
const schedTick = async () => {
  if (schedBusy) return; schedBusy = true;
  try { for (const it of getSched()) if (it.enabled && it.nextRun <= new Date().toISOString()) await runScheduled(it); } finally { schedBusy = false; }
};

// ---------- http ----------
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png' };
const body = (req) => new Promise((res, rej) => { const ct = String(req.headers['content-type'] || ''); if (Number(req.headers['content-length'] || 0) > 0 && !/^application\/json\b/i.test(ct)) { const e = new Error('content-type must be application/json'); e.status = 415; return rej(e); } let b = ''; req.on('data', c => { b += c; if (b.length > 5e6) rej(new Error('too big')); }); req.on('end', () => { try { res(b ? JSON.parse(b) : {}); } catch (e) { rej(e); } }); });
const J = (res, code, o) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };

async function handler(req, res) {
  const s = loadSettings();
  let url, p;
  try { url = new URL(req.url, 'http://x'); p = decodeURIComponent(url.pathname); } // a malformed %-escape is a 400 before any route or auth logic, never a crash
  catch { return J(res, 400, { error: 'bad URL' }); }
  // DNS-rebinding and cross-site request guard: Host must be this server, and a browser Origin on a write must be this server too.
  // Behind `tailscale serve` the Host is the tailnet name (STUDIO_TAILNET_HOST, set only then) and the browser Origin is https://<that name>.
  const TAILNET = String(process.env.STUDIO_TAILNET_HOST || '').trim().toLowerCase();
  const selfOrigin = (h) => (TAILNET && String(h || '').toLowerCase() === TAILNET ? 'https://' : 'http://') + h;
  const hostOk = (h) => { const port = req.socket.localPort; const okHosts = [`127.0.0.1:${port}`, `localhost:${port}`]; if (TAILNET) okHosts.push(TAILNET); if (s.host && !['127.0.0.1', 'localhost', '::1'].includes(s.host)) okHosts.push(`${s.host}:${port}`); return okHosts.includes(String(h || '').toLowerCase()); };
  if (!hostOk(req.headers.host)) return J(res, 403, { error: 'bad Host header' });
  if (req.method !== 'GET' && req.method !== 'HEAD' && req.headers.origin !== undefined && req.headers.origin !== selfOrigin(req.headers.host)) return J(res, 403, { error: 'cross-origin request refused' });
  // Studio key (kept in secrets\studio-key-<port> so restarts do not log the user out): every write to /api/* needs it, as the HttpOnly cookie studio_k (set by
  // GET /login?k=<key>) or the header x-studio-key. It lives in this process and in the secrets folder outside
  // the repo, never in OpenCode's environment, so an agent's shell cannot approve its own requests.
  // /mcp/<bot> takes a separate token that only OpenCode's MCP config holds.
  const cookieKey = (String(req.headers.cookie || '').match(/(?:^|;\s*)studio_k=([0-9a-f]+)/) || [])[1];
  const hasKey = safeEq(req.headers['x-studio-key'], STUDIO_KEY) || safeEq(cookieKey, STUDIO_KEY);
  if (p === '/login') {
    if (!safeEq(url.searchParams.get('k'), STUDIO_KEY)) return J(res, 403, { error: 'bad or missing key: use the login link start.ps1 printed' });
    res.writeHead(302, { 'set-cookie': `studio_k=${STUDIO_KEY}; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000${TAILNET && String(req.headers.host || '').toLowerCase() === TAILNET ? '; Secure' : ''}`, location: '/' }); return res.end();
  }
  if (p.startsWith('/mcp/')) { if (!safeEq((String(req.headers.authorization || '').match(/^Bearer (\S+)$/) || [])[1], MCP_TOKEN)) return J(res, 401, { error: 'MCP token required' }); }
  // every /api route needs the key (reads too: threads, approvals and settings are private); only /api/health is open
  else if (p.startsWith('/api/') && p !== '/api/health' && req.method !== 'OPTIONS' && !hasKey) return J(res, 401, { error: 'Studio key required: open the login link start.ps1 printed' });
  if (req.method === 'GET' && (p === '/' || p === '/index.html' || p === '/studio' || p === '/studio/') && !hasKey) {
    res.writeHead(401, { 'content-type': 'text/html; charset=utf-8' });
    return res.end(`<!doctype html><meta charset=utf-8><title>Studio</title><body style="font-family:system-ui;max-width:40em;margin:3em auto"><h1>Studio needs its login link</h1><p>Open the link that <code>start.ps1</code> printed. It is also in <code>%USERPROFILE%\\.studio\\secrets\\studio-login.url</code>. The key stays the same across restarts (file <code>studio-key-${KEYPORT}</code> in the same folder), and the login lasts a year in this browser.</p>`);
  }
  if (!['127.0.0.1', 'localhost', '::1'].includes(s.host) && s.lanPassword) {
    const a = (req.headers.authorization || '').split(' ')[1] || '';
    const pw = Buffer.from(a, 'base64').toString().split(':').slice(1).join(':');
    if (pw !== s.lanPassword) { res.writeHead(401, { 'www-authenticate': 'Basic realm="Studio"' }); return res.end('password required'); }
  }
  try {
    let m;
    if (p === '/api/settings') {
      if (req.method === 'PUT') { saveSettings(await body(req)); }
      return J(res, 200, loadSettings());
    }
    if (p === '/api/tools') { loadTools(); return J(res, 200, Object.values(TOOLS).map(t => ({ name: t.name, description: t.description, parameters: t.parameters }))); }
    if (p === '/api/models') {
      try { const r = await fetch(s.baseUrl.replace(/\/$/, '') + '/api/tags'); return J(res, 200, (await r.json()).models.map(x => x.name)); }
      catch (e) { return J(res, 200, []); }
    }
    if (p === '/api/health') {
      if (!hasKey) return J(res, 200, { status: 'ok' });   // public probe for monitors: no root path, model or service URLs
      // engine and memory status, so the UI can show what each run uses (and say clearly when a service is down)
      const ocUrl = (s.opencodeUrl || 'http://127.0.0.1:4400').replace(/\/$/, '');
      const [engine, mem] = await Promise.all([
        fetch(ocUrl + '/global/health', { headers: ocHeaders(), signal: AbortSignal.timeout(3000) }).then(r => { if (r.status === 401) throw new Error('OpenCode refused Studio\'s credential (401)'); return r.json(); }).then(j => ({ name: 'opencode', ok: !!j.healthy, version: j.version, url: ocUrl }))
          .catch(e => ({ name: 'opencode', ok: false, url: ocUrl, error: `OpenCode is down at ${ocUrl}: start it with start.ps1 (${e.message})` })),
        memory.health(),
      ]);
      if (s.allowDirectEngine) engine.directAllowed = true;
      if (engine.ok) { const miss = await liveFloor(); engine.floor = miss.length ? { ok: false, missing: miss } : { ok: true }; if (miss.length) { engine.ok = false; engine.error = 'OpenCode is running without the security floor: ' + miss.join('; '); } }
      try { const r = await fetch(s.baseUrl.replace(/\/$/, '') + '/api/tags'); const j = await r.json(); return J(res, 200, { ok: true, root: rootDir(), baseUrl: s.baseUrl, model: s.model, modelPresent: j.models.some(x => x.name === s.model || x.name === s.model + ':latest'), engine, memory: mem }); }
      catch (e) { return J(res, 200, { ok: false, baseUrl: s.baseUrl, model: s.model, error: e.message, engine, memory: mem }); }
    }
    if ((m = p.match(/^\/api\/approvals\/([^/]+)$/)) && req.method === 'POST') {
      const b = await body(req); const a = APPROVALS.get(m[1]); if (!a) return J(res, 404, { error: 'no pending approval' });
      if (!['once', 'always', 'reject'].includes(b.decision)) return J(res, 400, { error: 'decision must be once, always or reject' });
      a.resolve(b.decision); return J(res, 200, { ok: true });
    }
    if ((m = p.match(/^\/api\/threads\/([^/]+)\/steer$/)) && req.method === 'POST') {
      const b = await body(req); const live = RUNS.get(m[1]);
      if (!b.message || typeof b.message !== 'string') return J(res, 400, { error: 'message required' });
      if (!live) return J(res, 409, { error: 'no run is active on this thread; send a normal chat message instead' });
      const bot = getBot(live.thread.bot); const engine = pickEngine(bot || {});
      // direct engine re-reads thread.messages every model round, so the message lands at the next round;
      // opencode queues it on its session. shortcut: a direct run already in its last round ends without answering it.
      live.steer({ role: 'user', content: b.message, ts: new Date().toISOString(), run: live.run, steer: true });
      if (engine.steer) { try { await engine.steer({ thread: live.thread, bot, message: b.message }); } catch (e) { return J(res, 502, { error: String(e.message) }); } }
      live.send('steer', { thread: m[1], run: live.run, message: b.message });
      return J(res, 202, { ok: true, run: live.run, engine: engine.name, appliesAt: engine.steer ? 'queued on the OpenCode session' : 'next model round' });
    }
    // Studio's own tools for OpenCode, as an MCP server over plain JSON-RPC HTTP (one URL per bot: /mcp/<bot>).
    // shortcut: answers with plain JSON (no SSE stream, no sessions); enough for tools/list and tools/call.
    if ((m = p.match(/^\/mcp\/([^/]+)$/))) {
      if (req.method !== 'POST') { res.writeHead(405, { allow: 'POST' }); return res.end(); }
      const bot = getBot(m[1]); const rpc = await body(req);
      fs.appendFileSync(path.join(DATA, 'mcp-log.jsonl'), JSON.stringify({ ts: new Date().toISOString(), bot: m[1], method: rpc.method, params: rpc.params }) + '\n');
      const reply = (result) => J(res, 200, { jsonrpc: '2.0', id: rpc.id, result });
      if (!bot) return J(res, 200, { jsonrpc: '2.0', id: rpc.id, error: { code: -32602, message: 'no such bot ' + m[1] } });
      if (rpc.method === 'initialize') return reply({ protocolVersion: (rpc.params && rpc.params.protocolVersion) || '2025-03-26', capabilities: { tools: {} }, serverInfo: { name: 'studio-' + bot.id, version: '0.1.0' } });
      if (rpc.id === undefined) { res.writeHead(202); return res.end(); } // notifications
      if (rpc.method === 'ping') return reply({});
      const MCP_TOOLS = ['remember', 'save_artifact'];
      if (rpc.method === 'tools/list') return reply({ tools: MCP_TOOLS.map(n => ({ name: n, description: TOOLS[n].description, inputSchema: TOOLS[n].parameters })) });
      if (rpc.method === 'tools/call') {
        const n = rpc.params && rpc.params.name; if (!MCP_TOOLS.includes(n)) return reply({ isError: true, content: [{ type: 'text', text: 'unknown tool ' + n }] });
        const r = await runTool(n, (rpc.params && rpc.params.arguments) || {}, { ...bot, tools: MCP_TOOLS }, 'mcp');
        return reply({ isError: !r.ok, content: [{ type: 'text', text: JSON.stringify(r) }] });
      }
      return J(res, 200, { jsonrpc: '2.0', id: rpc.id, error: { code: -32601, message: 'method not found: ' + rpc.method } });
    }
    if (p === '/api/approvals' && req.method === 'GET') return J(res, 200, [...APPROVALS.values()].map(({ resolve, ...a }) => a));
    if ((m = p.match(/^\/api\/threads\/([^/]+)\/usage$/))) {
      const t = getThread(m[1]); if (!t) return J(res, 404, { error: 'no thread' });
      const u = t.usage || []; const sum = (k, rows) => rows.reduce((s, x) => s + (x[k] || 0), 0);
      const runs = [...new Set(u.map(x => x.run))].map(run => { const rows = u.filter(x => x.run === run); return { run, calls: rows.length, prompt: sum('prompt', rows), output: sum('output', rows), ms: sum('ms', rows) }; });
      return J(res, 200, { thread: t.id, calls: u.length, prompt: sum('prompt', u), output: sum('output', u), ms: sum('ms', u), runs, rows: u });
    }
    if (p === '/api/notifications') {
      if (req.method === 'POST') writeJson(notifFile(), readJson(notifFile(), []).map(n => ({ ...n, read: true })));
      return J(res, 200, readJson(notifFile(), []));
    }
    if (p === '/api/engines') return J(res, 200, s.allowDirectEngine ? ['opencode', 'direct'] : ['opencode']);
    if (p === '/api/search') {
      const q = (url.searchParams.get('q') || '').toLowerCase(); if (q.length < 2) return J(res, 200, []);
      const hits = [];
      for (const f of fs.readdirSync(path.join(DATA, 'threads'))) {
        const t = readJson(path.join(DATA, 'threads', f)); if (!t) continue;
        for (const msg of t.messages) {
          const c = String(msg.content || ''); const k = c.toLowerCase().indexOf(q);
          if (k >= 0 && msg.role !== 'tool') { hits.push({ thread: t.id, bot: t.bot, title: t.title, role: msg.role, snippet: c.slice(Math.max(0, k - 40), k + 80), ts: msg.ts }); break; }
        }
      }
      return J(res, 200, hits.slice(0, 50));
    }
    if (p === '/api/file') {
      const bot = getBot(url.searchParams.get('bot')); let root, f;
      try { root = botRoot(bot); } catch (e) { return J(res, e.code === 'ROOT_REFUSED' ? 403 : 500, { error: e.message }); }
      try { f = require('./tools/_safe').safe(root, url.searchParams.get('path') || ''); } catch (e) { return J(res, e.code === 'ENOENT' ? 404 : 403, { error: e.code === 'ENOENT' ? 'no such file' : String(e.message).slice(0, 200) }); }
      const rel = path.relative(fs.realpathSync.native(root), f);
      if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return J(res, 404, { error: 'no such file' });
      const buf = fs.readFileSync(f); if (buf.length > 400000) return J(res, 200, { path: rel, size: buf.length, content: buf.slice(0, 400000).toString('utf8'), truncated: true });
      return J(res, 200, { path: rel, size: buf.length, sha256: sha(buf), content: buf.toString('utf8') });
    }
    if (p === '/api/projects') {
      if (req.method === 'POST') { const b = await body(req); if (!b.path || !fs.existsSync(b.path)) return J(res, 400, { error: 'folder does not exist' });
        const f = readJson(favFile(), []); if (!f.some(x => x.path === b.path)) f.push({ name: b.name || path.basename(b.path), path: b.path }); writeJson(favFile(), f); }
      if (req.method === 'DELETE') writeJson(favFile(), readJson(favFile(), []).filter(x => x.path !== url.searchParams.get('path')));
      return J(res, 200, { favourites: readJson(favFile(), []), baseFolders: s.baseFolders, git: scanGit(s.baseFolders) });
    }
    if (p === '/api/schedule') {
      if (req.method === 'POST') { const b = await body(req); if (!getBot(b.bot) || !b.prompt) return J(res, 400, { error: 'bot and prompt required' });
        const all = getSched(); const mins = Math.max(1, Number(b.everyMinutes) || 60);
        all.push({ id: rid(3), bot: b.bot, prompt: b.prompt, everyMinutes: mins, once: !!b.once, enabled: true, nextRun: new Date(Date.now() + mins * 60000).toISOString(), lastRun: null, lastThread: null }); writeJson(schedFile(), all); }
      return J(res, 200, getSched());
    }
    if ((m = p.match(/^\/api\/schedule\/([^/]+)(\/run)?$/))) {
      const it = getSched().find(x => x.id === m[1]); if (!it) return J(res, 404, { error: 'no such item' });
      if (m[2] && req.method === 'POST') { const r = await runScheduled(it); return r.error ? J(res, 409, r) : J(res, 200, r); }
      if (req.method === 'DELETE') writeJson(schedFile(), getSched().filter(x => x.id !== m[1]));
      if (req.method === 'PUT') { const b = await body(req); const all = getSched(); Object.assign(all.find(x => x.id === m[1]), { enabled: !!b.enabled }); writeJson(schedFile(), all); }
      return J(res, 200, getSched());
    }
    if (await BOTSAPI.handle(p, req, url, res, J, body)) return; // Bots tab: overview, detail, tools, checked create/save (bots-api.js)
    if (p === '/api/bots' && req.method === 'GET') return J(res, 200, listBots());
    if (p === '/api/bots' && req.method === 'POST') {
      const b = await body(req); if (!b.name) return J(res, 400, { error: 'name required' });
      const id = slug(b.id || b.name); if (fs.existsSync(botFile(id))) return J(res, 409, { error: 'bot exists' });
      const { id: _i, ...rest } = b;
      writeJson(botFile(id), { emoji: '🤖', instructions: '', model: s.model, engine: 'opencode', tools: ['remember'], ...rest });
      return J(res, 201, getBot(id));
    }
    if ((m = p.match(/^\/api\/bots\/([^/]+)$/))) {
      const id = slug(m[1]);
      if (req.method === 'GET') return getBot(id) ? J(res, 200, getBot(id)) : J(res, 404, { error: 'no bot' });
      if (req.method === 'PUT') { if (!getBot(id)) return J(res, 404, { error: 'no bot' }); const { id: _i, ...rest } = await body(req); writeJson(botFile(id), rest); return J(res, 200, getBot(id)); }
      if (req.method === 'DELETE') { if (!getBot(id)) return J(res, 404, { error: 'no bot' }); fs.unlinkSync(botFile(id)); return J(res, 200, { ok: true }); }
    }
    if ((m = p.match(/^\/api\/memory\/([^/]+)$/))) {
      // Cognee when up (items mapped to {id, fact, ts, store}); the local flat list when the service is down
      const q = url.searchParams.get('id');
      if ((await memory.health()).ok) {
        try {
          if (req.method === 'DELETE') await memory.call('POST', '/v1/forget', { bot: memBot(m[1]), id: q });
          const l = await memory.call('GET', '/v1/list?bot=' + encodeURIComponent(memBot(m[1])));
          return J(res, 200, (l.items || []).map(x => ({ id: x.id, fact: x.text, ts: x.created, source: x.source, store: 'cognee' })));
        } catch (e) { return J(res, 502, { error: e.message, store: 'cognee' }); }
      }
      if (req.method === 'DELETE') writeJson(memFile(m[1]), getMemory(m[1]).filter(x => x.id !== q));
      return J(res, 200, getMemory(m[1]).map(x => ({ ...x, store: 'flat' })));
    }
    if (p === '/api/threads' && req.method === 'GET') return J(res, 200, listThreads(url.searchParams.get('bot')));
    if (p === '/api/threads' && req.method === 'POST') {
      const b = await body(req); if (!getBot(b.bot)) return J(res, 404, { error: 'no such bot' });
      const t = { id: rid(5), bot: b.bot, title: 'New thread', created: new Date().toISOString(), updated: new Date().toISOString(), messages: [] };
      saveThread(t); return J(res, 201, t);
    }
    if ((m = p.match(/^\/api\/threads\/([^/]+)$/))) {
      const t = getThread(m[1]); if (!t) return J(res, 404, { error: 'no thread' });
      if (req.method === 'DELETE') { fs.unlinkSync(tfile(m[1])); return J(res, 200, { ok: true }); }
      if (req.method === 'PUT') { const b = await body(req); if (b.model !== undefined) t.model = b.model || undefined; saveThread(t); return J(res, 200, t); }
      return J(res, 200, t);
    }
    if ((m = p.match(/^\/api\/threads\/([^/]+)\/chat$/)) && req.method === 'POST') {
      const t = getThread(m[1]); if (!t) return J(res, 404, { error: 'no thread' });
      const bot = getBot(t.bot); if (!bot) return J(res, 404, { error: 'bot deleted' });
      const b = await body(req); if (!b.message) return J(res, 400, { error: 'message required' });
      if (LIVE.has(t.id)) return J(res, 409, { error: 'a run is already active on this thread' });
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' });
      // the server owns the run: closing or reloading the page only detaches that page; Stop (POST .../stop) aborts it
      // shortcut: the replay buffer is in memory (5000 events per run), so a server restart ends a live run; upgrade: rebuild from the OpenCode session
      const L = startRun(t, bot, b.message, res); await L.done;
      return;
    }
    if (p === '/api/main' && req.method === 'GET') { // the Main conversation: newest last, with live state and Inkling's logged suggestion
      const m = getMain(); const out = m.entries.slice(-60).map((e) => {
        const live = LIVE.has(e.thread) ? ((RUNS.get(e.thread) || {}).state || 'running') : e.state;
        return { ...e, state: live, inkling: inklingFor(e.thread) };
      });
      return J(res, 200, { entries: out });
    }
    if (p === '/api/main/send' && req.method === 'POST') {
      const b = await body(req); const text = String(b.message || '').trim(); if (!text || text.length > 8000) return J(res, 400, { error: 'message required (up to 8000 characters)' });
      const r = routeMessage(text), bot = getBot(r.bot); if (!bot) return J(res, 404, { error: 'no bot to route to' });
      const t = { id: rid(5), bot: bot.id, title: 'New thread', created: new Date().toISOString(), updated: new Date().toISOString(), messages: [] }; saveThread(t);
      const e = { id: rid(4), ts: new Date().toISOString(), text, bot: bot.id, botName: bot.name, why: r.why, rule: r.rule, thread: t.id, state: 'running', result: '' };
      const m = getMain(); m.entries.push(e); saveMain(m);
      startRun(t, bot, r.text, null); // the same run machinery as a normal chat; no page needs to stay open
      return J(res, 202, e);
    }
    if ((m = p.match(/^\/api\/threads\/([^/]+)\/attach$/)) && req.method === 'GET') { // a page that (re)opens joins the live run: replay so far, then live
      const L = LIVE.get(m[1]); if (!L) return J(res, 404, { error: 'no live run on this thread' });
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' });
      for (const s of L.buf) res.write(s);
      L.subs.add(res); res.on('close', () => L.subs.delete(res)); return;
    }
    if ((m = p.match(/^\/api\/threads\/([^/]+)\/changes\/([^/]+)$/)) && req.method === 'POST') { // Keep or Undo one change card
      const t = getThread(m[1]); if (!t) return J(res, 404, { error: 'no thread' });
      const c = (t.changes || []).find((x) => x.id === m[2]); if (!c) return J(res, 404, { error: 'no such change' });
      const b = await body(req);
      if (b.action === 'keep') { c.state = 'kept'; saveThread(t); return J(res, 200, c); }
      if (b.action !== 'undo') return J(res, 400, { error: 'action must be keep or undo' });
      if (c.state === 'undone') return J(res, 409, { error: 'already undone' });
      if (!c.undoable) return J(res, 409, { error: 'this change is too big or not text, so Studio cannot undo it' });
      if (!undoPathOk(c.path, c.root)) return J(res, 403, { error: 'Undo refused: the file is outside the run folder or inside the security floor' });
      let u; try { u = JSON.parse(fs.readFileSync(undoFile(t.id, c.id), 'utf8')); } catch { return J(res, 410, { error: 'the saved old text is gone' }); }
      const now = snapFile(c.path);
      if (now.text !== u.after) return J(res, 409, { error: 'the file changed after this edit, so Undo would lose newer work. Nothing was changed.' });
      try { if (u.before == null) fs.unlinkSync(c.path); else fs.writeFileSync(c.path, u.before); } catch (e) { return J(res, 500, { error: 'Undo failed: ' + e.message }); }
      c.state = 'undone'; saveThread(t); return J(res, 200, c);
    }
    if ((m = p.match(/^\/api\/threads\/([^/]+)\/stop$/)) && req.method === 'POST') {
      const L = LIVE.get(m[1]); if (!L) return J(res, 404, { error: 'no live run on this thread' });
      L.ac.abort(); return J(res, 200, { ok: true });
    }
    // System tab: read-only probes of every service (system-probe.js); GPU lanes and queue come from the Viewport reader
    if (p === '/api/system/probe') { try { return J(res, 200, await SYSTEM.probe(VIEWPORT.snapshot())); } catch (e) { return J(res, 500, { error: String(e.message || e) }); } }
    // System docs: read-only. Only .md and .svg files under the docs root; anything that resolves outside it is a 404.
    if (p.startsWith('/api/docs/') && req.method === 'GET') {
      const DOCS = 'F:\\Programming\\williams-home-library\\docs\\system', f = path.resolve(DOCS, p.slice(10));
      if (!f.startsWith(DOCS + path.sep) || !/\.(md|svg)$/.test(f) || !fs.existsSync(f)) return J(res, 404, { error: 'no such doc' });
      res.writeHead(200, { 'content-type': f.endsWith('.svg') ? 'image/svg+xml' : 'text/plain; charset=utf-8', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'" });
      return res.end(fs.readFileSync(f));
    }
    if (p === '/api/viewport') return J(res, 200, VIEWPORT.snapshot());
    if (p === '/api/viewport/stream') return VIEWPORT.stream(req, res);
    if (p.startsWith('/api/viewport/history/')) return VIEWPORT.history(p, url, res, J);
    if (p === '/api/viewport/flows') return VIEWPORT.history('/flows', url, res, J);
    if (p === '/api/viewport/live') return VIEWPORT.history('/live', url, res, J);
    if (p === '/api/viewport/live/day') return VIEWPORT.history('/live/day', url, res, J);
    if (['/api/viewport/factory/status', '/api/viewport/factory/jobs', '/api/viewport/factory/output'].includes(p)) return VIEWPORT.history(p, url, res, J);
    if (p === '/api/factory/status' && req.method === 'GET') return J(res, 200, FACTORY_BELT.pub(await VIEWPORT.factoryTab()));   // same status; absolute paths shown relative to F:\Programming (repo-relative)
    if (p === '/api/factory/belt' && req.method === 'GET') return J(res, 200, { state: (await VIEWPORT.factoryTab()).state, ...FACTORY_BELT.belt({ stopped: (await VIEWPORT.factoryTab()).state !== 'running' }) });   // factory-belt.js: read-only records
    if (p === '/api/factory/floor' && req.method === 'GET') return J(res, 200, FACTORY_BELT.floor(url.searchParams.get('day')));
    if (p === '/api/factory/stories' && req.method === 'GET') return J(res, 200, FACTORY_BELT.stories());
    if (p === '/api/factory/packet' && req.method === 'GET') { const d = FACTORY_BELT.packetDoc(url.searchParams.get('id'), url.searchParams.get('name')); return J(res, d.code || 200, d); }
    if (p === '/api/factory/card' && req.method === 'GET') { const c = FACTORY_BELT.card(url.searchParams.get('id'), url.searchParams.get('root')); return J(res, c.code || 200, c); }
    // Start and Stop run Factory's own start.ps1 / stop.ps1; the page asks the user first, and the body must say which, so a stray POST does nothing
    // Every press is logged (data\factory-control.jsonl: time, which, result); bad or missing JSON is a 400, never a 500
    if ((p === '/api/factory/start' || p === '/api/factory/stop') && req.method === 'POST') { const which = p.endsWith('start') ? 'start' : 'stop';
      const log = (o) => { try { fs.appendFileSync(path.join(DATA, 'factory-control.jsonl'), JSON.stringify({ at: new Date().toISOString(), which, ...o }) + '\n'); } catch {} };
      // A cross-site page can send a "simple" request (text/plain, chunked, no content type). So: same-origin only, and JSON only, whatever the length.
      const sfs = req.headers['sec-fetch-site']; const org = req.headers.origin;
      if ((sfs !== undefined && sfs !== 'same-origin') || (org !== undefined && org !== selfOrigin(req.headers.host))) { log({ result: 'refused', why: 'not same-origin' }); return J(res, 403, { error: 'Factory controls accept same-origin requests only' }); }
      if (String(req.headers['content-type'] || '').trim().toLowerCase() !== 'application/json') { log({ result: 'refused', why: 'content-type' }); return J(res, 415, { error: 'content-type must be application/json' }); }
      let b; try { b = await body(req); } catch (e) { log({ result: 'refused', why: 'body is not JSON' }); return J(res, 400, { error: `send {"confirm":"${which}"} as JSON to ${which} Factory` }); }
      if (!b || typeof b !== 'object' || b.confirm !== which) { log({ result: 'refused', why: 'no confirm' }); return J(res, 400, { error: `send {"confirm":"${which}"} to ${which} Factory` }); }
      const r = await VIEWPORT.factoryControl(which); log({ result: r.ok ? 'ran' : 'script failed', script: r.ran, output: String(r.output || r.error || '').slice(0, 200) }); return J(res, 200, r); }
    if (p === '/api/artifacts') return J(res, 200, artifactApi.list());
    if ((m = p.match(/^\/api\/artifacts\/([^/]+)$/))) {
      const a = artifactApi.get(m[1]); if (!a) return J(res, 404, { error: 'no artifact' });
      if (req.method === 'DELETE') { fs.rmSync(adir(m[1]), { recursive: true }); return J(res, 200, { ok: true }); }
      return J(res, 200, a);
    }
    if ((m = p.match(/^\/api\/artifacts\/([^/]+)\/v\/(\d+)(\/raw|\/render)?$/))) {
      const a = artifactApi.get(m[1]); const c = a && artifactApi.content(m[1], m[2]);
      if (c == null) return J(res, 404, { error: 'no such version' });
      if (m[3] === '/render') {
        const pg = artifactPage(a, c);
        res.writeHead(200, { 'content-type': pg.type + '; charset=utf-8', 'content-security-policy': 'sandbox allow-scripts' });
        return res.end(pg.body);
      }
      if (m[3] === '/raw') { res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' }); return res.end(c); }
      return J(res, 200, { ...a.versions[Number(m[2]) - 1], content: c });
    }
    if ((m = p.match(/^\/api\/artifacts\/([^/]+)\/revert$/)) && req.method === 'POST') {
      const b = await body(req);
      try { return J(res, 200, artifactApi.revert(m[1], b.version)); } catch (e) { return J(res, 400, { error: e.message }); }
    }
    // direct tool run (used for negative-control checks and the UI's tool tester)
    if ((m = p.match(/^\/api\/tools\/([^/]+)\/run$/)) && req.method === 'POST') {
      const b = await body(req); return J(res, 200, await runTool(m[1], b.arguments, b.bot ? getBot(b.bot) : null, 'direct'));
    }
    if (p === '/vendor/mermaid.min.js') { res.writeHead(200, { 'content-type': 'text/javascript' }); return fs.createReadStream(path.join(HERE, 'node_modules/mermaid/dist/mermaid.min.js')).pipe(res); }
    if (p.startsWith('/api/')) return J(res, 404, { error: 'not found' });
    // root = the Studio app (it lands on the Viewport tab); /studio is the old address of the same app
    if (p === '/studio' || p === '/studio/') { res.writeHead(302, { location: '/' + (url.search || '') }); return res.end(); }
    const f = path.join(PUBLIC, p === '/' ? 'index.html' : p);
    if (!f.startsWith(PUBLIC) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'content-type': (MIME[path.extname(f)] || 'application/octet-stream') + '; charset=utf-8' });
    fs.createReadStream(f).pipe(res);
  } catch (e) { if (!res.headersSent) J(res, e.status || 500, { error: String(e.message) }); else res.end(); }
}

if (require.main === module) {
  const s = loadSettings();
  const host = process.env.STUDIO_HOST || s.host, port = Number(process.env.STUDIO_PORT || s.port);
  if (!['127.0.0.1', 'localhost', '::1'].includes(host) && !s.lanPassword) { console.error('Refusing to listen on ' + host + ' without lanPassword in settings.json'); process.exit(2); }
  const genMiss = floorMissing(require('./scripts/opencode-config.js').floorPermission());
  if (genMiss.length) { console.error('Refusing to start: the OpenCode config generator does not emit the security floor: ' + genMiss.join('; ')); process.exit(3); }
  setInterval(schedTick, 15000);
  http.createServer(handler).listen(port, host, () => {
  setTimeout(() => { try { resumeLive(); } catch (e) { console.error('resume failed', e.message); } }, 2500);
  VIEWPORT.start();
    // boot log: when each watched code file last changed, so a watch-mode restart can be traced to the file that caused it
    try { const w = ['server.js', 'viewport.js', ...['engines', 'scripts'].flatMap((d) => fs.readdirSync(path.join(HERE, d)).map((f) => d + '/' + f))];
      fs.mkdirSync(path.join(DATA, 'logs'), { recursive: true });
      fs.appendFileSync(path.join(DATA, 'logs', 'boot.jsonl'), JSON.stringify({ ts: new Date().toISOString(), pid: process.pid, files: Object.fromEntries(w.map((f) => { try { const s = fs.statSync(path.join(HERE, f)); return [f, [s.mtime.toISOString(), s.size]]; } catch { return [f, null]; } })) }) + '\n'); } catch {}
    // the per-boot key goes only to the secrets folder (outside the repo), never to stdout or logs
    fs.writeFileSync(secretFile(`studio-key-${port}`), STUDIO_KEY);
    fs.writeFileSync(secretFile(`studio-login-${port}.url`), `http://127.0.0.1:${port}/login?k=${STUDIO_KEY}\n`);
    console.log(`Studio listening on http://${host}:${port}  model=${s.model} ollama=${s.baseUrl} root=${rootDir()}  login link: ${secretFile(`studio-login-${port}.url`)}`);
  });
}
module.exports = { handler };
