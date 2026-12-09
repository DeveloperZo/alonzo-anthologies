// Unit test for the Bots API's security checks, on a private copy (a temp folder; no live server, no live data).
// Covers: tool allowlist refuses JS built-in names; work folder checked after following junctions and symlinks; scratch bots not reachable by id.
// Usage: node qa/bots-api-test.js   (exit code 1 on any failure)
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bots-api-test-'));
const B = path.join(tmp, 'base'), F = path.join(tmp, 'floor-studio'), O = path.join(tmp, 'outside'), SEC = path.join(tmp, 'secrets');
for (const d of [B, F, O, SEC, path.join(B, 'ok'), path.join(tmp, 'data'), path.join(tmp, 'bots')]) fs.mkdirSync(d, { recursive: true });
fs.mkdirSync(path.join(F, 'inner'), { recursive: true });
const TOOLS = { read_file: { name: 'read_file' }, list_dir: { name: 'list_dir' }, write_file: { name: 'write_file', approval: 'ask' }, run_command: { name: 'run_command', approval: 'ask' }, remember: { name: 'remember' }, save_artifact: { name: 'save_artifact' } };
const slug = (x) => String(x).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item';
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const writeJson = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(o)); };
const api = require(process.env.BOTS_API_FILE || '../bots-api')({ DATA: path.join(tmp, 'data'), BOTS_DIR: path.join(tmp, 'bots'), HERE: tmp, SECRETS: SEC, FLOOR_DIRS: [F, SEC], TOOLS, loadTools: () => {}, loadSettings: () => ({ baseFolders: [B], model: 'habaneropowder', approvals: {} }), listBots: () => [], getBot: () => undefined, botFile: (id) => path.join(tmp, 'bots', slug(id) + '.json'), slug, readJson, writeJson, RUNS: new Map(), artifactApi: { list: () => [] } });
let pass = 0, fail = 0, steerDone = Promise.resolve();
const t = (name, fn) => { try { fn(); pass++; console.log('ok   ', name); } catch (e) { fail++; console.log('FAIL ', name, '-', e.message); } };
const mk = (o) => api.clean({ name: 'T', ...o }, null);

// 1. tool allowlist
for (const bad of ['__proto__', 'constructor', 'toString', 'hasOwnProperty', 'valueOf', 'isPrototypeOf', 'propertyIsEnumerable', 'toLocaleString', '__defineGetter__']) t('tool ' + bad + ' is refused', () => { const r = mk({ tools: [bad] }); assert(r.error && /unknown tool/.test(r.error), JSON.stringify(r)); });
t('mixed list with one bad name is refused as a whole', () => assert(mk({ tools: ['read_file', '__proto__'] }).error));
t('a non-string tool is refused', () => assert(mk({ tools: [{ toString: 1 }] }).error));
t('known tools are accepted', () => { const r = mk({ tools: ['read_file', 'list_dir'] }); assert(!r.error && r.bot.tools.length === 2, JSON.stringify(r)); });
t('unknown plain name is refused', () => assert(mk({ tools: ['bash'] }).error));

// 2. work folder, after following links
t('plain folder inside the base is accepted', () => { const r = mk({ root: path.join(B, 'ok') }); assert(!r.error, JSON.stringify(r)); });
t('folder outside the base is refused', () => assert(mk({ root: O }).error));
t('.. escape is refused', () => assert(mk({ root: path.join(B, 'ok', '..', '..', 'outside') }).error));
t('a floor folder is refused', () => assert(mk({ root: F }).error));
let junction = true;
try { fs.symlinkSync(O, path.join(B, 'link-out'), 'junction'); fs.symlinkSync(F, path.join(B, 'link-floor'), 'junction'); fs.symlinkSync(path.join(F, 'inner'), path.join(B, 'link-floor-inner'), 'junction'); } catch (e) { junction = false; console.log('skip junction tests:', e.message); }
if (junction) {
  t('junction inside the base pointing outside it is refused', () => { const r = mk({ root: path.join(B, 'link-out') }); assert(r.error, 'accepted: ' + JSON.stringify(r)); });
  t('junction pointing at a floor folder is refused', () => { const r = mk({ root: path.join(B, 'link-floor') }); assert(r.error, 'accepted: ' + JSON.stringify(r)); });
  t('junction pointing inside a floor folder is refused', () => { const r = mk({ root: path.join(B, 'link-floor-inner') }); assert(r.error, 'accepted: ' + JSON.stringify(r)); });
  t('a folder below a junction that points outside is refused', () => { fs.mkdirSync(path.join(O, 'deep'), { recursive: true }); const r = mk({ root: path.join(B, 'link-out', 'deep') }); assert(r.error, 'accepted: ' + JSON.stringify(r)); });
  t('the saved root is the real path, not the link', () => { const r = mk({ root: path.join(B, 'ok') }); assert(r.bot && r.bot.root === fs.realpathSync.native(path.join(B, 'ok')), JSON.stringify(r)); });
}
// 2b. the swap after save: a folder that was fine when saved becomes a junction (or symlink) to somewhere not allowed, then a run starts
const swap = (name, target, type) => { const d = path.join(B, name); fs.mkdirSync(d, { recursive: true }); const saved = mk({ root: d }); assert(!saved.error, 'should save: ' + JSON.stringify(saved)); fs.rmSync(d, { recursive: true }); fs.symlinkSync(target, d, type); return saved.bot; };
t('a saved bot with a normal folder may run', () => { const r = mk({ root: path.join(B, 'ok') }); assert(api.rootProblem(r.bot) === null); });
t('a bot with no folder of its own may run in an allowed default folder', () => assert(api.rootProblem({ name: 'x' }, null, path.join(B, 'ok')) === null));
t('default folder outside the base folders is refused', () => assert(/default work folder/.test(api.rootProblem({ name: 'x' }, null, O) || '')));
t('default folder inside a floor folder is refused', () => assert(/default work folder/.test(api.rootProblem({ name: 'x' }, null, F) || '')));
t('default folder that does not exist is refused', () => assert(api.rootProblem({ name: 'x' }, null, path.join(B, 'nope')) !== null));
t('default folder: no default at all is refused', () => assert(api.rootProblem({ name: 'x' }, null, undefined) !== null));
t('thread.ocDir outside the base folders is refused (stored folder never trusted)', () => assert(/stored folder/.test(api.rootProblem({ name: 'x' }, { ocDir: O }, path.join(B, 'ok')) || '')));
t('thread.ocDir equal to the bot folder is fine', () => assert(api.rootProblem({ name: 'x' }, { ocDir: path.join(B, 'ok') }, path.join(B, 'ok')) === null));
{ // the OpenCode steer path: the stored thread.ocDir is re-checked and nothing is sent when it is not allowed
  const DEF = path.join(B, 'ok'); let sent = 0; const realFetch = global.fetch;
  const eng = require('../engines/opencode.js').make({ settings: () => ({ opencodeUrl: 'http://127.0.0.1:1' }), ocHeaders: () => ({}), botRoot: (b) => api.safeBotRoot(b, DEF), safeDir: (d) => api.safeStoredDir(d, DEF) });
  const steer = async (thread) => { global.fetch = async () => { sent++; return { ok: true }; }; try { await eng.steer({ thread, bot: { name: 'x', model: 'm' }, message: 'hi' }); return null; } catch (e) { return e; } finally { global.fetch = realFetch; } };
  steerDone = (async () => {
  const tt = async (name, fn) => { try { await fn(); pass++; console.log('ok   ', name); } catch (e) { fail++; console.log('FAIL ', name, '-', String(e.message).split('\n')[0]); } };
  {
    await tt('steer: a stored thread.ocDir outside the base folders is refused and nothing is sent', async () => { const e = await steer({ ocSession: 's', ocDir: O }); assert(e && e.code === 'ROOT_REFUSED', String(e)); assert.strictEqual(sent, 0); });
    await tt('steer: a stored thread.ocDir that is another allowed folder is refused too', async () => { fs.mkdirSync(path.join(B, 'other'), { recursive: true }); const e = await steer({ ocSession: 's', ocDir: path.join(B, 'other') }); assert(e && /another folder/.test(e.message)); assert.strictEqual(sent, 0); });
    await tt('steer: the bot folder as ocDir is sent', async () => { const e = await steer({ ocSession: 's', ocDir: DEF }); assert.strictEqual(e, null); assert.strictEqual(sent, 1); });
  }
  })();
}
t('safeStoredDir refuses a folder inside a floor folder', () => assert.throws(() => api.safeStoredDir(F, path.join(B, 'ok')), (e) => e.code === 'ROOT_REFUSED'));
t('a bot whose folder was deleted is refused at run time', () => { const d = path.join(B, 'gone'); fs.mkdirSync(d); const r = mk({ root: d }); fs.rmdirSync(d); const p = api.rootProblem(r.bot); assert(p && /no longer allowed/.test(p), String(p)); });
if (junction) {
  t('RUN TIME: junction swapped in after save, pointing outside the base, is refused', () => { const b = swap('swap-out', O, 'junction'); const p = api.rootProblem(b); assert(p && /no longer allowed/.test(p), String(p)); });
  t('RUN TIME: junction swapped in after save, pointing at a floor folder, is refused', () => { const b = swap('swap-floor', F, 'junction'); const p = api.rootProblem(b); assert(p && /no longer allowed/.test(p), String(p)); });
}
let symlinkOk = true; try { fs.symlinkSync(O, path.join(tmp, 'symtest'), 'dir'); fs.rmSync(path.join(tmp, 'symtest')); } catch (e) { symlinkOk = false; console.log('skip symlink tests: a real symlink needs admin or Developer Mode on Windows (' + e.code + ')'); }
if (symlinkOk) {
  t('symlink inside the base pointing outside is refused at save', () => { fs.symlinkSync(O, path.join(B, 'sym-out'), 'dir'); assert(mk({ root: path.join(B, 'sym-out') }).error); });
  t('RUN TIME: symlink swapped in after save is refused', () => { const b = swap('swap-sym', O, 'dir'); const p = api.rootProblem(b); assert(p && /no longer allowed/.test(p), String(p)); });
}
// 2c. safeBotRoot (the one door) and tools/_safe.js (the one path rule)
const { safe, setFloors } = require('../tools/_safe');
t('_safe fails closed: every path refused until the forbidden folders are set', () => assert.throws(() => safe(path.join(B, 'ok'), 'a.txt'), /not configured/));
setFloors([F, SEC]);
// a root that CONTAINS a forbidden folder (the default folder contains Studio): the folder itself stays refused, the rest works
fs.mkdirSync(path.join(B, 'ok', 'studio-in'), { recursive: true }); fs.writeFileSync(path.join(B, 'ok', 'studio-in', 'x.txt'), 'x');
{ const saved = [F, SEC]; setFloors([path.join(B, 'ok', 'studio-in'), path.join(B, 'ok', 'sub', 'mem'), SEC]);
  t('_safe: a file inside a forbidden folder under the root is refused', () => assert.throws(() => safe(path.join(B, 'ok'), 'studio-in/x.txt'), /forbidden folder/));
  t('_safe: the forbidden folder itself is refused', () => assert.throws(() => safe(path.join(B, 'ok'), 'studio-in'), /forbidden folder/));
  t('_safe: a forbidden folder that does not exist yet is still refused (write)', () => assert.throws(() => safe(path.join(B, 'ok'), 'sub/mem/new.txt'), /forbidden folder/));
  t('_safe: case does not matter on Windows', () => { if (process.platform === 'win32') assert.throws(() => safe(path.join(B, 'ok'), 'STUDIO-IN/x.txt'), /forbidden folder/); });
  if (junction) { try { fs.symlinkSync(path.join(B, 'ok', 'studio-in'), path.join(B, 'ok', 'via-link'), 'junction'); } catch {}
    t('_safe: a junction INSIDE the root that points at a forbidden folder is refused', () => assert.throws(() => safe(path.join(B, 'ok'), 'via-link/x.txt'), /forbidden folder/)); }
  t('_safe: a path next to the forbidden folder still works', () => assert(safe(path.join(B, 'ok'), 'a.txt')));
  fs.mkdirSync(path.join(B, 'ok', 'sub', '.git'), { recursive: true }); fs.writeFileSync(path.join(B, 'ok', 'sub', '.git', 'config'), '[remote]'); fs.writeFileSync(path.join(B, 'ok', '.gitignore'), 'x');
  t('_safe: .git/config at the root of the work folder is refused', () => { fs.mkdirSync(path.join(B, 'ok', '.git'), { recursive: true }); fs.writeFileSync(path.join(B, 'ok', '.git', 'config'), '[x]'); assert.throws(() => safe(path.join(B, 'ok'), '.git/config'), /\.git/); });
  t('_safe: .git/config at any depth is refused', () => assert.throws(() => safe(path.join(B, 'ok'), 'sub/.git/config'), /\.git/));
  t('_safe: .GIT in other case is refused', () => assert.throws(() => safe(path.join(B, 'ok'), 'sub/.GIT/config'), /\.git/));
  t('_safe: a new file under a .git folder is refused (write)', () => assert.throws(() => safe(path.join(B, 'ok'), 'sub/.git/hooks/pre-commit'), /\.git/));
  t('_safe: a root that sits inside a .git folder is refused', () => assert.throws(() => safe(path.join(B, 'ok', 'sub', '.git'), '.'), /\.git/));
  t('_safe: .gitignore is not a .git folder', () => assert(safe(path.join(B, 'ok'), '.gitignore')));
  { const home = path.join(B, 'fake-home-studio'); fs.mkdirSync(path.join(home, 'history'), { recursive: true }); fs.writeFileSync(path.join(home, 'history', 'h.jsonl'), '{}');
    setFloors([home]);
    t('_safe: everything under a forbidden home folder (like ~/.studio) is refused', () => { assert.throws(() => safe(B, 'fake-home-studio/history/h.jsonl'), /forbidden folder/); assert.throws(() => safe(B, 'fake-home-studio/secrets/k'), /forbidden folder/); });
    setFloors([path.join(B, 'ok', 'studio-in'), path.join(B, 'ok', 'sub', 'mem'), SEC]); }
  t('run_command: a command naming a .git folder is denied; .gitignore and plain git are not', () => { const R = path.join(B, 'ok'); const rc2 = require('../tools/run_command'); assert(rc2.check('type .git/config', R)); assert(rc2.check('Get-Content sub\\.git\\config', R)); assert(!rc2.check('git status', R)); assert(!rc2.check('type .gitignore', R)); });
  const rc = require('../tools/run_command');
  t('run_command: a command that names a forbidden folder under the root is denied', () => { assert(rc.check('Get-Content studio-in\\x.txt', path.join(B, 'ok'))); assert(rc.check('cat ./STUDIO-IN/x.txt', path.join(B, 'ok'))); });
  t('run_command: a command that does not is not denied by that rule', () => assert(!rc.check('Get-Content a.txt', path.join(B, 'ok'))));
  setFloors(saved); }
t('safeBotRoot: no folder of its own gives the default, as a real path', () => assert(api.safeBotRoot({ name: 'x' }, path.join(B, 'ok')) === fs.realpathSync.native(path.join(B, 'ok'))));
t('safeBotRoot: an allowed folder gives its real path', () => { const r = mk({ root: path.join(B, 'ok') }); assert(api.safeBotRoot(r.bot, 'D') === fs.realpathSync.native(path.join(B, 'ok'))); });
t('safeBotRoot: a folder that is gone throws ROOT_REFUSED', () => { const d = path.join(B, 'gone2'); fs.mkdirSync(d); const r = mk({ root: d }); fs.rmdirSync(d); assert.throws(() => api.safeBotRoot(r.bot, 'D'), (e) => e.code === 'ROOT_REFUSED'); });
if (junction) {
  t('safeBotRoot: a folder swapped for a junction outside the base throws ROOT_REFUSED', () => { const d = path.join(B, 'swap-b'); fs.mkdirSync(d); const r = mk({ root: d }); fs.rmdirSync(d); fs.symlinkSync(O, d, 'junction'); assert.throws(() => api.safeBotRoot(r.bot, 'D'), (e) => e.code === 'ROOT_REFUSED' && /no longer allowed/.test(e.message)); });
  t('a thread started in a folder that is now a junction to a floor folder is refused', () => { const d = path.join(B, 'swap-t'); const r = mk({ root: path.join(B, 'ok') }); fs.symlinkSync(F, d, 'junction'); const p = api.rootProblem(r.bot, { ocDir: d }); assert(p && /no longer allowed/.test(p), String(p)); });
  fs.writeFileSync(path.join(O, 'secret.txt'), 'outside secret'); fs.mkdirSync(path.join(B, 'ok', 'sub'), { recursive: true }); fs.writeFileSync(path.join(B, 'ok', 'a.txt'), 'inside');
  try { fs.symlinkSync(O, path.join(B, 'ok', 'inner-link'), 'junction'); } catch {}
  t('_safe: a normal file inside the root is allowed (and returned as its real path)', () => assert(safe(path.join(B, 'ok'), 'a.txt') === fs.realpathSync.native(path.join(B, 'ok', 'a.txt'))));
  t('_safe: a not-yet-existing file under the root is allowed (a write)', () => assert(safe(path.join(B, 'ok'), 'sub/new.txt')));
  t('_safe: a junction INSIDE the folder pointing outside is refused for a read', () => assert.throws(() => safe(path.join(B, 'ok'), 'inner-link/secret.txt'), /through a link/));
  t('_safe: ... and for a write of a new file below it', () => assert.throws(() => safe(path.join(B, 'ok'), 'inner-link/new.txt'), /through a link/));
  t('_safe: ".." and absolute paths are refused', () => { assert.throws(() => safe(path.join(B, 'ok'), '../outside/secret.txt')); assert.throws(() => safe(path.join(B, 'ok'), path.join(O, 'secret.txt'))); });
}
t('fixture must be a boolean', () => assert(mk({ fixture: 'yes' }).error));
t('fixture true is kept, false is dropped', () => { assert(mk({ fixture: true }).bot.fixture === true); assert(!('fixture' in mk({ fixture: false }).bot)); });

// 3. scratch copies cannot be fetched by id
const call = async (method, p, bodyObj) => { let out = null; const req = { method }; const J = (res, code, o) => { out = { code, o }; }; const handled = await api.handle(p, req, new URL('http://x' + p), {}, J, async () => bodyObj || {}); return { handled, out }; };
(async () => {
  for (const [m, p] of [['GET', '/api/bots/zz-try-abc'], ['GET', '/api/bots/zz-try-abc/detail'], ['GET', '/api/bots/zz-try-abc/history'], ['PUT', '/api/bots/zz-try-abc'], ['DELETE', '/api/bots/zz-try-abc']]) {
    try { const r = await call(m, p); assert(r.handled && r.out && r.out.code === 404, m + ' ' + p + ' -> ' + JSON.stringify(r.out)); pass++; console.log('ok   ', m, p, 'is 404'); } catch (e) { fail++; console.log('FAIL ', m, p, '-', e.message); }
  }
  // routing layer: every /api/bots/:id route needs a strict id; the scratch names that used to slip through are all refused
  for (const bad of ['zz_try_abc', 'zz.try.abc', 'zz--try-abc', 'zz try abc', 'zz%20try%20abc', 'zz%2520try', 'ZZ-TRY-ABC', 'zz-try-abc ', '-zz-try-abc', 'zz-try-abc-', 'zz\u2013try\u2013abc', 'zz-try-abc%00', 'a..b', 'Builder', 'builder_x']) {
    for (const [m, suffix] of [['GET', ''], ['GET', '/detail'], ['GET', '/history'], ['PUT', ''], ['DELETE', ''], ['POST', '/try']]) {
      try { const r = await call(m, '/api/bots/' + bad + suffix); assert(r.handled && r.out && r.out.code === 400, m + ' ' + bad + suffix + ' -> ' + JSON.stringify(r.out)); pass++; } catch (e) { fail++; console.log('FAIL ', m, JSON.stringify(bad) + suffix, '-', e.message); }
    }
  }
  console.log('ok    15 invalid ids x 6 routes are all 400');
  // ids: case-insensitive block of scratch paths, strict ids at create, reserved prefix
  for (const [m, p] of [['GET', '/api/bots/ZZ-TRY-ABC'], ['GET', '/api/bots/Zz-Try-abc/detail'], ['GET', '/api/bots/zz-TRY-abc/history'], ['PUT', '/api/bots/ZZ-try-abc'], ['DELETE', '/api/bots/ZZ-TRY-abc']]) {
    try { const r = await call(m, p); assert(r.handled && r.out && r.out.code === 400, m + ' ' + p + ' -> ' + JSON.stringify(r.out)); pass++; console.log('ok   ', m, p, 'is 400 (not a valid id)'); } catch (e) { fail++; console.log('FAIL ', m, p, '-', e.message); }
  }
  for (const [label, body, want] of [['id with capitals', { name: 'A', id: 'ZZ-TRY-X' }, 400], ['id with underscore', { name: 'A', id: 'bad_id' }, 400], ['id with space', { name: 'A', id: 'bad id' }, 400], ['name that would become the reserved prefix', { name: 'zz-try-pwn' }, 400], ['id zz-try- in lower case', { name: 'A', id: 'zz-try-x' }, 400], ['a normal id', { name: 'A good bot', id: 'a-good-bot' }, 201]]) {
    try { const r = await call('POST', '/api/bots', body); assert(r.handled && r.out && r.out.code === want, label + ' -> ' + JSON.stringify(r.out)); pass++; console.log('ok   ', 'create: ' + label, '->', want); } catch (e) { fail++; console.log('FAIL ', 'create: ' + label, '-', e.message); }
  }
  try { const r = await call('DELETE', '/api/bots/zz-try-abc/try'); assert(r.handled && r.out && r.out.code === 200, JSON.stringify(r.out)); pass++; console.log('ok    its own /try route still works'); } catch (e) { fail++; console.log('FAIL its own /try route -', e.message); }
  await steerDone;
  fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 3 });
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
