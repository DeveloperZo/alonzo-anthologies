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
  root: 'workspace', // tool sandbox root, relative to studio\ unless absolute
  theme: 'dark', accent: '#2b7fff', baseFolders: ['F:\\Programming'], font: 'system-ui, Segoe UI, sans-serif', fontSize: 15,
  host: '127.0.0.1', port: 7800, lanPassword: '',
  maxToolRounds: 8,
};
const loadSettings = () => {
  let s = {};
  try { s = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8')); } catch {}
  return { ...DEFAULTS, ...s };
};
const saveSettings = (s) => fs.writeFileSync(SETTINGS_FILE, JSON.stringify({ ...loadSettings(), ...s }, null, 2));
const rootDir = () => {
  const r = process.env.STUDIO_ROOT || loadSettings().root;
  const p = path.resolve(HERE, r);
  fs.mkdirSync(p, { recursive: true });
  return p;
};

const botRoot = (bot) => { if (bot && bot.root && fs.existsSync(bot.root)) return path.resolve(bot.root); return rootDir(); };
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
const getMemory = (bot) => readJson(memFile(bot), []);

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
  artifacts: artifactApi, memory: { get: getMemory, file: memFile },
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
const listThreads = (bot) => fs.readdirSync(path.join(DATA, 'threads')).map(f => readJson(path.join(DATA, 'threads', f)))
  .filter(t => t && (!bot || t.bot === bot)).map(t => ({ id: t.id, bot: t.bot, title: t.title, created: t.created, updated: t.updated, n: t.messages.length }))
  .sort((a, b) => b.updated.localeCompare(a.updated));

// ---------- chat engine ----------
function systemPrompt(bot, s) {
  const mem = getMemory(bot.id);
  let p = bot.instructions || 'You are a helpful assistant.';
  p += `\n\nYour name is ${bot.name}. Work root for file and command tools: ${botRoot(bot)}. Paths are relative to it. Use tools when they help; do not claim you did something unless a tool result shows it.`;
  if (mem.length) p += '\n\nThings you remember (saved earlier with the remember tool):\n' + mem.map(m => `- ${m.fact}`).join('\n');
  return p;
}
const toolSpecs = (bot) => (bot.tools || []).filter(n => TOOLS[n]).map(n => ({
  type: 'function', function: { name: n, description: TOOLS[n].description, parameters: TOOLS[n].parameters || { type: 'object', properties: {} } },
}));

async function chat(thread, bot, userText, send, signal) {
  const s = loadSettings();
  const now = () => new Date().toISOString();
  thread.messages.push({ role: 'user', content: userText, ts: now() });
  if (thread.title === 'New thread') thread.title = userText.slice(0, 48);
  saveThread(thread);
  const model = bot.model || s.model;
  const logf = path.join(DATA, 'ollama-log.jsonl');
  let totals = { prompt: 0, completion: 0, ms: 0 };
  for (let round = 0; round < s.maxToolRounds; round++) {
    const msgs = [{ role: 'system', content: systemPrompt(bot, s) }].concat(thread.messages.map(m => {
      const o = { role: m.role, content: m.content || '' };
      if (m.tool_calls) o.tool_calls = m.tool_calls;
      if (m.tool_name) o.tool_name = m.tool_name;
      return o;
    }));
    const body = { model, messages: msgs, stream: true, think: !!s.think, options: bot.options || {} };
    const tools = toolSpecs(bot); if (tools.length) body.tools = tools;
    let content = '', calls = [], final = null;
    let r;
    try {
      r = await fetch(s.baseUrl.replace(/\/$/, '') + '/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal });
    } catch (e) { if (signal.aborted) break; send('error', { message: 'cannot reach model at ' + s.baseUrl + ': ' + e.message }); break; }
    if (!r.ok) { send('error', { message: `model server ${r.status}: ${(await r.text()).slice(0, 300)}` }); break; }
    try {
      const dec = new TextDecoder(); let buf = '';
      for await (const chunk of r.body) {
        buf += dec.decode(chunk, { stream: true });
        let i;
        while ((i = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
          if (!line) continue;
          const j = JSON.parse(line);
          if (j.error) { send('error', { message: j.error }); throw new Error(j.error); }
          const m = j.message || {};
          if (m.content) { content += m.content; send('delta', { text: m.content }); }
          if (m.tool_calls) calls.push(...m.tool_calls);
          if (j.done) final = j;
        }
      }
    } catch (e) { if (!signal.aborted && !/./.test('')) send('error', { message: String(e.message) }); if (signal.aborted) break; }
    if (final) {
      const u = { model: final.model, prompt_eval_count: final.prompt_eval_count, eval_count: final.eval_count, total_duration: final.total_duration,
        load_duration: final.load_duration, prompt_eval_duration: final.prompt_eval_duration, eval_duration: final.eval_duration, done_reason: final.done_reason };
      fs.appendFileSync(logf, JSON.stringify({ ts: now(), thread: thread.id, round, ...u }) + '\n');
      totals.prompt += u.prompt_eval_count || 0; totals.completion += u.eval_count || 0; totals.ms += (u.total_duration || 0) / 1e6;
      send('usage', u);
    }
    const am = { role: 'assistant', content, ts: now(), model: final && final.model };
    if (calls.length) am.tool_calls = calls.map(c => ({ function: { name: c.function.name, arguments: c.function.arguments } }));
    if (content || calls.length) thread.messages.push(am);
    thread.updated = now(); saveThread(thread);
    if (!calls.length || signal.aborted) break;
    for (const c of am.tool_calls) {
      const { name, arguments: args } = c.function;
      send('tool_call', { name, arguments: args });
      const res = await runTool(name, args, bot, thread.id);
      send('tool_result', { name, result: res });
      thread.messages.push({ role: 'tool', tool_name: name, content: JSON.stringify(res), ts: now() });
      if (name === 'save_artifact' && res.ok) send('artifact', { id: res.id, version: res.version });
    }
    saveThread(thread);
  }
  thread.updated = now(); saveThread(thread);
  send('done', { totals, aborted: signal.aborted });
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
async function runScheduled(item) {
  const bot = getBot(item.bot); if (!bot) return;
  const t = { id: rid(5), bot: bot.id, title: '⏰ ' + item.prompt.slice(0, 40), created: new Date().toISOString(), updated: new Date().toISOString(), messages: [], scheduled: item.id };
  saveThread(t);
  const all = getSched(); const it = all.find(x => x.id === item.id);
  if (it) { it.lastRun = new Date().toISOString(); it.lastThread = t.id; it.nextRun = new Date(Date.now() + it.everyMinutes * 60000).toISOString(); writeJson(schedFile(), all); }
  await chat(t, bot, item.prompt, () => {}, new AbortController().signal).catch(() => {});
}
let schedBusy = false;
const schedTick = async () => {
  if (schedBusy) return; schedBusy = true;
  try { for (const it of getSched()) if (it.enabled && it.nextRun <= new Date().toISOString()) await runScheduled(it); } finally { schedBusy = false; }
};

// ---------- http ----------
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png' };
const body = (req) => new Promise((res, rej) => { let b = ''; req.on('data', c => { b += c; if (b.length > 5e6) rej(new Error('too big')); }); req.on('end', () => { try { res(b ? JSON.parse(b) : {}); } catch (e) { rej(e); } }); });
const J = (res, code, o) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };

async function handler(req, res) {
  const s = loadSettings();
  const url = new URL(req.url, 'http://x');
  const p = decodeURIComponent(url.pathname);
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
      try { const r = await fetch(s.baseUrl.replace(/\/$/, '') + '/api/tags'); const j = await r.json(); return J(res, 200, { ok: true, root: rootDir(), baseUrl: s.baseUrl, model: s.model, modelPresent: j.models.some(x => x.name === s.model || x.name === s.model + ':latest') }); }
      catch (e) { return J(res, 200, { ok: false, baseUrl: s.baseUrl, model: s.model, error: e.message }); }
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
        all.push({ id: rid(3), bot: b.bot, prompt: b.prompt, everyMinutes: mins, enabled: true, nextRun: new Date(Date.now() + mins * 60000).toISOString(), lastRun: null, lastThread: null }); writeJson(schedFile(), all); }
      return J(res, 200, getSched());
    }
    if ((m = p.match(/^\/api\/schedule\/([^/]+)(\/run)?$/))) {
      const it = getSched().find(x => x.id === m[1]); if (!it) return J(res, 404, { error: 'no such item' });
      if (m[2] && req.method === 'POST') { await runScheduled(it); return J(res, 200, getSched().find(x => x.id === m[1])); }
      if (req.method === 'DELETE') writeJson(schedFile(), getSched().filter(x => x.id !== m[1]));
      if (req.method === 'PUT') { const b = await body(req); const all = getSched(); Object.assign(all.find(x => x.id === m[1]), { enabled: !!b.enabled }); writeJson(schedFile(), all); }
      return J(res, 200, getSched());
    }
    if (p === '/api/bots' && req.method === 'GET') return J(res, 200, listBots());
    if (p === '/api/bots' && req.method === 'POST') {
      const b = await body(req); if (!b.name) return J(res, 400, { error: 'name required' });
      const id = slug(b.id || b.name); if (fs.existsSync(botFile(id))) return J(res, 409, { error: 'bot exists' });
      const { id: _i, ...rest } = b;
      writeJson(botFile(id), { emoji: '🤖', instructions: '', model: s.model, tools: ['remember'], ...rest });
      return J(res, 201, getBot(id));
    }
    if ((m = p.match(/^\/api\/bots\/([^/]+)$/))) {
      const id = slug(m[1]);
      if (req.method === 'GET') return getBot(id) ? J(res, 200, getBot(id)) : J(res, 404, { error: 'no bot' });
      if (req.method === 'PUT') { if (!getBot(id)) return J(res, 404, { error: 'no bot' }); const { id: _i, ...rest } = await body(req); writeJson(botFile(id), rest); return J(res, 200, getBot(id)); }
      if (req.method === 'DELETE') { if (!getBot(id)) return J(res, 404, { error: 'no bot' }); fs.unlinkSync(botFile(id)); return J(res, 200, { ok: true }); }
    }
    if ((m = p.match(/^\/api\/memory\/([^/]+)$/))) {
      if (req.method === 'DELETE') { const q = url.searchParams.get('id'); writeJson(memFile(m[1]), getMemory(m[1]).filter(x => x.id !== q)); }
      return J(res, 200, getMemory(m[1]));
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
      return J(res, 200, t);
    }
    if ((m = p.match(/^\/api\/threads\/([^/]+)\/chat$/)) && req.method === 'POST') {
      const t = getThread(m[1]); if (!t) return J(res, 404, { error: 'no thread' });
      const bot = getBot(t.bot); if (!bot) return J(res, 404, { error: 'bot deleted' });
      const b = await body(req); if (!b.message) return J(res, 400, { error: 'message required' });
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' });
      const ac = new AbortController();
      res.on('close', () => ac.abort());
      const send = (ev, d) => { if (!res.writableEnded) res.write(`event: ${ev}\ndata: ${JSON.stringify(d)}\n\n`); };
      await chat(t, bot, b.message, send, ac.signal).catch(e => send('error', { message: String(e.message) }));
      return res.end();
    }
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
    const f = path.join(PUBLIC, p === '/' ? 'index.html' : p);
    if (!f.startsWith(PUBLIC) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'content-type': (MIME[path.extname(f)] || 'application/octet-stream') + '; charset=utf-8' });
    fs.createReadStream(f).pipe(res);
  } catch (e) { if (!res.headersSent) J(res, 500, { error: String(e.message) }); else res.end(); }
}

if (require.main === module) {
  const s = loadSettings();
  const host = process.env.STUDIO_HOST || s.host, port = Number(process.env.STUDIO_PORT || s.port);
  if (!['127.0.0.1', 'localhost', '::1'].includes(host) && !s.lanPassword) { console.error('Refusing to listen on ' + host + ' without lanPassword in settings.json'); process.exit(2); }
  setInterval(schedTick, 15000);
  http.createServer(handler).listen(port, host, () => console.log(`Studio listening on http://${host}:${port}  model=${s.model} ollama=${s.baseUrl} root=${rootDir()}`));
}
module.exports = { handler };
