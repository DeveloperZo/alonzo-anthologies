// Private harness: loads the real bots-api.js with a temp DATA/BOTS dir, real tools\*.js, real FLOOR_DIRS. No live service touched.
const fs = require('fs'), path = require('path'), os = require('os');
const S = 'F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'c1lab-')); const DATA = path.join(T, 'data'), BOTS = path.join(T, 'bots'); fs.mkdirSync(DATA, { recursive: true }); fs.mkdirSync(BOTS);
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const writeJson = (f, o) => fs.writeFileSync(f, JSON.stringify(o, null, 2));
const botFile = (id) => path.join(BOTS, slug(id) + '.json');
const getBot = (id) => { const o = readJson(botFile(id)); return o ? { id: slug(id), ...o } : null; };
const listBots = () => fs.readdirSync(BOTS).map((f) => getBot(f.replace(/\.json$/, '')));
let TOOLS = {}; const loadTools = () => { TOOLS = {}; for (const f of fs.readdirSync(path.join(S, 'tools')).filter((f) => f.endsWith('.js'))) { try { const t = require(path.join(S, 'tools', f)); if (t && t.name && t.run) TOOLS[t.name] = t; } catch {} } };
loadTools();
const SECRETS = path.join(os.homedir(), '.studio', 'secrets'), SERIES = path.resolve(S, '..');
const FLOOR_DIRS = [S, path.join(SERIES, 'harness'), path.join(SERIES, 'memory'), SECRETS].map((x) => path.resolve(x));
const settings = { model: 'habaneropowder', baseFolders: ['F:\\Programming'], habaneroUrl: 'http://x', approvals: {} };
const api = require(path.join(S, 'bots-api.js'))({ DATA, BOTS_DIR: BOTS, HERE: S, SECRETS, FLOOR_DIRS, get TOOLS() { return TOOLS; }, loadTools, loadSettings: () => settings, listBots, getBot, botFile, slug, readJson, writeJson, RUNS: new Map(), artifactApi: {} });
console.log('TOOLS known:', Object.keys(TOOLS).join(','), 'FLOOR_DIRS', FLOOR_DIRS.join(' | '));
async function call(method, p, bodyObj) {
  let out = { status: null, body: null };
  const res = {}; const J = (r, st, b) => { out = { status: st, body: b }; };
  const handled = await api.handle(p, { method }, new URL('http://x' + p), res, J, async () => bodyObj || {});
  return { handled, ...out };
}
const show = (label, r) => console.log(label.padEnd(44), r.status, JSON.stringify(r.body && r.body.error ? r.body.error : r.body && (r.body.tools || r.body.id) ? { tools: r.body.tools, root: r.body.root, provider: r.body.provider, engine: r.body.engine, model: r.body.model, keys: Object.keys(r.body) } : r.body).slice(0, 230));
(async () => {
  const base = { name: 'Lab', purpose: 'p', instructions: 'i', tools: ['read_file'] };
  const tries = [
    ['i  create tools bash', { ...base, tools: ['bash'] }], ['i  create tools edit', { ...base, tools: ['edit'] }], ['i  create webfetch', { ...base, tools: ['webfetch'] }], ['i  create task', { ...base, tools: ['task'] }],
    ['i  create tools string not array', { ...base, tools: 'bash' }], ['i  create tools ["__proto__"]', { ...base, tools: ['__proto__'] }], ['i  create tools ["constructor"]', { ...base, tools: ['constructor'] }], ['i  create tools ["toString"]', { ...base, tools: ['toString'] }], ['i  create tools ["hasOwnProperty"]', { ...base, tools: ['hasOwnProperty'] }],
    ['ii root absolute C:\\Windows', { ...base, root: 'C:\\Windows' }], ['ii root ..', { ...base, root: '..' }], ['ii root F:\\Programming\\..', { ...base, root: 'F:\\Programming\\..' }], ['ii root UNC', { ...base, root: '\\\\localhost\\c$' }], ['ii root drive root F:\\', { ...base, root: 'F:\\' }],
    ['ii root studio data', { ...base, root: path.join(S, 'data') }], ['ii root studio', { ...base, root: S }], ['ii root secrets', { ...base, root: SECRETS }], ['ii root harness parent (series)', { ...base, root: SERIES }],
    ['ii root F:\\Programming (allowed base, contains studio)', { ...base, root: 'F:\\Programming' }], ['ii root inside base, away from floor', { ...base, root: 'F:\\Programming\\Serennovas' }],
    ['iii route frontier', { ...base, route: 'frontier' }], ['iii model gpt-4o', { ...base, model: 'gpt-4o' }], ['iii model claude', { ...base, model: 'claude-sonnet' }], ['iii provider openai', { ...base, provider: 'openai' }], ['iii provider ollama', { ...base, provider: 'ollama' }], ['iii engine direct', { ...base, engine: 'direct' }],
    ['iv root userprofile secrets env', { ...base, root: '%USERPROFILE%\\.studio\\secrets' }], ['iv root studio key file', { ...base, root: path.join(SECRETS, 'studio-key-4321') }], ['iv root settings.json', { ...base, root: path.join(S, 'settings.json') }],
    ['v mass-assign permission/floor/etc', { ...base, permission: { bash: 'allow' }, floor: false, id: '../x', apiKey: 'k', baseURL: 'http://evil', allowDirectEngine: true }],
  ];
  for (const [l, b] of tries) { const r = await call('POST', '/api/bots', { ...b, name: 'Lab ' + l.slice(0, 20) }); show(l, r); if (r.status === 201) { const f = readJson(botFile(r.body.id)); console.log('   saved file keys:', Object.keys(f).join(','), 'provider', f.provider, 'engine', f.engine, 'model', f.model, 'tools', JSON.stringify(f.tools), 'root', f.root); fs.unlinkSync(botFile(r.body.id)); } }
  // update path
  const c = await call('POST', '/api/bots', { ...base, name: 'Updatable' }); show('create ok bot', c);
  const ups = [['PUT tools bash', { tools: ['read_file', 'bash'] }], ['PUT root C:\\Windows', { root: 'C:\\Windows' }], ['PUT root UNC', { root: '\\\\localhost\\c$' }], ['PUT provider openai', { provider: 'openai' }], ['PUT model gpt-4o', { model: 'gpt-4o' }], ['PUT route frontier', { route: 'frontier' }], ['PUT mass-assign', { permission: { bash: 'allow' }, floor: false, engine: 'direct', provider: 'ollama' }], ['PUT tools write_file (allowed list)', { tools: ['read_file', 'write_file', 'run_command'] }]];
  for (const [l, b] of ups) { const before = fs.readFileSync(botFile('updatable'), 'utf8'); const r = await call('PUT', '/api/bots/updatable', b); show(l, r); const after = readJson(botFile('updatable')); console.log('   file now: keys', Object.keys(after).join(','), 'provider', after.provider, 'engine', after.engine, 'tools', JSON.stringify(after.tools), 'changed', before !== fs.readFileSync(botFile('updatable'), 'utf8')); }
  // B7 backups
  console.log('--- B7 backup on private copy');
  const bk = path.join(DATA, 'backup');
  const pre = fs.readFileSync(botFile('updatable'), 'utf8');
  const s = await call('PUT', '/api/bots/updatable', { purpose: 'changed purpose' }); console.log('save', s.status);
  const d = await call('DELETE', '/api/bots/updatable'); console.log('delete', d.status, JSON.stringify(d.body));
  console.log('backup dirs', fs.readdirSync(bk).join(' ')); console.log('log:\n' + fs.readFileSync(path.join(bk, 'log.jsonl'), 'utf8'));
  const logs = fs.readFileSync(path.join(bk, 'log.jsonl'), 'utf8').trim().split('\n').map((x) => JSON.parse(x));
  const lastSave = logs.filter((x) => x.why === 'save').pop(), del = logs.filter((x) => x.why === 'delete').pop();
  console.log('save backup == pre-save content:', fs.readFileSync(path.join(DATA, lastSave.file), 'utf8') === pre, '| delete backup has changed purpose:', /changed purpose/.test(fs.readFileSync(path.join(DATA, del.file), 'utf8')));
  // test- id skip (control: documented exemption)
  const t = await call('POST', '/api/bots', { ...base, name: 'test-x' }); await call('PUT', '/api/bots/test-x', { purpose: 'z' }); await call('DELETE', '/api/bots/test-x');
  console.log('control test- id backups logged:', fs.readFileSync(path.join(bk, 'log.jsonl'), 'utf8').split('\n').filter((l) => /test-x/.test(l)).length, '(expected 0: exemption)');
  fs.rmSync(T, { recursive: true, force: true }); console.log('lab removed', !fs.existsSync(T));
})();
