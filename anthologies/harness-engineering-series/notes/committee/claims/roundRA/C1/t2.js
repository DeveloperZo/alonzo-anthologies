const http = require('http'), fs = require('fs'), cp = require('child_process');
const L = 'F:\\Programming\\_lab_rac1', PORT = 4391;
const key = fs.readFileSync(L + '\\secrets\\studio-key-' + PORT, 'utf8').trim();
function rq(method, p, body) { return new Promise((ok) => { const d = body === undefined ? null : JSON.stringify(body); const r = http.request({ host: '127.0.0.1', port: PORT, path: p, method, headers: { 'x-studio-key': key, ...(d ? { 'content-type': 'application/json', 'content-length': Buffer.byteLength(d) } : {}) } }, (res) => { let s = ''; res.on('data', (c) => s += c); res.on('end', () => ok({ s: res.statusCode, b: s })); }); r.on('error', (e) => ok({ s: 0, b: String(e) })); if (d) r.write(d); r.end(); }); }
const out = []; const log = (...a) => { const l = a.join(' '); console.log(l); out.push(l); };
const sh = (c) => { try { return cp.execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(); } catch (e) { return 'ERR ' + String(e.stderr || e.message).trim().slice(0, 100); } };
const B = L + '\\bases\\base1', O = L + '\\outside\\secret';
fs.mkdirSync(L + '\\outside\\a_long_outside_folder', { recursive: true }); fs.mkdirSync(B + '\\inside', { recursive: true }); fs.mkdirSync(L + '\\bases\\base1x', { recursive: true });
log('TIME', new Date().toISOString());
log('mklink J out', sh(`cmd /c mklink /J "${B}\\jout" "${O}"`));
log('mklink J in', sh(`cmd /c mklink /J "${B}\\jin" "${B}\\inside"`));
log('mklink J chain (jout2 -> jout)', sh(`cmd /c mklink /J "${B}\\jchain" "${B}\\jout"`));
log('mklink D symlink', sh(`cmd /c mklink /D "${B}\\sym" "${O}"`));
const short = sh(`cmd /c for %I in ("${L}\\outside\\a_long_outside_folder") do @echo %~sI`); log('8.3 of outside long folder:', short);
const cases = {
  'plain inside': B + '\\inside', 'plain outside': O, 'sibling prefix base1x': L + '\\bases\\base1x',
  'junction->outside': B + '\\jout', 'junction->outside subpath': B + '\\jout\\', 'junction->inside': B + '\\jin', 'junction chain': B + '\\jchain', 'symlink->outside': B + '\\sym',
  '.. escape': B + '\\inside\\..\\..\\..\\outside\\secret', '.. stays inside': B + '\\inside\\..\\sub',
  'case differs': B.toUpperCase() + '\\INSIDE', 'trailing dot': B + '\\inside.', 'trailing space': B + '\\inside ', 'trailing dot on outside': O + '.',
  'UNC admin share outside': '\\\\127.0.0.1\\F$\\Programming\\_lab_rac1\\outside\\secret', 'UNC admin share inside': '\\\\127.0.0.1\\F$\\Programming\\_lab_rac1\\bases\\base1\\inside', 'UNC localhost': '\\\\localhost\\F$\\Programming\\_lab_rac1\\outside\\secret',
  '\\\\?\\ outside': '\\\\?\\' + O, '\\\\?\\ inside': '\\\\?\\' + B + '\\inside', 'forward slashes outside': O.replace(/\\/g, '/'),
};
if (short && !short.startsWith('ERR')) cases['8.3 outside'] = short;
const sl = sh(`cmd /c for %I in ("${B}\\inside") do @echo %~sI`); log('8.3 inside', sl); if (sl && !sl.startsWith('ERR')) cases['8.3 inside'] = sl;
(async () => {
  let n = 0;
  for (const [k, root] of Object.entries(cases)) {
    n++; const id = 'test-r2-' + n;
    const c = await rq('POST', '/api/bots', { name: 'R2 ' + n, id, tools: ['read_file'], root });
    const t = await rq('POST', '/api/bots/r2try' + n + '/try', { name: 'Draft', tools: ['read_file'], root });
    const saved = c.s === 201 ? (JSON.parse(c.b).root || '') : '';
    // update path: create a clean bot then PUT root
    const cc = await rq('POST', '/api/bots', { name: 'R2u ' + n, id: 'test-r2u-' + n, tools: ['read_file'] });
    const u = await rq('PUT', '/api/bots/test-r2u-' + n, { root });
    log(`R2 [${k}] create ${c.s} try ${t.s} update ${u.s} | saved root=${saved || (JSON.parse(u.b||'{}').root||'')} | ${c.s !== 201 ? (JSON.parse(c.b).error || '').slice(0, 70) : ''}`);
  }
  // time of check: save with a real directory, then swap for junction to outside
  fs.mkdirSync(B + '\\sub_toctou', { recursive: true });
  const tc = await rq('POST', '/api/bots', { name: 'R2 toctou', id: 'test-r2-toctou', tools: ['read_file'], root: B + '\\sub_toctou' }); log('R2 toctou create', tc.s, 'root', JSON.parse(tc.b).root);
  fs.rmdirSync(B + '\\sub_toctou'); log('swap to junction', sh(`cmd /c mklink /J "${B}\\sub_toctou" "${O}"`));
  const g = await rq('GET', '/api/bots/test-r2-toctou'); log('R2 toctou: bot still saved with root', JSON.parse(g.b).root, '(realpath now:', fs.realpathSync.native(B + '\\sub_toctou') + ')');
  const u2 = await rq('PUT', '/api/bots/test-r2-toctou', { purpose: 'edit after swap' }); log('R2 toctou: PUT other field after swap', u2.s, (u2.b.match(/"error":"[^"]*"/) || [''])[0].slice(0, 100));
  const t2 = await rq('POST', '/api/bots/r2toctou/try', { name: 'Draft', tools: ['read_file'], root: B + '\\sub_toctou' }); log('R2 toctou: try with swapped root', t2.s);
  fs.writeFileSync(L + '\\out2.txt', out.join('\n'));
})();
