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
// A lab Factory: Studio's Factory start/stop run the scripts under <WHL_ROOT>\Factory\pipelines. Both settings.whlDir and WHL_ROOT point here,
// and the scripts only write a marker file, so this test can never start the real Factory.
const LAB = path.join(tmp, 'lab-whl'), LABPIPE = path.join(LAB, 'Factory', 'pipelines'); fs.mkdirSync(LABPIPE, { recursive: true });
for (const w of ['start', 'stop']) fs.writeFileSync(path.join(LABPIPE, w + '.ps1'), `Set-Content -Path '${path.join(LAB, w + '.ran').replace(/'/g, "''")}' -Value 'ran'\n`);
process.env.WHL_ROOT = LAB; { const sj = JSON.parse(fs.readFileSync(path.join(tmp, 'settings.json'), 'utf8')); sj.whlDir = LAB; fs.writeFileSync(path.join(tmp, 'settings.json'), JSON.stringify(sj)); }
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
      fs.mkdirSync(path.join(BASE, '.git'), { recursive: true }); fs.writeFileSync(path.join(BASE, '.git', 'config'), '[remote "origin"]'); fs.mkdirSync(path.join(BASE, 'def', 'deep', '.git'), { recursive: true }); fs.writeFileSync(path.join(BASE, 'def', 'deep', '.git', 'config'), '[x]');
      for (const p of ['.git/config', 'def/deep/.git/config', 'def/deep/.GIT/config']) await t('default bot: /api/file ' + p + ' is refused', async () => { const r = await file('plain-bot', p); assert.strictEqual(r.status, 403, 'status ' + r.status); });
      // a stored thread folder is never trusted: inside .git, or outside the base folders, the run is refused before anything starts
      for (const [what, dir] of [['inside a .git folder', path.join(BASE, 'def', 'deep', '.git')], ['outside the base folders', OUT]]) await t('chat on a thread whose stored folder is ' + what + ' is refused', async () => {
        const th = await (await call('POST', '/api/threads', { bot: 'plain-bot' })).json(); const tf = path.join(tmp, 'data', 'threads', th.id + '.json');
        const o = JSON.parse(fs.readFileSync(tf, 'utf8')); o.ocDir = dir; fs.writeFileSync(tf, JSON.stringify(o));
        const txt = await (await call('POST', '/api/threads/' + th.id + '/chat', { message: 'hi' })).text();
        assert(/event: error/.test(txt) && /Run refused/.test(txt), txt.slice(0, 200)); });
      await t('default bot: an allowed path next to them still works', async () => { const r = await file('plain-bot', 'def/ok.txt'); assert.strictEqual(r.status, 200, 'status ' + r.status); });
    } finally { fs.writeFileSync(SET, JSON.stringify({ baseFolders: [BASE], port: PORT, host: '127.0.0.1' })); delete process.env.STUDIO_ROOT; }
    // ---- malformed URL: 400 before any route or auth logic, and the server keeps answering (no key sent on purpose)
    const raw = (m, p, headers, bodyText) => new Promise((resolve, reject) => { const u = new URL(base); const rq = http.request({ host: u.hostname, port: u.port, path: p, method: m, headers: { host: u.host, ...headers } }, (r) => { let d = ''; r.on('data', (c) => d += c); r.on('end', () => resolve({ status: r.statusCode, text: d })); }); rq.on('error', reject); if (bodyText !== undefined) rq.write(bodyText); rq.end(); });
    for (const bad of ['/api/bots/%E0%A4%A', '/%', '/api/threads/%E0%A4%A/chat'])
      await t('malformed URL ' + bad + ' without a key is 400, no crash', async () => { const r = await raw('GET', bad, {}); assert.strictEqual(r.status, 400, 'status ' + r.status); });
    await t('the server still answers after the malformed URLs', async () => { const r = await call('GET', '/api/bots/work-bot'); assert.strictEqual(r.status, 200); });
    // ---- Factory control: JSON only, same-origin only. The lab folder has the scripts, so nothing real can start.
    assert(/process\.env\.WHL_ROOT/.test(fs.readFileSync(path.join(STUDIO, 'viewport.js'), 'utf8')), 'viewport.js must honor WHL_ROOT before any start request is sent');
    const hostHdr = new URL(base).host, K = { 'x-studio-key': KEY }, ran = (w) => fs.existsSync(path.join(LAB, w + '.ran'));
    const fc = (w, headers, bodyText, how) => raw('POST', '/api/factory/' + w, { ...K, ...headers, ...(how === 'chunked' ? { 'transfer-encoding': 'chunked' } : {}) }, bodyText);
    for (const w of ['start', 'stop']) {
      const body = JSON.stringify({ confirm: w });
      await t('factory ' + w + ': text/plain is 415 and nothing runs', async () => { const r = await fc(w, { 'content-type': 'text/plain' }, body); assert.strictEqual(r.status, 415, 'status ' + r.status); assert(!ran(w)); });
      await t('factory ' + w + ': no content type is 415 and nothing runs', async () => { const r = await fc(w, {}, body); assert.strictEqual(r.status, 415, 'status ' + r.status); assert(!ran(w)); });
      await t('factory ' + w + ': chunked text/plain is 415 and nothing runs', async () => { const r = await new Promise((resolve) => { const u = new URL(base); const rq = http.request({ host: u.hostname, port: u.port, path: '/api/factory/' + w, method: 'POST', headers: { ...K, 'content-type': 'text/plain' } }, (x) => { x.resume(); resolve({ status: x.statusCode }); }); rq.write(body.slice(0, 5)); rq.end(body.slice(5)); }); assert.strictEqual(r.status, 415, 'status ' + r.status); assert(!ran(w)); });
      await t('factory ' + w + ': JSON from another origin is 403 and nothing runs', async () => { const r = await fc(w, { 'content-type': 'application/json', origin: 'http://evil.example' }, body); assert.strictEqual(r.status, 403, 'status ' + r.status); assert(!ran(w)); });
      await t('factory ' + w + ': Sec-Fetch-Site same-site or cross-site is 403 and nothing runs', async () => { for (const v of ['cross-site', 'same-site', 'none']) { const r = await fc(w, { 'content-type': 'application/json', 'sec-fetch-site': v }, body); assert.strictEqual(r.status, 403, v + ' status ' + r.status); } assert(!ran(w)); });
      await t('factory ' + w + ': JSON without the confirm word is 400 and nothing runs', async () => { const r = await fc(w, { 'content-type': 'application/json' }, '{}'); assert.strictEqual(r.status, 400, 'status ' + r.status); assert(!ran(w)); });
      await t('factory ' + w + ': a same-origin JSON request with the confirm word runs the LAB script only', async () => { const r = await fc(w, { 'content-type': 'application/json', origin: 'http://' + hostHdr, 'sec-fetch-site': 'same-origin' }, body); assert.strictEqual(r.status, 200, 'status ' + r.status + ' ' + r.text); assert(ran(w), 'lab script did not run'); });
    }
    await t('the login cookie is HttpOnly and SameSite=Strict', async () => { const r = await fetch(base + '/login?k=' + KEY, { redirect: 'manual' }); const c = r.headers.get('set-cookie') || ''; assert(/studio_k=/.test(c) && /HttpOnly/i.test(c) && /SameSite=Strict/i.test(c), c.replace(KEY, '<key>')); });
    for (const id of ['zz_try_abc', 'zz.try.abc', 'zz--try-abc', 'zz%20try%20abc', 'ZZ-try-abc']) {
      await t('GET /api/bots/' + id + ' is 400', async () => { const r = await call('GET', '/api/bots/' + id); assert.strictEqual(r.status, 400, 'status ' + r.status); });
    }
    await t('GET /api/bots/work-bot is 200', async () => { const r = await call('GET', '/api/bots/work-bot'); assert.strictEqual(r.status, 200); });
    // /api/health without the key is a bare probe; behind `tailscale serve` the tailnet name is allowed only when STUDIO_TAILNET_HOST names it
    await t('/api/health with no key answers only {"status":"ok"} (no root path)', async () => { const r = await raw('GET', '/api/health', {}); assert.strictEqual(r.status, 200); assert.deepStrictEqual(JSON.parse(r.text), { status: 'ok' }); });
    await t('/api/health with the key still returns the full status', async () => { const r = await raw('GET', '/api/health', K); assert.strictEqual(r.status, 200); const j = JSON.parse(r.text); assert('root' in j || 'error' in j, 'no detail: ' + r.text.slice(0, 120)); assert(!('status' in j && Object.keys(j).length === 1)); });
    const TN = 'lemonpepper.tailtest.ts.net';
    await t('tailnet Host is refused while STUDIO_TAILNET_HOST is unset', async () => { delete process.env.STUDIO_TAILNET_HOST; const r = await raw('GET', '/api/health', { host: TN }); assert.strictEqual(r.status, 403); });
    process.env.STUDIO_TAILNET_HOST = TN;
    try {
      await t('tailnet Host is accepted once STUDIO_TAILNET_HOST names it', async () => { const r = await raw('GET', '/api/health', { host: TN }); assert.strictEqual(r.status, 200); });
      await t('another .ts.net Host is still refused', async () => { const r = await raw('GET', '/api/health', { host: 'evil.tailtest.ts.net' }); assert.strictEqual(r.status, 403); });
      const post = (origin) => raw('POST', '/api/approvals/x', { ...K, host: TN, 'content-type': 'application/json', origin }, JSON.stringify({ decision: 'once' }));
      await t('write from https://<tailnet> passes the origin guard (404 no such approval)', async () => { const r = await post('https://' + TN); assert.strictEqual(r.status, 404, 'status ' + r.status); });
      await t('write from another origin through the tailnet name is 403', async () => { const r = await post('https://evil.example'); assert.strictEqual(r.status, 403); });
      await t('write from http://<tailnet> (downgrade) is 403', async () => { const r = await post('http://' + TN); assert.strictEqual(r.status, 403); });
      await t('the login cookie is Secure on the tailnet name and not on loopback', async () => {
        const a = await fetch(base + '/login?k=' + KEY, { redirect: 'manual' }); assert(!/;\s*Secure/i.test(a.headers.get('set-cookie') || ''), 'loopback cookie is Secure');
        const b = await new Promise((resolve, reject) => { const u = new URL(base); const rq = http.request({ host: u.hostname, port: u.port, path: '/login?k=' + KEY, headers: { host: TN } }, (r) => { r.resume(); resolve(r.headers['set-cookie'] || []); }); rq.on('error', reject); rq.end(); });
        assert(/;\s*Secure/i.test(b.join(';')), 'tailnet cookie is not Secure: ' + b.join(';'));
      });
      await t('Factory stop from https://<tailnet> with Sec-Fetch-Site same-origin runs the LAB script', async () => { const r = await raw('POST', '/api/factory/stop', { ...K, host: TN, 'content-type': 'application/json', origin: 'https://' + TN, 'sec-fetch-site': 'same-origin' }, JSON.stringify({ confirm: 'stop' })); assert.strictEqual(r.status, 200, 'status ' + r.status + ' ' + r.text.slice(0, 100)); });
    } finally { delete process.env.STUDIO_TAILNET_HOST; }
  } finally {
    srv.close();
    try { fs.rmdirSync(WORK); } catch {}
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
  }
  console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
