// Private-copy probe (port 4391 only). Shows how Studio's Host/Origin/cookie guards answer a request that arrives through `tailscale serve`.
const http = require('http'), fs = require('fs');
const PORT = Number(process.env.P || 4391);
const key = fs.readFileSync(`${process.env.LAB}/secrets/studio-key-${PORT}`, 'utf8').trim();
const NAME = 'lemonpepper.tailef54bd.ts.net';
function req(label, { method = 'GET', path = '/', host, origin, sfs, cookie = true, body }) {
  return new Promise((res) => {
    const h = { host };
    if (origin) h.origin = origin;
    if (sfs) h['sec-fetch-site'] = sfs;
    if (cookie) h.cookie = 'studio_k=' + key;
    if (body) { h['content-type'] = 'application/json'; h['content-length'] = Buffer.byteLength(body); }
    const r = http.request({ host: '127.0.0.1', port: PORT, method, path, headers: h }, (rs) => {
      let d = ''; rs.on('data', (c) => d += c); rs.on('end', () => { console.log(JSON.stringify({ label, status: rs.statusCode, body: d.slice(0, 90).replace(/\s+/g, ' '), setCookie: rs.headers['set-cookie'] || undefined })); res(); });
    });
    r.on('error', (e) => { console.log(JSON.stringify({ label, error: e.message })); res(); });
    if (body) r.write(body); r.end();
  });
}
(async () => {
  const local = `127.0.0.1:${PORT}`;
  await req('A GET /api/health, Host=127.0.0.1 (today)', { path: '/api/health', host: local });
  await req('B GET /api/health, Host=tailnet name (what serve forwards)', { path: '/api/health', host: NAME });
  await req('C GET /api/health, Host=tailnet name:443', { path: '/api/health', host: NAME + ':443' });
  await req('D POST /api/threads, Host=127.0.0.1, Origin=https tailnet', { method: 'POST', path: '/api/threads', host: local, origin: 'https://' + NAME, body: '{}' });
  await req('E POST /api/threads, Host=127.0.0.1, Origin=http 127.0.0.1 (same-origin, today)', { method: 'POST', path: '/api/threads', host: local, origin: 'http://' + local, body: '{}' });
  await req('F GET /login?k=KEY, Host=127.0.0.1, cookie header shape', { path: '/login?k=' + key, host: local, cookie: false });
  await req('G GET / without cookie (phone before login)', { path: '/', host: local, cookie: false });
  await req('H GET /sw.js, manifest.webmanifest (PWA files present?)', { path: '/sw.js', host: local });
  await req('I GET /manifest.webmanifest', { path: '/manifest.webmanifest', host: local });
  if (process.env.PATCHED) {
    await req('J POST /api/threads via tailnet, Origin=https tailnet (should pass guards)', { method: 'POST', path: '/api/threads', host: NAME, origin: 'https://' + NAME, body: '{}' });
    await req('K POST via tailnet, Origin=https://evil.example (must refuse)', { method: 'POST', path: '/api/threads', host: NAME, origin: 'https://evil.example', body: '{}' });
    await req('L GET with Host=evil.ts.net (must refuse)', { path: '/api/health', host: 'evil.ts.net' });
    await req('M POST via tailnet, Origin=http://tailnet (downgrade, must refuse)', { method: 'POST', path: '/api/threads', host: NAME, origin: 'http://' + NAME, body: '{}' });
    await req('N GET /login?k= via tailnet (cookie should carry Secure)', { path: '/login?k=' + key, host: NAME, cookie: false });
    await req('O GET /api/health via tailnet WITHOUT cookie (key still required for /api writes?)', { path: '/api/health', host: NAME, cookie: false });
    await req('P POST via tailnet, correct origin, NO cookie (must refuse)', { method: 'POST', path: '/api/threads', host: NAME, origin: 'https://' + NAME, cookie: false, body: '{}' });
  }
})();
