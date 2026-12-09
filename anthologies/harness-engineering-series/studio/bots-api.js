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
  const FIELDS = ['fixture', 'name', 'emoji', 'purpose', 'model', 'engine', 'provider', 'tools', 'options', 'instructions', 'root', 'examples'];
  const TRY = 'zz-try-'; // scratch copies the editor talks to so the preview can use unsaved edits; never listed, removed on close and at start
  const HIST = path.join(DATA, 'bot-history'), histFile = (id) => path.join(HIST, slug(id) + '.json');
  const snap = (b) => ({ name: b.name, purpose: b.purpose, instructions: b.instructions, tools: b.tools, model: b.model, options: b.options, examples: b.examples });
  const TRY_IDLE_MS = 5 * 60 * 1000;
  const dropTryThreads = (only) => { const td = path.join(DATA, 'threads'); for (const x of fs.existsSync(td) ? fs.readdirSync(td) : []) { const t = readJson(path.join(td, x)); if (t && String(t.bot).startsWith(TRY) && (!only || t.bot === only)) try { fs.unlinkSync(path.join(td, x)); } catch {} } };
  try { for (const x of fs.readdirSync(BOTS_DIR)) { const p = path.join(BOTS_DIR, x); if (x.startsWith(TRY) && Date.now() - fs.statSync(p).mtimeMs > TRY_IDLE_MS) { fs.unlinkSync(p); dropTryThreads(x.slice(0, -5)); } } } catch {}
  const sweepTry = () => { try { for (const x of fs.readdirSync(BOTS_DIR)) { const p = path.join(BOTS_DIR, x); if (x.startsWith(TRY) && Date.now() - fs.statSync(p).mtimeMs > TRY_IDLE_MS) { fs.unlinkSync(p); dropTryThreads(x.slice(0, -5)); } } } catch {} };
  const sweepTimer = setInterval(sweepTry, 60 * 1000); if (sweepTimer.unref) sweepTimer.unref();
  // starter bots: one click makes a working bot. Plain words only; tools are checked by clean() like any other save.
  const TEMPLATES = [
    { id: 'repo', name: 'Repo summariser', emoji: '\u{1F5C2}\uFE0F', purpose: 'Reads a code folder and tells you what it is, in plain words.', tools: ['read_file', 'list_dir', 'save_artifact'],
      instructions: 'You summarise code folders for a busy owner. Look at the folder first, then open the most telling files (readme, config, entry points). Say what the project is, how it is laid out, and what looks unfinished. Keep it under 200 words unless asked for more. When asked for a report, save it as a document.', examples: ['Summarise this repo in five lines.', 'What looks unfinished here?', 'List the main folders and what each is for.'] },
    { id: 'reader', name: 'Reader', emoji: '\u{1F4D6}', purpose: 'Answers questions about files in a folder. Reads only.', tools: ['read_file', 'list_dir'],
      instructions: 'You answer questions about the files in your work folder. Look before you answer. Quote the file you used. Keep replies short. You cannot change anything.', examples: ['What is in this folder?', 'Where is the config set?', 'Find the file that handles login.'] },
    { id: 'writer', name: 'Writer', emoji: '\u270D\uFE0F', purpose: 'Writes docs and notes and saves them as pages.', tools: ['read_file', 'list_dir', 'save_artifact'],
      instructions: 'You write clear, short documents. When asked for a document, page or diagram, save it with your save tool instead of pasting it into chat. Ask one question if the goal is unclear.', examples: ['Write a one-page plan for a garden shed.', 'Turn these notes into a tidy page.'] },
    { id: 'coder', name: 'Coder', emoji: '\u{1F6E0}\uFE0F', purpose: 'Edits files and runs commands. Asks you first.', tools: ['read_file', 'list_dir', 'write_file', 'run_command'],
      instructions: 'You are a careful coding assistant. Look before you write. Make small changes, then check them. Keep replies short. Say what you changed.', examples: ['Add a README line about how to run tests.', 'Run the tests and tell me what fails.'] },
    { id: 'notes', name: 'Note keeper', emoji: '\u{1F4DD}', purpose: 'Remembers things you tell it and brings them back.', tools: ['remember', 'save_artifact'],
      instructions: 'You keep notes for the owner. When told a fact worth keeping, save it with your memory tool and say what you saved. When asked, bring back what you know. Keep replies to a few lines.', examples: ['Remember that the router password is in the blue folder.', 'What do you know about my router?'] },
    { id: 'talk', name: 'Plain talker', emoji: '\u{1F4AC}', purpose: 'Just talks. No tools, nothing it can change.', tools: [],
      instructions: 'You are a friendly, plain-spoken assistant. Answer briefly and clearly. If you do not know, say so.', examples: ['Explain DNS like I am ten.', 'Give me three names for a project about bees.'] },
  ];
  async function draftBot(description, current, change) {
    const s = loadSettings(), base = String(s.habaneroUrl || '').replace(/\/$/, ''); if (!base) throw new Error('no home model address in Settings (habaneroUrl)');
    let key = ''; try { key = fs.readFileSync(path.join(SECRETS, s.habaneroKeyFile || 'habanero-meter-studio-key'), 'utf8').trim(); } catch { throw new Error('home model key file is missing'); }
    const known = Object.keys(TOOLS).join(', ');
    const ex = TEMPLATES.slice(0, 2).map((t) => JSON.stringify({ name: t.name, emoji: t.emoji, purpose: t.purpose, instructions: t.instructions, tools: t.tools, examples: t.examples })).join('\n');
    const sys = 'Two good examples of the style wanted (plain, short, second person):\n' + ex + '\nYou design small assistant bots. Pick a fitting emoji and a short, human name (never a verb phrase). Reply with ONLY one JSON object, no prose, with keys: name (2 to 3 words), emoji (one emoji), purpose (one plain line, at most 110 characters), instructions (3 to 6 plain sentences in second person, never name any tool), tools (array chosen only from: ' + known + '; use the fewest that are needed; [] if none), examples (array of 3 short test prompts a user could type).';
    const r = await fetch(base + '/chat/completions', { method: 'POST', headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' }, body: JSON.stringify({ model: s.model || 'habaneropowder', temperature: 0.3, max_tokens: 2500, stream: false, chat_template_kwargs: { enable_thinking: false }, messages: [{ role: 'system', content: sys }, { role: 'user', content: current && change ? 'Current draft:\n' + JSON.stringify(current).slice(0, 4000) + '\nWhat it was for: ' + String(description).slice(0, 300) + '\nChange to make: ' + String(change).slice(0, 300) + '\nReturn the full updated JSON.' : String(description).slice(0, 600) }] }), signal: AbortSignal.timeout(120000) });
    if (!r.ok) throw new Error('home model answered ' + r.status);
    const txt = (((await r.json()).choices || [{}])[0].message || {}).content || '';
    const m = txt.replace(/<think>[\s\S]*?<\/think>/g, '').match(/\{[\s\S]*\}/); if (!m) throw new Error('the model did not return a draft');
    let j; try { j = JSON.parse(m[0]); } catch { throw new Error('the model returned a draft that could not be read'); }
    const KN = new Set(Object.keys(TOOLS)); const tools = (Array.isArray(j.tools) ? j.tools : []).filter((t) => typeof t === 'string' && KN.has(t));
    return { name: String(j.name || '').slice(0, 40), emoji: String(j.emoji || '').slice(0, 4), purpose: String(j.purpose || '').slice(0, 160), instructions: String(j.instructions || '').slice(0, 8000), tools, examples: (Array.isArray(j.examples) ? j.examples : []).filter((x) => typeof x === 'string').map((x) => x.slice(0, 200)).slice(0, 6) };
  }
  const dayKey = (ts) => { const d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const lastDays = (n) => Array.from({ length: n }, (_, i) => dayKey(Date.now() - (n - 1 - i) * 86400000));
  const routeOf = (b) => (b.provider === 'habanero' || HOME_MODEL.test(b.model || '')) ? 'home' : 'frontier';
  const purposeOf = (b) => b.purpose || String(b.instructions || '').replace(/^You are [^.]*?[,.]\s*(an? )?/i, '').split(/(?<=[.!?])\s/)[0].slice(0, 120) || 'No purpose written yet.';

  const TESTF = path.join(DATA, 'test-threads.json'), testIds = () => (readJson(TESTF, { ids: {} }).ids) || {};
  let FX = { t: 0, s: new Set() }; const fixtures = () => { if (Date.now() - FX.t > 2000) FX = { t: Date.now(), s: new Set(listBots().filter((b) => b.fixture).map((b) => b.id)) }; return FX.s; };
  const isTestThread = (t, ids) => !!ids[t.id] || /^(qa-|zz-|test-)/i.test(String(t.bot)) || fixtures().has(t.bot);
  const threads = () => { const d = path.join(DATA, 'threads'); return fs.existsSync(d) ? fs.readdirSync(d).map((f) => readJson(path.join(d, f))).filter((t) => t && t.id && t.bot) : []; };
  const live = (t) => RUNS.get(t.id);

  function usageFor(botThreads, days) {
    const by = Object.fromEntries(days.map((d) => [d, { day: d, calls: 0, prompt: 0, output: 0, ms: 0 }]));
    for (const t of botThreads) for (const u of t.usage || []) { const r = by[dayKey(u.ts)]; if (r) { r.calls++; r.prompt += u.prompt || 0; r.output += u.output || 0; r.ms += u.ms || 0; } }
    return days.map((d) => by[d]);
  }
  const costOf = (route, tokens) => route === 'home' ? { usd: 0, note: 'home model: no metered cost' } : { usd: null, note: tokens ? 'no price source for this model' : 'no data yet' };

  function tidyText(c) { let t = String(c).replace(/^\s*(?:\d+[.)]|[-*•])\s+/, '').split(/\s+(?:\d+[.)]|[-*•])\s+/)[0].replace(/[#*`>_]/g, '').replace(/\s+/g, ' ').trim(); if (t.length <= 120) return t; const cut = t.slice(0, 120), sp = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? '), cut.lastIndexOf('! ')); return (sp > 50 ? cut.slice(0, sp + 1) : cut.slice(0, cut.lastIndexOf(' ')) + '…'); }
  const tidy = tidyText;
  function overview(withTests) {
    const ids = testIds(), raw = threads(), all = withTests ? raw : raw.filter((t) => !isTestThread(t, ids)), days = lastDays(7), today = days[6], bots = listBots();
    return bots.filter((b) => !b.id.startsWith(TRY)).map((b) => {
      const testRuns7 = withTests ? 0 : raw.filter((t) => t.bot === b.id && isTestThread(t, ids) && Date.parse(t.updated) >= Date.now() - 7 * 86400000).length;
      const mine = all.filter((t) => t.bot === b.id).sort((a, c) => String(c.updated).localeCompare(String(a.updated)));
      const u = usageFor(mine, days), route = routeOf(b);
      const running = mine.find((t) => live(t) && ['running', 'waiting'].includes(live(t).state));
      const last = mine[0];
      const tidy = tidyText; const _unused = (c) => { let t = String(c).replace(/^\s*(?:\d+[.)]|[-*•])\s+/, '').split(/\s+(?:\d+[.)]|[-*•])\s+/)[0].split(/\s+(?:\d+[.)]|[-*•])\s+/)[0].replace(/[#*`>_]/g, '').replace(/\s+/g, ' ').trim(); if (t.length <= 120) return t; const cut = t.slice(0, 120), sp = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? '), cut.lastIndexOf('! ')); return (sp > 50 ? cut.slice(0, sp + 1) : cut.slice(0, cut.lastIndexOf(' ')) + '…'); };
      const asked = (() => { for (const t of mine.slice(0, 4)) { const m = [...(t.messages || [])].reverse().find((x) => x.role === 'user' && !x.steer && String(x.content || '').trim().length >= 4); if (m) return tidy(m.content).replace(/\S*[\\/]\S+/g, 'a file').replace(/\b20\d\d-\d\d-\d\dT[\d:.\-Z]+/g, '').trim(); } return ''; })();
      const said = (() => { for (const t of mine.slice(0, 3)) { const m = [...(t.messages || [])].reverse().find((x) => x.role === 'assistant' && String(x.content || '').trim().length >= 12); if (m) return tidy(m.content); } return ''; })();
      const tk = u[6].prompt + u[6].output;
      return { id: b.id, name: b.name, emoji: b.emoji, purpose: purposeOf(b), model: b.model || loadSettings().model, route, provider: b.provider || null, engine: b.engine || 'opencode',
        tools: b.tools || [], status: running ? live(running).state : 'idle', activeThread: running ? running.id : null,
        last: last ? { thread: last.id, title: last.title, at: last.updated, state: last.state || 'idle' } : null,
        lastSaid: said, lastAsked: asked, testRuns7, fixture: !!b.fixture, lastGood: (() => { for (const t of mine) { if (t.state !== 'finished') continue; const m = [...(t.messages || [])].reverse().find((x) => x.role === 'assistant' && String(x.content || '').trim().length >= 12); if (m) return { thread: t.id, at: t.updated, said: tidy(m.content), asked: tidy(((t.messages || []).find((x) => x.role === 'user') || {}).content || '') }; } return null; })(), examples: (b.examples || []).slice(0, 3),
        recent: mine.filter((t) => ['finished', 'failed', 'stopped', 'interrupted'].includes(t.state)).slice(0, 12).reverse().map((t) => t.state === 'interrupted' ? 'stopped' : t.state),
        lastFailure: (() => { const t = mine.find((x) => x.state === 'failed'); if (!t) return null; const e = (t.errors || [])[(t.errors || []).length - 1]; let why = e ? String(e.message || '') : ''; try { const j = JSON.parse(why.replace(/^OpenCode:\s*/, '')); why = (j.data && j.data.message) || j.message || why; } catch { const m = why.match(/"message"\s*:\s*"([^"]+)"/); if (m) why = m[1]; } why = why.replace(/^OpenCode:\s*/, '').replace(/\s+/g, ' ').trim().slice(0, 160); return { thread: t.id, title: t.title, at: t.updated, reason: why || 'No error was recorded; the run ended without an answer.' }; })(), week7: (() => { const since = Date.now() - 7 * 86400000, w = mine.filter((t) => Date.parse(t.updated) >= since); return { finished: w.filter((t) => t.state === 'finished').length, failed: w.filter((t) => t.state === 'failed').length, stopped: w.filter((t) => ['stopped', 'interrupted'].includes(t.state)).length }; })(), root: b.root || null, threads: mine.length, runs: mine.reduce((s, t) => s + (t.runs || 0), 0),
        today: { calls: u[6].calls, prompt: u[6].prompt, output: u[6].output, tokens: tk, cost: costOf(route, tk) },
        week: u.map((x) => ({ day: x.day, tokens: x.prompt + x.output })), today_day: today };
    });
  }

  function detail(id, withTests) {
    const b = getBot(id); if (!b) return null; const ids = testIds();
    const mine = threads().filter((t) => t.bot === id && (withTests || !isTestThread(t, ids))).sort((a, c) => String(c.updated).localeCompare(String(a.updated)));
    const runs = [];
    for (const t of mine) {
      const byRun = {}; for (const u of t.usage || []) { const r = byRun[u.run] = byRun[u.run] || { prompt: 0, output: 0, ms: 0, ts: u.ts, model: u.model }; r.prompt += u.prompt || 0; r.output += u.output || 0; r.ms += u.ms || 0; r.ts = u.ts; }
      for (const [run, r] of Object.entries(byRun)) runs.push({ thread: t.id, title: t.title, said: (() => { const m = [...(t.messages || [])].reverse().find((x) => x.role === 'assistant' && (x.run === undefined || x.run === Number(run)) && String(x.content || '').trim().length >= 4); return m ? tidy(m.content) : ''; })(), err: (() => { const e = (t.errors || []).filter((x) => x.run === undefined || x.run === Number(run)).pop(); return e ? String(e.message || '').slice(0, 300) : ''; })(), ask: String(((t.messages || []).filter((m) => m.role === 'user' && !m.steer)[Number(run) - 1] || (t.messages || []).find((m) => m.role === 'user') || {}).content || '').replace(/\s+/g, ' ').trim().slice(0, 160), run: Number(run), at: r.ts, tokens: r.prompt + r.output, prompt: r.prompt, output: r.output, ms: r.ms, model: r.model, state: Number(run) === t.runs ? (t.state || 'idle') : 'finished' });
    }
    runs.sort((a, c) => String(c.at).localeCompare(String(a.at)));
    const outputs = (artifactApi.list() || []).filter((a) => (a.versions || []).some((v) => v.by === id || v.by === b.name)).map((a) => ({ id: a.id, title: a.title, type: a.type, current: a.current, updated: a.updated }));
    const files = [];
    for (const t of mine) for (const m of t.messages || []) if (m.role === 'tool' && m.tool_name === 'write_file') { try { const j = JSON.parse(m.content); if (j.ok && j.path) files.push({ path: j.path, thread: t.id, at: m.ts, bytes: j.bytes }); } catch {} }
    return { ...overview(withTests).find((x) => x.id === id), bot: b,
      threadList: mine.slice(0, 40).map((t) => ({ id: t.id, title: t.title, updated: t.updated, state: live(t) ? live(t).state : (t.state || 'idle'), n: (t.messages || []).length, runs: t.runs || 0 })),
      runList: runs.slice(0, 40), outputs, files: files.slice(-20).reverse(), usage: usageFor(mine, lastDays(14)) };
  }

  function toolList() {
    loadTools(); const s = loadSettings();
    return Object.values(TOOLS).map((t) => ({ name: t.name, description: t.description, can: KINDS[t.name] || 'custom tool', asks: ((s.approvals || {})[t.name] || t.approval || 'auto') === 'ask' }));
  }

  // The work-folder rule, in one place. It looks at the REAL path (junctions and symlinks followed): inside a base folder, and not
  // inside, equal to or around Studio, the harness, memory or the secrets folder. Used on save and again before every run.
  function checkRoot(root, s, asDefault) {
    const r = path.resolve(root); const inside = (a, b) => { const x = path.relative(b, a); return x === '' || (!x.startsWith('..') && !path.isAbsolute(x)); };
    const real = (x) => { try { return fs.realpathSync.native(x); } catch { return path.resolve(x); } };
    if (!fs.existsSync(r) || !fs.statSync(r).isDirectory()) return { error: 'work folder does not exist' };
    const R = real(r);
    if (!(s.baseFolders || []).some((f) => inside(R, real(f)))) return { error: 'work folder must be inside one of the base folders in Settings (checked after following links)' };
    const floors = FLOOR_DIRS.flatMap((f) => [path.resolve(f), real(f)]);
    if (floors.some((f) => inside(R, f) || inside(r, f) || (!asDefault && (inside(f, R) || inside(f, r))))) return { error: 'work folder may not be, contain or sit inside Studio, the harness, memory or the secrets folder (checked after following links)' };
    return { real: R };
  }
  // THE function for a bot's work folder. Returns its real path when it is allowed right now, otherwise throws an error with
  // code ROOT_REFUSED and a plain sentence. A bot without a folder of its own gets defaultRoot (Studio's default). Used by botRoot()
  // in server.js, so every run, tool, system prompt, OpenCode directory and /api/file goes through it.
  // The default folder goes through the same base-folder and floor rules (it may CONTAIN Studio, being the repo; it may not sit inside a floor folder).
  function refuse(what, bot, why) { const e = new Error(`${bot && (bot.name || bot.id) ? (bot.name || bot.id) + "'s " : ''}${what} is no longer allowed. ${why}.${bot ? ' Open the bot, choose another folder, and save.' : ''}`); e.code = 'ROOT_REFUSED'; return e; }
  function safeBotRoot(bot, defaultRoot) {
    const own = !!(bot && bot.root); const dir = own ? bot.root : defaultRoot;
    if (!dir) throw refuse('work folder', bot, 'no folder is set');
    const c = checkRoot(dir, loadSettings(), !own);
    if (c.error) throw refuse(own ? `work folder (${bot.root})` : `default work folder (${dir})`, bot, c.error);
    return c.real;
  }
  // A folder kept in stored data (thread.ocDir) is never trusted: it is checked again with the same rules each time it is used.
  function safeStoredDir(dir, defaultRoot) {
    const asDefault = !!defaultRoot && path.resolve(dir) === path.resolve(defaultRoot);
    const c = checkRoot(dir, loadSettings(), asDefault);
    if (c.error) throw refuse(`stored folder (${dir})`, null, c.error);
    return c.real;
  }
  // Called by server.js before each run starts. Returns a plain error sentence when the bot's work folder is no longer allowed
  // (for example a junction was swapped in after the bot was saved), otherwise null. A bot without its own folder uses Studio's default.
  function rootProblem(bot, thread, defaultRoot) {
    try { safeBotRoot(bot, defaultRoot); if (thread && thread.ocDir) safeStoredDir(thread.ocDir, defaultRoot); return null; }
    catch (e) { if (e.code === 'ROOT_REFUSED') return 'Run refused: ' + e.message + (thread && thread.ocDir ? ' Start a new thread if it was the thread folder.' : ''); throw e; }
  }

  // everything a client may set; anything else is dropped. Returns { bot } or { error }.
  function clean(input, prev) {
    const s = loadSettings(); const o = {};
    for (const k of FIELDS) if (input[k] !== undefined) o[k] = input[k];
    if (o.fixture !== undefined && typeof o.fixture !== 'boolean') return { error: 'fixture must be true or false' }; if (!o.fixture) delete o.fixture;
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
    loadTools(); const KNOWN = new Set(Object.keys(TOOLS));
    if (o.tools === undefined) o.tools = (prev && prev.tools) || ['read_file', 'list_dir'];
    if (!Array.isArray(o.tools) || o.tools.some((t) => typeof t !== 'string')) return { error: 'tools must be a list of tool names' };
    const bad = o.tools.filter((t) => !KNOWN.has(t)); if (bad.length) return { error: 'unknown tool: ' + bad.join(', ') + ' (known: ' + [...KNOWN].join(', ') + ')' };
    o.tools = [...new Set(o.tools)];
    if (o.examples !== undefined) { if (!Array.isArray(o.examples) || o.examples.length > 6 || o.examples.some((x) => typeof x !== 'string' || x.length > 200)) return { error: 'examples: up to 6 prompts, 200 characters each' }; o.examples = o.examples.map((x) => x.trim()).filter(Boolean); }
    if (o.options !== undefined) { const t = o.options && o.options.temperature; if (typeof o.options !== 'object' || (t !== undefined && !(typeof t === 'number' && t >= 0 && t <= 2))) return { error: 'temperature must be a number from 0 to 2' }; o.options = t === undefined ? {} : { temperature: t }; }
    if (o.root) { const c = checkRoot(o.root, s); if (c.error) return { error: c.error }; o.root = c.real; } else delete o.root;
    return { bot: { emoji: '🤖', purpose: '', instructions: '', options: {}, examples: [], ...o } };
  }

  // returns true when it answered
  const backup = (id, why) => { if (/^(test-|zz-)/.test(id)) return null; const src = botFile(id); if (!fs.existsSync(src)) return null; const dir = path.join(DATA, 'backup', new Date().toISOString().replace(/[:.]/g, '-')); fs.mkdirSync(dir, { recursive: true }); const to = path.join(dir, slug(id) + '.json'); fs.copyFileSync(src, to); fs.appendFileSync(path.join(DATA, 'backup', 'log.jsonl'), JSON.stringify({ ts: new Date().toISOString(), id, why, file: path.relative(DATA, to) }) + '\n'); return to; };
  async function handle(p, req, url, res, J, body) {
    let m;
    // Every /api/bots/:id route: the id must be strictly lowercase letters and digits joined by single hyphens (anything else is a 400,
    // never slugged into a different id), and lookups below are exact matches on that id. A scratch copy (zz-try-...) exists only for the
    // preview: it cannot be read, listed, saved or deleted by id, only through its own /try route.
    const OPEN = new Set(['overview', 'tools', 'templates', 'draft', 'test-threads']);
    const am = p.match(/^\/api\/bots\/([^/]+)(\/.*)?$/); let id = null, rest = '';
    if (am && !OPEN.has(am[1])) {
      id = am[1]; rest = am[2] || '';
      if (id.length > 64 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) return J(res, 400, { error: 'bot id: lowercase letters and digits, joined by single hyphens' }), true;
      if (/^zz-try(-|$)/.test(id) && rest !== '/try') return J(res, 404, { error: 'no bot' }), true;
      if (!rest && req.method === 'GET') { const one = getBot(id); return one ? J(res, 200, one) : J(res, 404, { error: 'no bot' }), true; }
    }
    if (p === '/api/bots/overview' && req.method === 'GET') return J(res, 200, overview(url.searchParams.get('tests') === '1')), true;
    if (p === '/api/bots/test-threads' && req.method === 'POST') { // test scripts tag the threads they made; this only adds tags, it never deletes a thread
      const b = await body(req); const list = Array.isArray(b.threads) ? b.threads.filter((x) => typeof x === 'string' && /^[a-z0-9]{4,32}$/i.test(x)).slice(0, 200) : []; if (!list.length) return J(res, 400, { error: 'threads: a list of thread ids' }), true;
      const cur = readJson(TESTF, { ids: {} }); cur.ids = cur.ids || {}; for (const x of list) if (!cur.ids[x]) cur.ids[x] = { why: String(b.why || 'tagged by a test script').slice(0, 120), tagged: new Date().toISOString() }; writeJson(TESTF, cur); return J(res, 200, { ok: true, tagged: list.length }), true; }
    if (p === '/api/bots/tools' && req.method === 'GET') return J(res, 200, toolList()), true;
    if (id && rest === '/detail' && req.method === 'GET') { const d = detail(id, url.searchParams.get('tests') === '1'); return d ? J(res, 200, d) : J(res, 404, { error: 'no bot' }), true; }
    if (p === '/api/bots' && req.method === 'GET') return J(res, 200, listBots().filter((b) => !b.id.startsWith(TRY))), true; // scratch copies stay out of every list
    if (p === '/api/bots/templates' && req.method === 'GET') return J(res, 200, TEMPLATES), true;
    if (p === '/api/bots/draft' && req.method === 'POST') {
      const b = await body(req); if (!b.description || typeof b.description !== 'string' || b.description.trim().length < 5) return J(res, 400, { error: 'describe the bot in a sentence or two' }), true;
      try { return J(res, 200, await draftBot(b.description.trim(), b.current && typeof b.current === 'object' ? b.current : null, typeof b.change === 'string' ? b.change.trim() : '')), true; } catch (e) { return J(res, 502, { error: 'Could not draft it: ' + e.message }), true; }
    }
    if (id && rest === '/history' && req.method === 'GET') return J(res, 200, readJson(histFile(id), [])), true;
    if (id && rest === '/try') { // the preview's scratch copy: POST makes or refreshes it from the form, DELETE removes it and its threads
      const tid = (/^zz-try(-|$)/.test(id) ? id : TRY + id).slice(0, 64);
      if (req.method === 'DELETE') { try { fs.unlinkSync(botFile(tid)); } catch {} dropTryThreads(tid); return J(res, 200, { ok: true }), true; }
      if (req.method === 'POST') { const real = getBot(id); const c = clean({ name: 'Draft', ...(await body(req)) }, real || null); if (c.error) return J(res, 400, { error: c.error }), true; writeJson(botFile(tid), c.bot); return J(res, 200, { id: tid }), true; }
    }
    if (p === '/api/bots' && req.method === 'POST') {
      const b = await body(req); if (!b.name) return J(res, 400, { error: 'name required' }), true;
      if (b.id !== undefined && (typeof b.id !== 'string' || b.id.length > 64 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(b.id))) return J(res, 400, { error: 'bot id: lowercase letters and digits, joined by single hyphens' }), true;
      const nid = b.id !== undefined ? b.id : slug(b.name || ''); if (/^zz-try(-|$)/.test(nid) || OPEN.has(nid) || nid.length > 64) return J(res, 400, { error: 'that id is reserved' }), true; const id = nid;
      if (fs.existsSync(botFile(id))) return J(res, 409, { error: 'a bot with that name exists' }), true;
      const c = clean(b, null); if (c.error) return J(res, 400, { error: c.error }), true;
      writeJson(botFile(id), c.bot); return J(res, 201, getBot(id)), true;
    }
    if (id && !rest && req.method === 'PUT') {
      const prev = getBot(id); if (!prev) return J(res, 404, { error: 'no bot' }), true;
      const { id: _i, ...old } = prev; const b = await body(req);
      const c = clean({ ...old, ...b }, prev); if (c.error) return J(res, 400, { error: c.error }), true;
      try { if (JSON.stringify(snap(c.bot)) !== JSON.stringify(snap(prev))) { const h = readJson(histFile(id), []); h.unshift({ ts: new Date().toISOString(), ...snap(prev) }); fs.mkdirSync(HIST, { recursive: true }); writeJson(histFile(id), h.slice(0, 25)); } } catch {}
      backup(id, 'save'); writeJson(botFile(id), c.bot); return J(res, 200, getBot(id)), true;
    }
    if (id && !rest && req.method === 'DELETE') { if (!getBot(id)) return J(res, 404, { error: 'no bot' }), true; const kept = backup(id, 'delete'); fs.unlinkSync(botFile(id)); return J(res, 200, { ok: true, backup: kept ? path.relative(DATA, kept) : null }), true; }
    return false;
  }
  return { handle, overview, detail, clean, checkRoot, rootProblem, safeBotRoot, safeStoredDir };
};
