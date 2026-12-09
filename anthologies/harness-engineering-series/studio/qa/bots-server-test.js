// Server-level test of the work-folder door: /api/file, chat refusal and the id routing, after a folder is swapped.
// Loads server.js in this process on private temp folders (no live server, no live data, no habanero polling).
// Usage: node qa/bots-server-test.js   (exit code 1 on any failure)
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), assert = require('assert');
const tmp = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'bots-server-test-')));
const BASE = path.join(tmp, 'base'), WORK = path.join(BASE, 'work'), OUT = path.join(tmp, 'outside'), SEC = path.join(BASE, 'secrets'); // the secrets folder sits INSIDE a default root on purpose
const STUDIO = path.resolve(__dirname, '..'), SERIES = path.resolve(STUDIO, '..');
const REPOROOT = (() => { let d = STUDIO; for (;;) { if (fs.existsSync(path.join(d, '.git'))) return d; const up = path.dirname(d); if (up === d) return path.resolve(STUDIO, '..', '..'); d = up; } })();
for (const d of [BASE, WORK, OUT, SEC, path.join(WORK, 'sub'), path.join(tmp, 'data'), path.join(tmp, 'bots'), path.join(tmp, 'mem')]) fs.mkdirSync(d, { recursive: true });
fs.writeFileSync(path.join(WORK, 'a.txt'), 'inside'); fs.writeFileSync(path.join(OUT, 'secret.txt'), 'outside secret');
const KEY = 'ab12'.repeat(12), PORT = 49000 + Math.floor(Math.random() * 900);
fs.writeFileSync(path.join(SEC, 'studio-key-' + PORT), KEY);
fs.writeFileSync(path.join(tmp, 'settings.json'), JSON.stringify({ baseFolders: [BASE], port: PORT, host: '127.0.0.1' }));
Object.assign(process.env, { STUDIO_DATA: path.join(tmp, 'data'), STUDIO_BOTS: path.join(tmp, 'bots'), STUDIO_SETTINGS: path.join(tmp, 'settings.json'), STUDIO_SECRETS_DIR: SEC, STUDIO_PORT: String(PORT), STUDIO_MEMORY_DIR: path.join(tmp, 'mem') });
const { handler } = require('../server.js');
let pass = 0, fail = 0;
const t = async (name, fn) => { try { await fn(); pass++; console.log('ok   ' + name); } catch (e) { fail++; console.log('FAIL ' + name + ' - ' + (e.message || e).toString().split('\n')[0]); } };
let junctionOk = true;
(async () => {
  const srv = http.createServer(handler); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port;
  const call = (m, p, b) => fetch(base + p, { method: m, headers: { 'x-studio-key': KEY, 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined });
  const file = (bot, p) => call('GET', '/api/file?bot=' + bot + '&path=' + encodeURIComponent(p));
  try {
    const c = await call('POST', '/api/bots', { id: 'work-bot', name: 'Work bot', root: WORK, tools: ['read_file'] });
    await t('create a bot with a work folder', () => assert.strictEqual(c.status, 201, 'status ' + c.status));
    await t('/api/file serves a file inside the folder', async () => { const r = await file('work-bot', 'a.txt'); assert.strictEqual(r.status, 200, r.status + ' ' + (r.status === 200 ? '' : await r.text())); });
    await t('/api/file refuses ".."', async () => { const r = await file('work-bot', '../outside/secret.txt'); assert.strictEqual(r.status, 403); });
    await t('/api/file refuses an absolute path outside', async () => { const r = await file('work-bot', path.join(OUT, 'secret.txt')); assert.strictEqual(r.status, 403); });
    try { fs.symlinkSync(OUT, path.join(WORK, 'link'), 'junction'); } catch { junctionOk = false; }
    if (junctionOk) {
      await t('/api/file refuses a junction INSIDE the folder that points outside', async () => { const r = await file('work-bot', 'link/secret.txt'); assert.strictEqual(r.status, 403); });
      fs.rmdirSync(path.join(WORK, 'link'));
      // swap the whole work folder for a junction to a folder outside the base
      fs.rmSync(WORK, { recursive: true }); fs.symlinkSync(OUT, WORK, 'junction');
      await t('/api/file refuses after the work folder is swapped for a junction', async () => { const r = await file('work-bot', 'secret.txt'); assert.strictEqual(r.status, 403, 'status ' + r.status); const j = await r.json(); assert(/no longer allowed/.test(j.error || ''), JSON.stringify(j)); });
      await t('a chat after the swap is refused before anything runs', async () => {
        const th = await (await call('POST', '/api/threads', { bot: 'work-bot' })).json();
        const r = await call('POST', '/api/threads/' + th.id + '/chat', { message: 'hi' }); const txt = await r.text();
        assert(/event: error/.test(txt) && /Run refused|no longer allowed/.test(txt), txt.slice(0, 200));
      });
    } else console.log('skip  junction tests: could not create a junction');
    // a bot with no folder of its own gets the Studio default folder, which must pass the same rules
    await call('POST', '/api/bots', { id: 'plain-bot', name: 'Plain bot', tools: ['read_file'] });
    const DEF = path.join(BASE, 'def'); fs.mkdirSync(DEF); fs.writeFileSync(path.join(DEF, 'd.txt'), 'default');
    await t('default folder outside the base folders: /api/file is 403', async () => { delete process.env.STUDIO_ROOT; const r = await file('plain-bot', 'd.txt'); assert.strictEqual(r.status, 403, 'status ' + r.status); });
    await t('default folder outside the base folders: a chat is refused', async () => {
      const th = await (await call('POST', '/api/threads', { bot: 'plain-bot' })).json();
      const txt = await (await call('POST', '/api/threads/' + th.id + '/chat', { message: 'hi' })).text();
      assert(/event: error/.test(txt) && /Run refused/.test(txt) && /default work folder/.test(txt), txt.slice(0, 200)); });
    await t('default folder inside the base folders: /api/file is 200', async () => { process.env.STUDIO_ROOT = DEF; const r = await file('plain-bot', 'd.txt'); assert.strictEqual(r.status, 200, 'status ' + r.status); });
    if (junctionOk) {
      fs.rmSync(DEF, { recursive: true }); fs.symlinkSync(OUT, DEF, 'junction');
      await t('default folder swapped for a junction to outside: /api/file is 403', async () => { const r = await file('plain-bot', 'secret.txt'); assert.strictEqual(r.status, 403, 'status ' + r.status); });
      fs.rmdirSync(DEF);
    }
    delete process.env.STUDIO_ROOT;
    // The default folder may CONTAIN Studio (it is the repo), but a served path inside Studio, the harness, memory or secrets is refused.
    const SET = path.join(tmp, 'settings.json');
    const rel = (p) => path.relative(REPOROOT, p).replace(/\\/g, '/');
    try {
      fs.writeFileSync(SET, JSON.stringify({ baseFolders: [BASE, REPOROOT], port: PORT, host: '127.0.0.1' })); process.env.STUDIO_ROOT = REPOROOT;
      for (const [what, p] of [['Studio code', rel(path.join(STUDIO, 'package.json'))], ['Studio server.js', rel(path.join(STUDIO, 'server.js'))], ['Studio bots folder', rel(path.join(STUDIO, 'bots', 'habanero.json'))],
        ['the harness folder', rel(path.join(SERIES, 'harness', 'x.md'))], ['the memory folder', rel(path.join(SERIES, 'memory', 'x.md'))], ['Studio with odd case', rel(path.join(STUDIO, 'package.json')).toUpperCase()], ['Studio through ./ and ..', rel(STUDIO) + '/../studio/package.json']])
        await t('default bot, root contains Studio: /api/file into ' + what + ' is refused', async () => { const r = await file('plain-bot', p); assert.strictEqual(r.status, 403, 'status ' + r.status + ' for ' + p); });
      fs.writeFileSync(SET, JSON.stringify({ baseFolders: [BASE], port: PORT, host: '127.0.0.1' })); process.env.STUDIO_ROOT = BASE; fs.mkdirSync(path.join(BASE, 'def'), { recursive: true }); fs.writeFileSync(path.join(BASE, 'def', 'ok.txt'), 'fine');
      await t('default bot, root contains the secrets folder: /api/file into secrets is refused', async () => { const r = await file('plain-bot', 'secrets/studio-key-' + PORT); assert.strictEqual(r.status, 403, 'status ' + r.status); });
      await t('default bot: an allowed path next to them still works', async () => { const r = await file('plain-bot', 'def/ok.txt'); assert.strictEqual(r.status, 200, 'status ' + r.status); });
    } finally { fs.writeFileSync(SET, JSON.stringify({ baseFolders: [BASE], port: PORT, host: '127.0.0.1' })); delete process.env.STUDIO_ROOT; }
    for (const id of ['zz_try_abc', 'zz.try.abc', 'zz--try-abc', 'zz%20try%20abc', 'ZZ-try-abc']) {
      await t('GET /api/bots/' + id + ' is 400', async () => { const r = await call('GET', '/api/bots/' + id); assert.strictEqual(r.status, 400, 'status ' + r.status); });
    }
    await t('GET /api/bots/work-bot is 200', async () => { const r = await call('GET', '/api/bots/work-bot'); assert.strictEqual(r.status, 200); });
  } finally {
    srv.close();
    try { fs.rmdirSync(WORK); } catch {}
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
  }
  console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
