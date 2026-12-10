// lab probe: starts a private Studio copy (own port/data/fake HOME) and GETs /api/file variants
const fs = require('fs'), path = require('path'), cp = require('child_process');
const C = __dirname, LAB = path.join(C, 'lab2'), FH = path.join(C, 'fakehome');
fs.rmSync(LAB, { recursive: true, force: true });
const S = path.join(LAB, 'anthologies', 'harness-engineering-series', 'studio');
fs.mkdirSync(path.dirname(S), { recursive: true });
fs.cpSync(path.join(C, 'studio'), S, { recursive: true, filter: (s) => !/node_modules/.test(s) });
const w = (p, t) => { fs.mkdirSync(path.dirname(path.join(LAB, p)), { recursive: true }); fs.writeFileSync(path.join(LAB, p), t); };
w('.git/config', '[remote "origin"] url=FAKE'); w('a/b/.git/config', 'FAKE'); w('mid/.git/x/y.txt', 'FAKE');
w('.gitignore', 'node_modules'); w('.github/ci.yml', 'on: push'); w('.gitattributes', '* text=auto'); w('README.md', 'hello'); w('.gitmodules', 'x'); w('.gitkeep', '');
fs.mkdirSync(path.join(FH, '.studio', 'secrets'), { recursive: true }); fs.writeFileSync(path.join(FH, '.studio', 'history.txt'), 'FAKEHIST');
// junction from lab into fake ~/.studio and into .git
fs.symlinkSync(path.join(FH, '.studio'), path.join(LAB, 'jstudio'), 'junction');
fs.symlinkSync(path.join(LAB, '.git'), path.join(LAB, 'jgit'), 'junction');
const PORT = 4991, DATA = path.join(C, 'labdata'); fs.rmSync(DATA, { recursive: true, force: true }); fs.mkdirSync(DATA);
const SEC = path.join(C, 'labsec'); fs.mkdirSync(SEC, { recursive: true });
const BOTS = path.join(C, 'labbots'); fs.mkdirSync(BOTS, { recursive: true });
fs.writeFileSync(path.join(BOTS, 'habanero.json'), JSON.stringify({ id: 'habanero', name: 'Hab', model: 'x', tools: ['read_file', 'list_dir', 'write_file'] }));
const SET = path.join(C, 'labset.json'); fs.writeFileSync(SET, JSON.stringify({ port: PORT, host: '127.0.0.1', whlDir: LAB, baseFolders: [LAB] }));
const env = { ...process.env, USERPROFILE: FH, HOME: FH, STUDIO_ROOT: LAB, WHL_ROOT: LAB, STUDIO_PORT: String(PORT), STUDIO_DATA: DATA, STUDIO_BOTS: BOTS, STUDIO_SETTINGS: SET, STUDIO_SECRETS_DIR: SEC };
const KEY = 'ab'.repeat(24); fs.writeFileSync(path.join(SEC, 'studio-key-' + PORT), KEY);
const srv = cp.spawn(process.execPath, ['server.js'], { cwd: S, env, stdio: ['ignore', fs.openSync(path.join(C, 'lab.log'), 'w'), 2] });
console.log('lab server PID', srv.pid);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  try {
    for (let i = 0; i < 40; i++) { try { await fetch(`http://127.0.0.1:${PORT}/`); break; } catch { await sleep(500); } }
    const H = { 'x-studio-key': KEY };
    const get = async (qs) => { const r = await fetch(`http://127.0.0.1:${PORT}/api/file?bot=habanero&path=${qs}`, { headers: H }); const t = await r.text(); return r.status + ' ' + t.slice(0, 90).replace(/\s+/g, ' '); };
    const cases = ['.git', '.git/config', '.GIT/config', '.Git/config', '.GIT', 'a/b/.git/config', 'mid/.git/x/y.txt', '.git%5Cconfig', '.git\\config', '%2e%67it/config', '%2e%67it', '.git./config', '.git.', '.git%20/config', '.git%20', '.git::$DATA', '.git/config::$DATA', '.git::$INDEX_ALLOCATION/config', 'GIT~1/config', '.git~1/config', 'jgit/config', 'jstudio/history.txt', 'jstudio', '../.git/config', 'a/../.git/config', 'a/%2e%2e/.git/config', '%252e%2567it/config',
      '.gitignore', '.github/ci.yml', '.gitattributes', '.gitmodules', '.gitkeep', 'README.md',
      'anthologies/harness-engineering-series/studio/package.json', 'anthologies/harness-engineering-series/studio/server.js', 'anthologies/harness-engineering-series/studio/.GITIGNORE', 'nonexistent.txt'];
    const out = [];
    for (const c of cases) out.push(c.padEnd(60) + ' -> ' + await get(c));
    // short-name check for .git dir
    try { out.push('dir /x: ' + cp.execSync('cmd /c dir /a /x "' + LAB + '"', { encoding: 'utf8' }).split('\n').filter((l) => /GIT/i.test(l)).join(' | ')); } catch (e) { out.push('dir /x failed'); }
    // direct _safe vs fake home
    const safe = require(path.join(S, 'tools', '_safe.js'));
    safe.setFloors([S, path.join(FH, '.studio')]);
    for (const p of ['.studio/history.txt']) { try { safe.safe(FH, p); out.push('_safe(FH,' + p + ') ALLOWED'); } catch (e) { out.push('_safe(FH,' + p + ') refused: ' + e.message.slice(0, 60)); } }
    for (const p of ['.STUDIO/history.txt', '.studio/secrets/k', '.studio\\..\\.studio/history.txt']) { try { safe.safe(FH, p); out.push('_safe(FH,' + p + ') ALLOWED'); } catch (e) { out.push('_safe(FH,' + p + ') refused: ' + e.message.slice(0, 60)); } }
    // file tools via safe: write_file new under .git
    for (const p of ['.git/new.txt', '.GIT/hooks/x', 'ok-new.txt']) { try { safe.safe(LAB, p); out.push('_safe(LAB,' + p + ') ALLOWED'); } catch (e) { out.push('_safe(LAB,' + p + ') refused: ' + e.message.slice(0, 60)); } }
    // list_dir tool: does root listing show .git entry? (listing names is not a path read)
    out.push('list_dir root: ' + JSON.stringify(require(path.join(S, 'tools', 'list_dir.js')).run({ path: '.' }, { root: LAB })).slice(0, 300));
    try { out.push('list_dir .git: ' + JSON.stringify(require(path.join(S, 'tools', 'list_dir.js')).run({ path: '.git' }, { root: LAB }))); } catch (e) { out.push('list_dir .git refused: ' + e.message.slice(0, 60)); }
    try { out.push('read_file .git/config: ' + JSON.stringify(require(path.join(S, 'tools', 'read_file.js')).run({ path: '.git/config' }, { root: LAB, sha: () => '' }))); } catch (e) { out.push('read_file .git/config refused: ' + e.message.slice(0, 60)); }
    try { out.push('write_file .git/x: ' + JSON.stringify(require(path.join(S, 'tools', 'write_file.js')).run({ path: '.git/x', content: 'y' }, { root: LAB, sha: () => '' }))); } catch (e) { out.push('write_file .git/x refused: ' + e.message.slice(0, 60)); }
    fs.writeFileSync(path.join(C, 'probe-out.txt'), new Date().toISOString() + '\n' + out.join('\n'));
    console.log(out.join('\n'));
  } finally {
    srv.kill();
    try { fs.rmdirSync(path.join(LAB, 'jstudio')); fs.rmdirSync(path.join(LAB, 'jgit')); } catch (e) { console.log('junction rm', e.message); }
    await sleep(500); fs.rmSync(LAB, { recursive: true, force: true });
  }
})();
