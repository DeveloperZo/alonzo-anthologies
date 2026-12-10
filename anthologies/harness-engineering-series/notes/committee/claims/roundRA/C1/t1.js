const http = require('http'), fs = require('fs'), cp = require('child_process'), path = require('path');
const L = 'F:\\Programming\\_lab_rac1', PORT = Number(process.env.P || 4391);
const key = fs.readFileSync(L + '\\secrets\\studio-key-' + PORT, 'utf8').trim();
const BOTS = L + '\\bots';
function rq(method, p, body) { return new Promise((ok) => { const d = body === undefined ? null : JSON.stringify(body); const r = http.request({ host: '127.0.0.1', port: PORT, path: p, method, headers: { 'x-studio-key': key, ...(d ? { 'content-type': 'application/json', 'content-length': Buffer.byteLength(d) } : {}) } }, (res) => { let s = ''; res.on('data', (c) => s += c); res.on('end', () => ok({ s: res.statusCode, b: s.slice(0, 220) })); }); r.on('error', (e) => ok({ s: 0, b: String(e) })); if (d) r.write(d); r.end(); }); }
const files = () => fs.readdirSync(BOTS).sort().join(',');
const out = [];
const log = (...a) => { const l = a.join(' '); console.log(l); out.push(l); };
(async () => {
  log('TIME', new Date().toISOString());
  // ---------- R1
  log('== R1 before files:', files() || '(none)');
  const bad = ['__proto__', 'constructor', 'toString', 'hasOwnProperty', 'valueOf', 'isPrototypeOf', '__defineGetter__'];
  for (const t of bad) {
    const id = 'test-r1-' + t.replace(/_/g, 'u').toLowerCase();
    const c = await rq('POST', '/api/bots', { name: 'R1 ' + t, id, tools: [t] });
    const tr = await rq('POST', '/api/bots/test-r1x/try', { name: 'Draft', tools: [t] });
    log('R1', t, 'create', c.s, c.b.slice(0, 80), '| try', tr.s, tr.b.slice(0, 60));
  }
  // object-literal form: JSON string with __proto__ key as tool object? tools must be strings; also mixed with real
  const mix = await rq('POST', '/api/bots', { name: 'R1 mix', id: 'test-r1-mix', tools: ['read_file', '__proto__'] }); log('R1 mixed create', mix.s, mix.b.slice(0, 80));
  const real = await rq('POST', '/api/bots', { name: 'R1 real', id: 'test-r1-real', tools: ['read_file', 'list_dir', 'remember', 'run_command', 'save_artifact', 'write_file'] }); log('R1 real-tools create', real.s, real.b.slice(0, 120));
  for (const t of bad) { const u = await rq('PUT', '/api/bots/test-r1-real', { tools: ['read_file', t] }); log('R1 update', t, u.s, u.b.slice(0, 70)); }
  const g = await rq('GET', '/api/bots/test-r1-real'); log('R1 real bot still tools:', g.b.match(/"tools":\[[^\]]*\]/));
  const ok = await rq('POST', '/api/bots/test-r1y/try', { name: 'Draft', tools: ['read_file'] }); log('R1 try real tool', ok.s, ok.b);
  log('R1 after files:', files());
  const tl = await rq('GET', '/api/bots/tools'); log('R1 tool list names:', (JSON.parse(tl.b.length < 220 ? tl.b : '[]') || []).length);
  // ---------- R3
  const t0 = Date.now();
  const mk = await rq('POST', '/api/bots/test-r3/try', { name: 'Draft', tools: ['read_file'] }); log('R3 try create', mk.s, mk.b);
  const tid = JSON.parse(mk.b).id;
  for (const p of ['/api/bots/' + tid, '/api/bots/' + tid + '/detail', '/api/bots/' + tid.toUpperCase(), '/api/bots/zz%2Dtry-test-r3', '/api/bots/' + tid + '/', '/api/bots/' + tid + '/detail/', '/api/bots/' + tid + '/try/']) { const r = await rq('GET', p); log('R3 GET', p, r.s, r.b.slice(0, 50)); }
  for (const m of ['PUT', 'DELETE']) { const r = await rq(m, '/api/bots/' + tid, m === 'PUT' ? { name: 'x' } : undefined); log('R3', m, 'by id', r.s); }
  const lst = await rq('GET', '/api/bots'); log('R3 listed in /api/bots:', lst.b.includes('zz-try') ? 'YES' : 'no (first 220 chars)');
  log('R3 file on disk:', files());
  const ov = await rq('GET', '/api/bots/overview'); log('R3 overview has zz-try:', ov.b.includes('zz-try'));
  fs.writeFileSync(L + '\\r3-created-at.txt', String(t0));
  fs.writeFileSync(L + '\\out1.txt', out.join('\n'));
})();
