// Private copy only (port 7812). Bots dir, data and bases are all inside this lab folder.
const http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process');
const lab = __dirname, key = fs.readFileSync(path.join(lab, 'secrets', 'studio-key-7812'), 'utf8').trim(), PORT = 7812;
const B = path.join(lab, 'bases'), OUT = path.join(lab, 'outside');
if (!B.startsWith('C:\\Users\\awill\\.kiro\\crew\\scratch\\5987e6df\\labZ_C2')) throw new Error('wrong lab');
function req(method, p, body, raw) {
  return new Promise((resolve) => {
    const h = { host: `127.0.0.1:${PORT}`, 'x-studio-key': key };
    let data; if (body !== undefined) { data = JSON.stringify(body); h['content-type'] = 'application/json'; h['content-length'] = Buffer.byteLength(data); }
    const r = http.request({ host: '127.0.0.1', port: PORT, path: p, method, headers: h }, (res) => { let b = ''; res.on('data', (c) => b += c); res.on('end', () => { let j; try { j = JSON.parse(b); } catch {} resolve({ status: res.statusCode, j, text: b.slice(0, 260) }); }); });
    r.on('error', (e) => resolve({ status: 'ERR ' + e.message })); if (data) r.write(data); r.end();
  });
}
const sh = (c) => { try { return { ok: true, out: cp.execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim() }; } catch (e) { return { ok: false, out: String(e.stderr || e.message).trim().slice(0, 150) }; } };
const log = (...a) => console.log(new Date().toISOString(), ...a);
const created = [];
async function create(id, root, label) {
  const r = await req('POST', '/api/bots', { id, name: id, root });
  if (r.status === 201) created.push(id);
  log(`CREATE [${label}] root=${JSON.stringify(root)} -> ${r.status} ${r.status === 201 ? 'saved root=' + r.j.root : (r.j && r.j.error || r.text).slice(0, 110)}`);
  return r;
}
(async () => {
  // fixtures
  const J1 = path.join(B, 'jOut'), J2 = path.join(B, 'jIn');
  log('mklink /J jOut -> outside:', sh(`cmd /c mklink /J "${J1}" "${OUT}"`).ok); log('mklink /J jIn -> bases\\inB:', sh(`cmd /c mklink /J "${J2}" "${path.join(B, 'inB')}"`).ok);
  const sym = sh(`cmd /c mklink /D "${path.join(B, 'sOut')}" "${OUT}"`); log('mklink /D symlink -> outside:', sym.ok, sym.out);
  const short = (p) => sh(`cmd /c for %I in ("${p}") do @echo %~sI`).out;
  const sOutShort = short(OUT), sInAShort = short(path.join(B, 'inA')); log('8.3 names:', sOutShort, '|', sInAShort);
  log('--- create');
  await create('test-z-plain', path.join(B, 'inA'), 'plain dir inside bases');
  await create('test-z-jout', J1, 'junction in bases -> OUTSIDE');
  await create('test-z-jin', J2, 'junction in bases -> inside bases');
  await create('test-z-jout-sub', path.join(J1), 'same, again');
  await create('test-z-direct', OUT, 'plain outside folder');
  await create('test-z-dotdot', path.join(B, 'inA', '..', '..', 'outside'), '.. escape');
  await create('test-z-dotdot2', B + '\\inA\\..\\inB', '.. staying inside');
  await create('test-z-unc-out', '\\\\localhost\\C$' + OUT.slice(2), 'UNC admin share to outside');
  await create('test-z-unc-in', '\\\\localhost\\C$' + path.join(B, 'inA').slice(2), 'UNC admin share to inside');
  await create('test-z-8dot3-out', sOutShort, '8.3 short name of outside');
  await create('test-z-8dot3-in', sInAShort, '8.3 short name of inside');
  await create('test-z-trail-dot', path.join(B, 'inA') + '.', 'trailing dot (inside)');
  await create('test-z-trail-space', path.join(B, 'inA') + ' ', 'trailing space (inside)');
  await create('test-z-trail-dot-out', OUT + '.', 'trailing dot (outside)');
  await create('test-z-trail-space-out', OUT + ' ', 'trailing space (outside)');
  await create('test-z-case-in', path.join(B, 'inA').toUpperCase(), 'upper case (inside)');
  await create('test-z-case-out', OUT.toUpperCase(), 'upper case (outside)');
  await create('test-z-case-jout', J1.toUpperCase(), 'upper case junction -> outside');
  await create('test-z-longpath', '\\\\?\\' + OUT, '\\\\?\\ prefix outside');
  await create('test-z-ads', path.join(B, 'inA') + '::$DATA', 'ADS suffix');
  if (sym.ok) await create('test-z-sym', path.join(B, 'sOut'), 'symlink -> outside');
  log('--- update / try');
  for (const [lab2, root] of [['junction -> outside', J1], ['outside plain', OUT]]) {
    const u = await req('PUT', '/api/bots/test-z-plain', { root }); log(`UPDATE [${lab2}] -> ${u.status} ${(u.j && u.j.error || '').slice(0, 100)}`);
    const t = await req('POST', '/api/bots/test-z-plain/try', { root }); log(`TRY [${lab2}] -> ${t.status} ${(t.j && (t.j.error || t.j.id) || '').slice(0, 100)}`);
  }
  const t2 = await req('POST', '/api/bots/test-z-plain/try', { root: J2 }); log(`TRY [junction -> inside] -> ${t2.status}`);
  const after = await req('GET', '/api/bots/test-z-plain'); log('bot root after refused updates:', after.j && after.j.root);
  log('--- time of check: bot saved with a real dir, then dir replaced by a junction to OUTSIDE');
  const SW = path.join(B, 'sw'); fs.mkdirSync(SW); fs.writeFileSync(path.join(SW, 'secret.txt'), 'SWAP-ORIGINAL');
  const c = await create('test-z-swap', SW, 'dir to be swapped');
  const ok1 = await req('GET', '/api/file?bot=test-z-swap&path=secret.txt'); log('/api/file before swap:', ok1.status, ok1.j && ok1.j.content);
  const th = await req('POST', '/api/threads', { bot: 'test-z-swap' }); const tid = th.j && th.j.id;
  fs.rmSync(SW, { recursive: true }); log('mklink swap:', sh(`cmd /c mklink /J "${SW}" "${OUT}"`).ok);
  const bad = await req('GET', '/api/file?bot=test-z-swap&path=secret.txt'); log('/api/file AFTER swap:', bad.status, bad.text.slice(0, 120));
  const ch = await new Promise((resolve) => { const h = { host: `127.0.0.1:${PORT}`, 'x-studio-key': key, 'content-type': 'application/json' }; const d = JSON.stringify({ message: 'hi' }); h['content-length'] = Buffer.byteLength(d);
    const r = http.request({ host: '127.0.0.1', port: PORT, path: `/api/threads/${tid}/chat`, method: 'POST', headers: h }, (res) => { let b = ''; res.on('data', (x) => b += x); res.on('end', () => resolve(res.statusCode + ' ' + b.slice(0, 260).replace(/\n/g, ' '))); }); r.on('error', (e) => resolve('ERR ' + e.message)); r.write(d); r.end(); });
  log('chat (bot run) AFTER swap:', ch);
  const ov = await req('PUT', '/api/bots/test-z-swap', { purpose: 'x' }); log('PUT after swap (no root change):', ov.status, (ov.j && ov.j.error || '').slice(0, 100));
  log('created ids:', created.join(','));
  fs.writeFileSync(path.join(lab, 'created.txt'), created.join('\n'));
})();
