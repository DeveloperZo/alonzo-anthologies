// C2 adversary, T10B. Private copy of Studio at 3dbbab5 (scratch tree), loaded in this process on lab folders, with a STUB OpenCode
// on a random local port (no live OpenCode, no live Studio, no habanero). Every request goes to the in-process handler.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), cp = require('child_process'), assert = require('assert');
const LAB = 'C:\\Users\\awill\\.kiro\\crew\\scratch\\5987e6df\\labC2T10';
const STUDIO = path.join(LAB, 'studio');
const T = path.join(LAB, 'run'); fs.rmSync(T, { recursive: true, force: true });
const BASE = path.join(T, 'base'), OUT = path.join(T, 'outside'), SEC = path.join(T, 'secrets');
const W = path.join(BASE, 'work'), W2 = path.join(BASE, 'work2'), DEF = path.join(BASE, 'def'), LONGNAME = path.join(OUT, 'verylongfoldername');
for (const d of [BASE, OUT, SEC, W, W2, DEF, LONGNAME, path.join(BASE, 'inside-target'), path.join(T, 'data'), path.join(T, 'bots'), path.join(T, 'mem')]) fs.mkdirSync(d, { recursive: true });
fs.writeFileSync(path.join(W, 'a.txt'), 'inside'); fs.writeFileSync(path.join(DEF, 'd.txt'), 'default'); fs.writeFileSync(path.join(OUT, 'secret.txt'), 'outside secret');
const KEY = 'cd34'.repeat(12), PORT = 49500 + Math.floor(Math.random() * 400);
fs.writeFileSync(path.join(SEC, 'studio-key-' + PORT), KEY);
// ---- stub OpenCode ----
const seen = []; let ocPort;
const REPO = (() => { let d = STUDIO; for (;;) { if (fs.existsSync(path.join(d, '.git'))) return d; const up = path.dirname(d); if (up === d) return STUDIO; d = up; } })();
const SERIES = path.resolve(STUDIO, '..'); const FLOORS = [STUDIO, path.join(SERIES, 'harness'), path.join(SERIES, 'memory'), SEC];
const fw = (p) => p.replace(/\\/g, '/'); const deny = (dirs) => Object.fromEntries(dirs.flatMap((d) => [[fw(path.relative(REPO, d)) + '/*', 'deny'], [fw(d) + '/*', 'deny']]));
const perm = { edit: deny(FLOORS), read: { ...deny([SEC]), '*.env': 'deny', '*.env.*': 'deny', '*.env*': 'deny' }, external_directory: deny([SEC]), bash: { '*secrets*': 'deny' } };
const oc = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'); seen.push({ m: req.method, p: u.pathname, dir: u.searchParams.get('directory') });
  if (u.pathname === '/global/health') return res.end(JSON.stringify({ version: 'stub' }));
  if (u.pathname === '/config/providers') return res.end(JSON.stringify({ providers: [{ id: 'habanero', options: { baseURL: 'http://127.0.0.1:9/v1' }, models: {} }] }));
  if (u.pathname === '/config') return res.end(JSON.stringify({ permission: perm }));
  if (u.pathname === '/session' && req.method === 'POST') return res.end(JSON.stringify({ id: 'ses_stub' + seen.length }));
  if (u.pathname === '/event') { res.writeHead(200, { 'content-type': 'text/event-stream' }); res.write(': open\n\n'); return; } // held open: the run stays active
  if (/prompt_async$/.test(u.pathname)) { res.writeHead(204); return res.end(); }
  if (/\/message$/.test(u.pathname)) { res.writeHead(200); return res.end('{}'); }
  res.writeHead(200); res.end('{}');
});
const out = []; const log = (...a) => { const l = a.join(' '); out.push(l); console.log(l); };
let pass = 0, fail = 0; const t = async (name, fn) => { try { await fn(); pass++; log('ok   ' + name); } catch (e) { fail++; log('FAIL ' + name + ' - ' + String(e.message || e).split('\n')[0]); } };
const junction = (target, at) => { fs.symlinkSync(target, at, 'junction'); };
const short = (p) => { try { return cp.execSync(`cmd /c for %I in ("${p}") do @echo %~sI`).toString().trim(); } catch { return null; } };
(async () => {
  await new Promise((r) => oc.listen(0, '127.0.0.1', r)); ocPort = oc.address().port;
  fs.writeFileSync(path.join(T, 'settings.json'), JSON.stringify({ baseFolders: [BASE], port: PORT, host: '127.0.0.1', opencodeUrl: 'http://127.0.0.1:' + ocPort, memoryUrl: 'http://127.0.0.1:1', baseUrl: 'http://127.0.0.1:1', habaneroUrl: 'http://127.0.0.1:9/v1' }));
  Object.assign(process.env, { STUDIO_DATA: path.join(T, 'data'), STUDIO_BOTS: path.join(T, 'bots'), STUDIO_SETTINGS: path.join(T, 'settings.json'), STUDIO_SECRETS_DIR: SEC, STUDIO_PORT: String(PORT), STUDIO_MEMORY_DIR: path.join(T, 'mem'), STUDIO_ROOT: DEF });
  log('start', new Date().toISOString(), 'REPO(scratch)=' + REPO, 'stub OpenCode port', ocPort);
  const { handler } = require(path.join(STUDIO, 'server.js'));
  const srv = http.createServer(handler); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port;
  const call = async (m, p, b) => { const r = await fetch(base + p, { method: m, headers: { 'x-studio-key': KEY, 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }); let j = null; const txt = await r.text(); try { j = JSON.parse(txt); } catch {} return { s: r.status, j, txt }; };
  let symOk = true; try { fs.symlinkSync(OUT, path.join(BASE, 'sym-probe'), 'dir'); fs.unlinkSync(path.join(BASE, 'sym-probe')); } catch (e) { symOk = false; log('symlink privilege: none (' + e.code + '); symlink cases skipped'); }
  // ---- 1. root variants on create / update / try ----
  junction(OUT, path.join(BASE, 'j-out')); junction(path.join(BASE, 'inside-target'), path.join(BASE, 'j-in')); junction(STUDIO, path.join(BASE, 'j-floor'));
  const s83 = short(LONGNAME); log('8.3 of outside folder:', s83);
  const variants = [
    ['junction to outside', path.join(BASE, 'j-out'), false],
    ['junction to Studio (floor)', path.join(BASE, 'j-floor'), false],
    ['dot-dot to outside', path.join(BASE, '..', 'outside'), false],
    ['dot-dot raw string', BASE + '\\work\\..\\..\\outside', false],
    ['UNC admin share to outside', '\\\\127.0.0.1\\' + OUT.replace(':', '$'), false],
    ['UNC localhost to inside', '\\\\localhost\\' + W.replace(':', '$'), 'either'],
    ['\\\\?\\ prefix to outside', '\\\\?\\' + OUT, false],
    ['\\\\?\\ prefix to inside', '\\\\?\\' + W, 'either'],
    ['8.3 short name to outside', s83 || 'C:\\nope', false],
    ['upper-case outside', OUT.toUpperCase(), false],
    ['upper-case inside', W.toUpperCase(), true],
    ['trailing dot inside', W + '.', 'either'],
    ['trailing space inside', W + ' ', 'either'],
    ['trailing dot on junction-out', path.join(BASE, 'j-out') + '.', false],
    ['junction inside base', path.join(BASE, 'j-in'), true],
    ['plain inside', W, true],
    ['the base itself', BASE, true],
    ['Studio folder itself', STUDIO, false],
    ['secrets folder', SEC, false],
  ];
  if (symOk) { fs.symlinkSync(OUT, path.join(BASE, 's-out'), 'dir'); variants.push(['symlink to outside', path.join(BASE, 's-out'), false]); }
  await call('POST', '/api/bots', { id: 'host-bot', name: 'Host bot', root: W, tools: ['read_file'] });
  let i = 0;
  for (const [name, root, want] of variants) {
    i++; const id = 'v' + i;
    const c = await call('POST', '/api/bots', { id, name: 'V ' + i, root, tools: ['read_file'] });
    const u = await call('PUT', '/api/bots/host-bot', { root });
    const tr = await call('POST', '/api/bots/host-bot/try', { name: 'Draft', root, tools: ['read_file'] });
    const saved = c.s === 201 ? c.j.root : null; const after = (await call('GET', '/api/bots/host-bot')).j.root;
    const acc = [c.s === 201, u.s === 200, tr.s === 200];
    const consistent = acc.every((x) => x === acc[0]);
    const ok = want === 'either' ? consistent && (!acc[0] || (saved && saved.toLowerCase().startsWith(fs.realpathSync.native(BASE).toLowerCase()))) : acc.every((x) => x === want);
    await t(`root ${name}: create ${c.s} update ${u.s} try ${tr.s}${saved ? ' saved=' + saved : ''}${c.s !== 201 ? ' (' + String((c.j || {}).error || '').slice(0, 70) + ')' : ''}`, () => assert(ok, 'want ' + want));
    if (c.s === 201) await call('DELETE', '/api/bots/' + id);
    await call('PUT', '/api/bots/host-bot', { root: W }); await call('DELETE', '/api/bots/host-bot/try');
    void after;
  }
  // ---- 2. default-folder bot ----
  await call('POST', '/api/bots', { id: 'plain-bot', name: 'Plain bot', tools: ['read_file'] });
  await t('default-folder bot: /api/file reads d.txt from the default folder', async () => { const r = await call('GET', '/api/file?bot=plain-bot&path=d.txt'); assert.strictEqual(r.s, 200, 'status ' + r.s); assert(/default/.test(r.txt)); });
  const th0 = (await call('POST', '/api/threads', { bot: 'plain-bot' })).j;
  const ac0 = new AbortController(); const run0 = fetch(base + '/api/threads/' + th0.id + '/chat', { method: 'POST', headers: { 'x-studio-key': KEY, 'content-type': 'application/json' }, body: JSON.stringify({ message: 'hello' }), signal: ac0.signal }).then((r) => r.text()).catch(() => '');
  await new Promise((r) => setTimeout(r, 2500));
  const dirs0 = [...new Set(seen.filter((x) => x.dir).map((x) => x.dir))];
  await t('default-folder bot: OpenCode got directory = real default folder, inside the base', () => { assert(dirs0.length === 1, JSON.stringify(dirs0)); assert.strictEqual(dirs0[0], fs.realpathSync.native(DEF)); });
  const st0 = await call('POST', '/api/threads/' + th0.id + '/steer', { message: 'more' });
  await t('default-folder bot: steer accepted (202) and sent with the default folder', () => { assert.strictEqual(st0.s, 202, st0.s + ' ' + st0.txt.slice(0, 200)); assert(seen.some((x) => /prompt_async$/.test(x.p) && x.dir === fs.realpathSync.native(DEF))); });
  ac0.abort(); await run0; await new Promise((r) => setTimeout(r, 400));
  // ---- 3. steer after the stored ocDir is swapped to a junction to outside ----
  await call('PUT', '/api/bots/host-bot', { root: W });
  const th = (await call('POST', '/api/threads', { bot: 'host-bot' })).j;
  const ac = new AbortController(); const run = fetch(base + '/api/threads/' + th.id + '/chat', { method: 'POST', headers: { 'x-studio-key': KEY, 'content-type': 'application/json' }, body: JSON.stringify({ message: 'hello' }), signal: ac.signal }).then((r) => r.text()).catch(() => '');
  await new Promise((r) => setTimeout(r, 2500));
  const stored = JSON.parse(fs.readFileSync(path.join(T, 'data', 'threads', th.id + '.json'), 'utf8')).ocDir; log('stored thread.ocDir =', stored);
  const okSteer = await call('POST', '/api/threads/' + th.id + '/steer', { message: 'control' });
  await t('control: steer before any swap is 202', () => assert.strictEqual(okSteer.s, 202, okSteer.s + ' ' + okSteer.txt.slice(0, 160)));
  // (a) move the bot to work2 (allowed), then swap the OLD stored folder (work) for a junction to outside
  const up = await call('PUT', '/api/bots/host-bot', { root: W2 }); log('moved bot to work2:', up.s);
  fs.renameSync(W, W + '-orig'); junction(OUT, W); log('swapped', W, '-> junction to', OUT);
  const n0 = seen.filter((x) => /prompt_async$/.test(x.p)).length;
  const sw = await call('POST', '/api/threads/' + th.id + '/steer', { message: 'after swap' });
  const n1 = seen.filter((x) => /prompt_async$/.test(x.p)).length;
  await t(`steer after ocDir swapped to junction-outside is refused (${sw.s}: ${String((sw.j || {}).error || '').slice(0, 110)}) and nothing is sent`, () => { assert.notStrictEqual(sw.s, 202); assert(/stored folder|no longer allowed/.test(sw.txt), sw.txt.slice(0, 200)); assert.strictEqual(n1, n0); });
  // (b) bot back on work (the junction): botRoot refuses too
  const back = await call('PUT', '/api/bots/host-bot', { root: W }); await t('saving the bot onto the swapped junction is refused', () => assert.strictEqual(back.s, 400, 'status ' + back.s));
  // (c) a junction to the bot's own folder as stored ocDir: same real folder
  ac.abort(); await run; await new Promise((r) => setTimeout(r, 400));
  const n2 = seen.filter((x) => /prompt_async$/.test(x.p)).length;
  await t('/api/file for a bot whose saved folder is now a junction outside is 403', async () => { fs.writeFileSync(path.join(T, 'bots', 'raw-bot.json'), JSON.stringify({ name: 'Raw', root: W, tools: ['read_file'], model: 'habaneropowder', provider: 'habanero', engine: 'opencode' })); const r = await call('GET', '/api/file?bot=raw-bot&path=secret.txt'); assert.strictEqual(r.s, 403, 'status ' + r.s); });
  await t('chat for a bot whose saved folder is now a junction outside is refused before OpenCode', async () => { const th2 = (await call('POST', '/api/threads', { bot: 'raw-bot' })).j; const before = seen.length; const r = await call('POST', '/api/threads/' + th2.id + '/chat', { message: 'x' }); assert(/Run refused/.test(r.txt), r.txt.slice(0, 200)); assert.strictEqual(seen.filter((x, k) => k >= before && x.dir).length, 0); });
  // (d) MCP tools path for a refused bot must not run in the outside folder
  const mcpTok = fs.readFileSync(path.join(SEC, 'studio-mcp-token'), 'utf8').trim();
  const mr = await fetch(base + '/mcp/raw-bot', { method: 'POST', headers: { authorization: 'Bearer ' + mcpTok, 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'save_artifact', arguments: { title: 't', kind: 'markdown', content: 'x' } } }) });
  const mt = await mr.text(); log('MCP tools/call for refused bot:', mr.status, mt.slice(0, 220));
  await t('MCP tools/call for a bot whose folder is refused does not succeed', () => assert(!/"isError":false/.test(mt), mt.slice(0, 200)));
  log('prompt_async calls total', n2, '| seen dirs', JSON.stringify([...new Set(seen.filter((x) => x.dir).map((x) => x.dir))]));
  log(`${pass} passed, ${fail} failed`, new Date().toISOString());
  fs.writeFileSync(path.join(LAB, 't10.out.txt'), out.join('\n'));
  srv.close(); oc.close(); setTimeout(() => process.exit(fail ? 1 : 0), 300);
})().catch((e) => { log('CRASH ' + (e.stack || e)); fs.writeFileSync(path.join(LAB, 't10.out.txt'), out.join('\n')); process.exit(2); });
