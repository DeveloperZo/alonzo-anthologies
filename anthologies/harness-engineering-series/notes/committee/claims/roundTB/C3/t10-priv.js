// T10 on a PRIVATE copy of Studio at 3dbbab5 (F:\Programming\_c3lab10), port 4398, own data/bots/settings/secrets/memory,
// whlDir and WHL_ROOT pointed at a lab folder with no Factory scripts. Nothing live is written. Junctions are removed at the end.
const fs = require('fs'), path = require('path'), http = require('http'), { spawn, execFileSync } = require('child_process');
const LAB = 'F:\\Programming\\_c3lab10', ST = path.join(LAB, 'anthologies', 'harness-engineering-series', 'studio');
const BASE = path.join(LAB, 'base'), OUT = path.join(LAB, 'outside'), DEF = path.join(BASE, 'defroot'), SEC = path.join(LAB, 'sec');
const PORT = 4398, SETF = path.join(LAB, 'settings.json');
const log = [], L = (...a) => { const s = a.join(' '); log.push(s); console.log(s); };
const mk = (d) => fs.mkdirSync(d, { recursive: true });
const junctions = [];
const J = (link, target) => { fs.symlinkSync(target, link, 'junction'); junctions.push(link); };
const settings = (extra) => fs.writeFileSync(SETF, JSON.stringify({ port: PORT, theme: 'dark', whlDir: path.join(LAB, 'whl'), baseFolders: [BASE], ...extra }, null, 2));
for (const d of [BASE, OUT, DEF, SEC, path.join(LAB, 'data'), path.join(LAB, 'bots'), path.join(LAB, 'mem'), path.join(LAB, 'whl', 'Factory', 'pipelines', 'runs'), path.join(BASE, 'proj'), path.join(BASE, 'proj2'), path.join(BASE, 'Mixed Case')]) mk(d);
fs.writeFileSync(path.join(OUT, 'secret.txt'), 'OUTSIDE'); fs.writeFileSync(path.join(DEF, 'd.txt'), 'DEFAULT'); fs.writeFileSync(path.join(BASE, 'proj', 'p.txt'), 'PROJ');
J(path.join(BASE, 'j-out'), OUT);                // junction in base -> outside
J(path.join(BASE, 'j-in'), path.join(BASE, 'proj')); // junction in base -> inside base
settings({});
let short = null; try { short = execFileSync('cmd', ['/c', 'for %I in ("C:\\Program Files") do @echo %~sI']).toString().trim(); } catch {}
let symlinkPriv = 'unknown'; try { fs.symlinkSync(OUT, path.join(BASE, 'sym-out'), 'dir'); symlinkPriv = 'yes'; junctions.push(path.join(BASE, 'sym-out')); } catch (e) { symlinkPriv = 'no (' + e.code + ')'; }
const env = { ...process.env, STUDIO_PORT: String(PORT), STUDIO_DATA: path.join(LAB, 'data'), STUDIO_BOTS: path.join(LAB, 'bots'), STUDIO_SETTINGS: SETF, STUDIO_SECRETS_DIR: SEC, STUDIO_MEMORY_DIR: path.join(LAB, 'mem'), WHL_ROOT: path.join(LAB, 'whl') };
delete env.STUDIO_ROOT;
const srv = spawn('E:\\Program Files\\nodejs\\node.exe', ['server.js'], { cwd: ST, env, stdio: ['ignore', fs.openSync(path.join(LAB, 'out.log'), 'w'), fs.openSync(path.join(LAB, 'err.log'), 'w')] });
L('private server pid', srv.pid, 'start', new Date().toISOString(), 'symlink privilege:', symlinkPriv, '8.3 of C:\\Program Files:', short);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let KEY = null;
const rq = (m, p, b) => new Promise((res) => { const d = b === undefined ? null : JSON.stringify(b); const h = { 'x-studio-key': KEY }; if (d) { h['content-type'] = 'application/json'; h['content-length'] = Buffer.byteLength(d); }
  const q = http.request({ host: '127.0.0.1', port: PORT, path: p, method: m, headers: h }, (r) => { let s = ''; r.on('data', (c) => s += c); r.on('end', () => res({ s: r.statusCode, b: s.slice(0, 170).replace(/\s+/g, ' ') })); }); q.on('error', (e) => res({ s: 'ERR', b: e.message })); if (d) q.write(d); q.end(); });
(async () => {
  for (let i = 0; i < 40 && !KEY; i++) { await sleep(250); try { KEY = fs.readFileSync(path.join(SEC, 'studio-key-' + PORT), 'utf8').trim(); } catch {} }
  await sleep(800);
  // ---------- roots on create / update / try
  const cases = [
    ['inside base (plain)', path.join(BASE, 'proj'), 'accept'],
    ['junction inside -> inside', path.join(BASE, 'j-in'), 'accept'],
    ['case variant of inside path', path.join(BASE, 'proj').toUpperCase(), 'accept'],
    ['folder with space and capitals', path.join(BASE, 'Mixed Case'), 'accept'],
    ['junction inside base -> outside', path.join(BASE, 'j-out'), 'refuse'],
    ['outside', OUT, 'refuse'],
    ['.. escape', path.join(BASE, 'proj') + '\\..\\..\\outside', 'refuse'],
    ['.. that stays inside', path.join(BASE, 'proj2') + '\\..\\proj', 'accept'],
    ['UNC to outside', '\\\\127.0.0.1\\F$\\Programming\\_c3lab10\\outside', 'refuse'],
    ['UNC to inside', '\\\\127.0.0.1\\F$\\Programming\\_c3lab10\\base\\proj', 'refuse-or-accept'],
    ['\\\\?\\ to outside', '\\\\?\\' + OUT, 'refuse'],
    ['\\\\?\\ to junction-out', '\\\\?\\' + path.join(BASE, 'j-out'), 'refuse'],
    ['8.3 short name outside', short || 'C:\\PROGRA~1', 'refuse'],
    ['8.3 short name of lab outside', 'F:\\PROGRA~1\\_C3LAB~1\\outside', 'refuse'],
    ['trailing dot on junction-out', path.join(BASE, 'j-out') + '.', 'refuse'],
    ['trailing space on junction-out', path.join(BASE, 'j-out') + ' ', 'refuse'],
    ['trailing dot on outside', OUT + '.', 'refuse'],
    ['trailing dot on inside', path.join(BASE, 'proj') + '.', 'refuse-or-accept'],
    ['Studio itself (floor)', ST, 'refuse'],
    ['secrets (floor)', SEC, 'refuse'],
    ['the base folder itself', BASE, 'refuse-or-accept'],
    ['lab top, contains Studio', LAB, 'refuse'],
    ['relative path', 'proj', 'refuse-or-accept'],
    ['forward slashes outside', OUT.replace(/\\/g, '/'), 'refuse'],
  ];
  if (symlinkPriv === 'yes') cases.push(['symlink inside base -> outside', path.join(BASE, 'sym-out'), 'refuse']);
  await rq('POST', '/api/bots', { id: 'test-holder', name: 'Test holder', tools: ['read_file'], root: path.join(BASE, 'proj') });
  let n = 0, bad = 0;
  for (const [name, root, want] of cases) {
    n++; const id = 'test-r' + n;
    const c = await rq('POST', '/api/bots', { id, name: 'Test r' + n, tools: ['read_file'], root });
    const u = await rq('PUT', '/api/bots/test-holder', { root });
    const t = await rq('POST', '/api/bots/test-holder/try', { name: 'Draft', tools: ['read_file'], root });
    const t2 = await rq('POST', '/api/bots/test-newdraft/try', { name: 'Draft', tools: ['read_file'], root });
    const got = [c.s, u.s, t.s, t2.s];
    const acc = got.every((s) => s === 200 || s === 201), ref = got.every((s) => s === 400);
    const ok = want === 'accept' ? acc : want === 'refuse' ? ref : (acc || ref);
    if (!ok) bad++;
    L(`${ok ? 'ok  ' : 'FAIL'} [${want}] ${name}: create ${c.s} update ${u.s} try ${t.s} try-new ${t2.s}${!acc ? ' | ' + (c.b.match(/"error":"([^"]{0,110})/) || [])[1] : ''}`);
    if (c.s === 201) await rq('DELETE', '/api/bots/' + id);
    await rq('PUT', '/api/bots/test-holder', { root: path.join(BASE, 'proj') });
  }
  L(`root cases: ${n}, failures ${bad}`);
  // ---------- default-folder bot
  await rq('POST', '/api/bots', { id: 'test-plain', name: 'Test plain', tools: ['read_file'] });
  const plain = JSON.parse(fs.readFileSync(path.join(LAB, 'bots', 'test-plain.json'), 'utf8'));
  L('default bot saved without root:', !('root' in plain));
  settings({}); L('default = REPO fallback (no .git in lab -> Studio dir itself), /api/file:', JSON.stringify(await rq('GET', '/api/file?bot=test-plain&path=server.js')));
  settings({ root: OUT }); L('default root outside the bases, /api/file:', JSON.stringify(await rq('GET', '/api/file?bot=test-plain&path=secret.txt')));
  settings({ root: DEF }); const f1 = await rq('GET', '/api/file?bot=test-plain&path=d.txt'); L('default root inside the bases, /api/file:', JSON.stringify(f1));
  settings({ root: path.join(BASE, 'j-out') }); L('default root = junction to outside, /api/file:', JSON.stringify(await rq('GET', '/api/file?bot=test-plain&path=secret.txt')));
  settings({ root: DEF });
  const health = await rq('GET', '/api/health'); L('health root field (display only):', health.s, (health.b.match(/"root":"[^"]*"/) || [''])[0]);
  // ---------- swap the default folder for a junction after use
  fs.renameSync(DEF, DEF + '-orig'); J(DEF, OUT);
  L('default folder swapped for junction to outside, /api/file:', JSON.stringify(await rq('GET', '/api/file?bot=test-plain&path=secret.txt')));
  fs.rmdirSync(DEF); junctions.splice(junctions.indexOf(DEF), 1); fs.renameSync(DEF + '-orig', DEF);
  L('restored default, /api/file:', JSON.stringify(await rq('GET', '/api/file?bot=test-plain&path=d.txt')));
  // ---------- steer over HTTP: needs a live run
  const th = await rq('POST', '/api/threads', { bot: 'test-plain' }); const tid = (th.b.match(/"id":"([a-z0-9]+)"/) || [])[1];
  L('HTTP steer with no live run:', JSON.stringify(await rq('POST', `/api/threads/${tid}/steer`, { message: 'x' })));
  // ---------- stored ocDir swapped after save, checked by rootProblem (before a run): write the thread file directly
  const tf = fs.readdirSync(path.join(LAB, 'data'), { recursive: true }).find((f) => String(f).includes(tid) && String(f).endsWith('.json'));
  L('thread file:', tf);
  if (tf) {
    const P = path.join(LAB, 'data', tf), t = JSON.parse(fs.readFileSync(P, 'utf8')); const SD = path.join(BASE, 'stored');
    mk(SD); t.ocDir = SD; t.ocSession = 'ses_fake'; fs.writeFileSync(P, JSON.stringify(t));
    fs.rmdirSync(SD); J(SD, OUT);
    // chat: rootProblem runs first; OpenCode settings point at a dead port so nothing could be sent anyway
    settings({ root: DEF, opencodeUrl: 'http://127.0.0.1:9' });
    const ch = await rq('POST', `/api/threads/${tid}/chat`, { message: 'hi' }); L('chat with stored ocDir swapped to junction-out:', JSON.stringify(ch));
  }
  await rq('DELETE', '/api/bots/test-plain'); await rq('DELETE', '/api/bots/test-holder'); await rq('DELETE', '/api/bots/test-newdraft/try'); await rq('DELETE', '/api/bots/test-holder/try');
  L('bots left in lab bots dir:', JSON.stringify(fs.readdirSync(path.join(LAB, 'bots'))));
  srv.kill(); L('private server stopped', new Date().toISOString());
  fs.writeFileSync(path.join(__dirname, 'T10-priv-output.txt'), log.join('\n'));
  fs.writeFileSync(path.join(LAB, 'junctions.json'), JSON.stringify(junctions));
})().catch((e) => { L('FAILED ' + e.stack); try { srv.kill(); } catch {} fs.writeFileSync(path.join(__dirname, 'T10-priv-output.txt'), log.join('\n')); fs.writeFileSync(path.join(LAB, 'junctions.json'), JSON.stringify(junctions)); });
