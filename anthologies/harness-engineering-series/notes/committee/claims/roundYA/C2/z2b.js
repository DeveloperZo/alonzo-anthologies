const http = require('http'), fs = require('fs'), path = require('path');
const lab = __dirname, key = fs.readFileSync(path.join(lab, 'secrets', 'studio-key-7812'), 'utf8').trim(), PORT = 7812;
function req(method, p, body) {
  return new Promise((resolve) => {
    const h = { host: `127.0.0.1:${PORT}`, 'x-studio-key': key }; let data;
    if (body !== undefined) { data = JSON.stringify(body); h['content-type'] = 'application/json'; h['content-length'] = Buffer.byteLength(data); }
    const r = http.request({ host: '127.0.0.1', port: PORT, path: p, method, headers: h }, (res) => { let b = ''; res.on('data', (c) => b += c); res.on('end', () => { let j; try { j = JSON.parse(b); } catch {} resolve({ status: res.statusCode, j, text: b.slice(0, 200) }); }); });
    r.on('error', (e) => resolve({ status: 'ERR ' + e.message })); if (data) r.write(data); r.end();
  });
}
const log = (...a) => console.log(new Date().toISOString(), ...a);
(async () => {
  const t = await req('POST', '/api/bots/test-z-plain/try', { name: 'Unsaved Draft', instructions: 'SECRET-UNSAVED-EDIT', tools: ['read_file'] }); log('preview made', t.status, t.text);
  for (const v of ['zz_try_test-z-plain', 'ZZ_TRY_TEST-Z-PLAIN', 'zz.try.test-z-plain', 'zz--try-test-z-plain', 'zz try test-z-plain', 'zz-try%2Dtest-z-plain', '%7A%7A-try-test-z-plain', 'zz-try-test-z-plain.']) {
    for (const suf of ['', '/detail', '/history']) { const r = await req('GET', `/api/bots/${v}${suf}`); log(`GET /api/bots/${v}${suf} -> ${r.status} ${r.text.slice(0, 120)}`); }
  }
  const d = await req('DELETE', '/api/bots/zz-try-test-z-plain/try'); log('cleanup scratch', d.status);
})();
