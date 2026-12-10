// PRIVATE COPY ONLY (port 4587). Never point at 4321.
const fs = require('fs'), path = require('path'), http = require('http'), crypto = require('crypto');
const lab = 'C:/Users/awill/.kiro/crew/scratch/5987e6df/c1lab'; const PORT = 4587;
if (PORT === 4321) process.exit(9);
const key = fs.readFileSync(lab + '/secrets/studio-key-4587', 'utf8').trim();
const req = (method, p, body) => new Promise((ok) => { const b = body === undefined ? undefined : JSON.stringify(body); const h = { 'x-studio-key': key }; if (b !== undefined) { h['content-type'] = 'application/json'; h['content-length'] = Buffer.byteLength(b); }
  const r = http.request({ host: '127.0.0.1', port: PORT, path: p, method, headers: h }, (res) => { let d = ''; res.on('data', (c) => d += c); res.on('end', () => ok({ code: res.statusCode, body: d })); }); r.on('error', (e) => ok({ code: 'ERR', body: e.message })); if (b !== undefined) r.write(b); r.end(); });
const snap = () => { const o = {}; for (const f of fs.readdirSync(lab + '/bots')) { const p = lab + '/bots/' + f; if (fs.statSync(p).isFile()) o[f] = crypto.createHash('sha1').update(fs.readFileSync(p)).digest('hex'); } return o; };
const dsnap = () => { const o = {}; const w = (d) => { if (!fs.existsSync(d)) return; for (const f of fs.readdirSync(d)) { const p = d + '/' + f; const s = fs.statSync(p); if (s.isDirectory()) w(p); else o[p.replace(lab, '')] = s.size + ':' + s.mtimeMs; } }; w(lab + '/data'); return o; };
(async () => {
  const out = []; const L = (s) => { out.push(s); console.log(s); };
  const before = snap(), dbefore = dsnap();
  L('start ' + new Date().toISOString() + ' bots files: ' + Object.keys(before).length);
  const ids = ['zz_try_abc', 'ZZ_TRY_abc', 'zz.try.abc', 'zz--try-abc', 'zz%20try%20abc', 'ZZ-TRY-abc', 'ABC', 'Builder', '-a', 'a-', 'a--b', 'a_b', 'a.b', '%2e%2e', '..', '.', 'a%00b', 'a%5Cb', 'caf%C3%A9', 'a%20b', 'a'.repeat(65), '__proto__', 'constructor', 'toString', 'a%2Fb', 'x%3Fy', 'zz-try%2dabc', 'ZZ-try-abc'];
  const routes = ['', '/detail', '/history', '/try', '/talk', '/runs', '/threads', '/files', '/thread', '/output', '/usage'];
  const methods = ['GET', 'PUT', 'DELETE', 'POST'];
  let n = 0, bad = [], codes = {};
  for (const id of ids) for (const r of routes) for (const m of methods) {
    const body = (m === 'PUT' || m === 'POST') ? { name: 'X', tools: ['read_file'], message: 'hi', purpose: 'x' } : undefined;
    const res = await req(m, `/api/bots/${id}${r}`, body); n++;
    codes[res.code] = (codes[res.code] || 0) + 1;
    if (![400, 404].includes(res.code)) bad.push(`${m} ${id.slice(0, 20)}${r} -> ${res.code} ${res.body.slice(0, 80)}`);
  }
  L(`non-strict id requests: ${n}; codes ${JSON.stringify(codes)}; not 400/404: ${bad.length}`); bad.slice(0, 40).forEach((b) => L('  ' + b));
  const after = snap(), dafter = dsnap();
  L('bots dir unchanged: ' + (JSON.stringify(before) === JSON.stringify(after)));
  const dchg = Object.keys({ ...dbefore, ...dafter }).filter((k) => dbefore[k] !== dafter[k]); L('data files changed: ' + JSON.stringify(dchg));
  // real bots load
  const list = JSON.parse((await req('GET', '/api/bots')).body); L('GET /api/bots ids: ' + list.map((b) => b.id).join(','));
  for (const b of list) { const a = await req('GET', '/api/bots/' + b.id), d = await req('GET', '/api/bots/' + b.id + '/detail'), h = await req('GET', '/api/bots/' + b.id + '/history'); L(`real ${b.id}: GET ${a.code} detail ${d.code} history ${h.code}`); }
  // control: a strict id that does not exist must be 404 (not 400) and a nonstrict 400
  L('control strict missing: ' + (await req('GET', '/api/bots/no-such-bot')).code + ' ; control nonstrict: ' + (await req('GET', '/api/bots/No_Such')).code);
  // preview
  const pv = await req('POST', '/api/bots/prevbot/try', { name: 'Draft form', tools: ['read_file'], purpose: 'p', instructions: 'i' }); L('preview POST /api/bots/prevbot/try: ' + pv.code + ' ' + pv.body);
  let tid = null; try { tid = JSON.parse(pv.body).id; } catch {}
  if (tid) { L('scratch file exists: ' + fs.existsSync(lab + '/bots/' + tid + '.json')); L('GET scratch id directly: ' + (await req('GET', '/api/bots/' + tid)).code + ' detail ' + (await req('GET', '/api/bots/' + tid + '/detail')).code + ' PUT ' + (await req('PUT', '/api/bots/' + tid, { name: 'x' })).code + ' DELETE ' + (await req('DELETE', '/api/bots/' + tid)).code);
    const lst = JSON.parse((await req('GET', '/api/bots')).body); L('scratch in list: ' + lst.some((b) => b.id === tid));
    L('preview of own scratch id: POST ' + (await req('POST', '/api/bots/' + tid + '/try', { name: 'again', tools: [] })).code);
    L('preview DELETE own scratch id: ' + (await req('DELETE', '/api/bots/' + tid + '/try')).code + ' file left: ' + fs.existsSync(lab + '/bots/' + tid + '.json')); }
  L('preview with unknown tool: ' + (await req('POST', '/api/bots/prevbot2/try', { name: 'D', tools: ['nonesuch'] })).code);
  const fin = snap(); L('bots dir after preview cleanup identical to before: ' + (JSON.stringify(before) === JSON.stringify(fin)));
  fs.writeFileSync(process.argv[2], out.join('\n') + '\n');
})();
