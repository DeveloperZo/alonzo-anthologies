// Y2 test against the PRIVATE COPY only (port 7811). Never run against 4321.
const http = require('http'), fs = require('fs'), path = require('path');
const lab = __dirname, key = fs.readFileSync(path.join(lab, 'secrets', 'studio-key-7811'), 'utf8').trim();
const PORT = 7811;
function post(p, { body, ct, chunked, noKey } = {}) {
  return new Promise((resolve) => {
    const headers = { host: `127.0.0.1:${PORT}` };
    if (!noKey) headers['x-studio-key'] = key;
    if (ct !== null && ct !== undefined) headers['content-type'] = ct;
    if (body !== undefined && !chunked) headers['content-length'] = Buffer.byteLength(body);
    if (chunked) headers['transfer-encoding'] = 'chunked';
    const r = http.request({ host: '127.0.0.1', port: PORT, path: p, method: 'POST', headers }, (res) => {
      let b = ''; res.on('data', (c) => b += c); res.on('end', () => resolve({ status: res.statusCode, body: b.slice(0, 160) }));
    });
    r.on('error', (e) => resolve({ status: 'ERR ' + e.message }));
    if (body !== undefined) r.write(body); r.end();
  });
}
const cases = [
  ['malformed JSON', { body: '{"confirm":', ct: 'application/json' }],
  ['JSON null', { body: 'null', ct: 'application/json' }],
  ['JSON array', { body: '[]', ct: 'application/json' }],
  ['JSON string', { body: '"start"', ct: 'application/json' }],
  ['JSON number 0', { body: '0', ct: 'application/json' }],
  ['no body, json ct', { ct: 'application/json' }],
  ['text/plain with valid confirm', { body: '{"confirm":"WHICH"}', ct: 'text/plain' }],
  ['form-encoded', { body: 'confirm=WHICH', ct: 'application/x-www-form-urlencoded' }],
  ['no content-type, valid JSON body w/ length', { body: '{"confirm":"WHICH"}', ct: null }],
  ['empty object (no confirm word)', { body: '{}', ct: 'application/json' }],
  ['wrong confirm word', { body: '{"confirm":"OTHER"}', ct: 'application/json' }],
  ['confirm: true', { body: '{"confirm":true}', ct: 'application/json' }],
  ['CHUNKED text/plain valid confirm (no content-length)', { body: '{"confirm":"WHICH"}', ct: 'text/plain', chunked: true }],
  ['json ct, confirm valid (ACCEPT, stub script)', { body: '{"confirm":"WHICH"}', ct: 'application/json' }],
];
(async () => {
  const out = [];
  for (const which of ['start', 'stop']) {
    for (const [name, o] of cases) {
      const oo = { ...o }; if (typeof oo.body === 'string') oo.body = oo.body.replace('WHICH', which); if (oo.body === '{"confirm":"OTHER"}') oo.body = `{"confirm":"${which === 'start' ? 'stop' : 'start'}"}`;
      const r = await post('/api/factory/' + which, oo);
      out.push(`${new Date().toISOString()} POST /api/factory/${which} [${name}] -> ${r.status} ${r.body}`);
    }
  }
  console.log(out.join('\n'));
})();
