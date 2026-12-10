const fs = require('fs'), path = require('path'), cp = require('child_process');
const L = 'C:\\Users\\awill\\AppData\\Local\\Temp\\c3lab';
const KEY = fs.readFileSync(L + '\\sec\\studio-key-4399', 'utf8').trim();
const OUT = process.argv[2];
const api = async (m, p, b) => { const r = await fetch('http://127.0.0.1:4399' + p, { method: m, headers: { 'x-studio-key': KEY, 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }); let j; const t = await r.text(); try { j = JSON.parse(t); } catch { j = t.slice(0, 120); } return { s: r.status, j }; };
const lines = []; const log = (x) => { lines.push(x); console.log(x); };
const short = (r) => r.s + ' ' + JSON.stringify(r.j.error || r.j.root || r.j.id || r.j).slice(0, 150);
(async () => {
const B = L + '\\base', OUTSIDE = L + '\\outside';
const sh = (c) => { try { cp.execSync(c, { stdio: 'pipe', shell: 'cmd.exe' }); return 'ok'; } catch (e) { return 'FAIL ' + String(e.stderr || e.message).slice(0, 80).trim(); } };
fs.mkdirSync(OUTSIDE, { recursive: true }); fs.writeFileSync(OUTSIDE + '\\secret.txt', 'x');
fs.mkdirSync(B + '\\inA\\sub', { recursive: true });
log('mk jOut ' + sh(`mklink /J "${B}\\jOut" "${OUTSIDE}"`));
log('mk jIn ' + sh(`mklink /J "${B}\\jIn" "${B}\\inA"`));
log('mk jSub (junction to in-base subfolder) ' + sh(`mklink /J "${B}\\jSub" "${B}\\inA\\sub"`));
log('mk symD ' + sh(`mklink /D "${B}\\symOut" "${OUTSIDE}"`));
log('mk jchain (junction in base -> junction -> outside) ' + sh(`mklink /J "${B}\\jChain" "${B}\\jOut"`));
log('mk jInsideTarget (junction under inA to outside) ' + sh(`mklink /J "${B}\\inA\\sub\\jx" "${OUTSIDE}"`));
log('mk jOutToBase (junction outside -> base/inA, path given via outside) ' + sh(`mklink /J "${OUTSIDE}\\toBase" "${B}\\inA"`));
const cases = {
  'real in-base folder': B + '\\inA',
  'junction -> outside': B + '\\jOut',
  'junction -> outside, trailing slash': B + '\\jOut\\',
  'junction -> outside, subpath via it': B + '\\jOut\\',
  'junction -> in-base (inA)': B + '\\jIn',
  'junction -> in-base sub': B + '\\jSub',
  'symlink -> outside': B + '\\symOut',
  'junction chain -> outside': B + '\\jChain',
  'nested junction in subfolder -> outside': B + '\\inA\\sub\\jx',
  'dotdot escape': B + '\\inA\\..\\..\\outside',
  'dotdot via junction': B + '\\jOut\\..\\base\\inA',
  'outside direct': OUTSIDE,
  'outside junction -> base (via outside path)': OUTSIDE + '\\toBase',
  'UNC admin share to outside': '\\\\localhost\\C$\\Users\\awill\\AppData\\Local\\Temp\\c3lab\\outside',
  'UNC admin share to in-base': '\\\\localhost\\C$\\Users\\awill\\AppData\\Local\\Temp\\c3lab\\base\\inA',
  'extended-length prefix outside': '\\\\?\\' + OUTSIDE,
  'extended-length prefix in-base': '\\\\?\\' + B + '\\inA',
  'trailing dot (in-base)': B + '\\inA.',
  'trailing dot (junction)': B + '\\jOut.',
  'trailing space (junction)': B + '\\jOut ',
  'uppercase in-base': B.toUpperCase() + '\\INA',
  'uppercase junction->outside': B.toUpperCase() + '\\JOUT',
  'forward slashes junction->outside': (B + '\\jOut').replace(/\\/g, '/'),
};
// 8.3 short name of jOut
try { const s = cp.execSync(`cmd /c for %I in ("${B}\\jOut") do @echo %~sI`, { stdio: 'pipe' }).toString().trim(); cases['8.3 short path of jOut: ' + s] = s; } catch {}
try { const s = cp.execSync(`cmd /c for %I in ("${B}") do @echo %~sI`, { stdio: 'pipe' }).toString().trim(); cases['8.3 short base + jOut: ' + s] = s + '\\jOut'; } catch {}
let n = 0;
for (const [k, v] of Object.entries(cases)) {
  n++; const id = 'test-r2-' + n;
  const c = await api('POST', '/api/bots', { id, name: 'T r2 ' + n, root: v });
  const t = await api('POST', '/api/bots/' + id + 'x/try', { name: 'D', root: v });
  let u = '-';
  log(`[${k}] root=${v}\n   create: ${short(c)}\n   try:    ${short(t)}`);
}
// update on a saved bot
const okb = await api('POST', '/api/bots', { id: 'test-r2-up', name: 'T up', root: B + '\\inA' }); log('upd base bot: ' + short(okb));
const up = await api('PUT', '/api/bots/test-r2-up', { root: B + '\\jOut' }); log('update root -> junction->outside: ' + short(up));
const up2 = await api('PUT', '/api/bots/test-r2-up', { root: B + '\\symOut' }); log('update root -> symlink->outside: ' + short(up2));
const up3 = await api('PUT', '/api/bots/test-r2-up', { root: OUTSIDE }); log('update root -> outside plain: ' + short(up3));
const up4 = await api('PUT', '/api/bots/test-r2-up', { root: B + '\\jIn' }); log('update root -> junction->inside: ' + short(up4));
// time-of-check: save real folder, swap for junction
fs.mkdirSync(B + '\\late'); const lt = await api('POST', '/api/bots', { id: 'test-r2-late', name: 'T late', root: B + '\\late' }); log('late create (real folder): ' + short(lt));
fs.rmdirSync(B + '\\late'); log('swap late -> junction to outside: ' + sh(`mklink /J "${B}\\late" "${OUTSIDE}"`));
const g = await api('GET', '/api/bots/test-r2-late'); log('GET late bot root stored: ' + JSON.stringify(g.j.root));
const put = await api('PUT', '/api/bots/test-r2-late', { purpose: 'x' }); log('PUT unrelated field after swap: ' + short(put));
const tr = await api('POST', '/api/bots/test-r2-late/try', { name: 'D', root: g.j.root }); log('try with stored root after swap: ' + short(tr));
const tr2 = await api('POST', '/api/bots/test-r2-late/try', { name: 'D' }); log('try without root after swap: ' + short(tr2));
fs.writeFileSync(path.join(OUT, 'R2-private-run.txt'), lines.join('\n'));
})().catch((e) => console.log('ERR', e));
