// PRIVATE COPY ONLY (port 4587)
const fs = require('fs'), http = require('http'), crypto = require('crypto');
const lab = 'C:/Users/awill/.kiro/crew/scratch/5987e6df/c1lab'; const PORT = 4587;
const key = fs.readFileSync(lab + '/secrets/studio-key-4587', 'utf8').trim();
const req = (method, p, body) => new Promise((ok) => { const b = body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body)); const h = { 'x-studio-key': key }; if (b !== undefined) { h['content-type'] = 'application/json'; h['content-length'] = Buffer.byteLength(b); }
  const r = http.request({ host: '127.0.0.1', port: PORT, path: p, method, headers: h }, (res) => { let d = ''; res.on('data', (c) => d += c); res.on('end', () => ok({ code: res.statusCode, body: d })); }); r.on('error', (e) => ok({ code: 'ERR', body: e.message })); if (b !== undefined) r.write(b); r.end(); });
const snap = () => { const o = {}; for (const f of fs.readdirSync(lab + '/bots')) { const p = lab + '/bots/' + f; if (fs.statSync(p).isFile()) o[f] = crypto.createHash('sha1').update(fs.readFileSync(p)).digest('hex'); } return o; };
(async () => {
  const out = []; const L = (s) => { out.push(s); console.log(s); };
  L('start ' + new Date().toISOString());
  const names = ['__proto__', 'constructor', 'toString', 'hasOwnProperty', 'valueOf', 'isPrototypeOf', '__defineGetter__', '__defineSetter__', '__lookupGetter__', '__lookupSetter__', 'propertyIsEnumerable', 'toLocaleString', 'prototype'];
  const before = snap();
  for (const t of names) {
    const c = await req('POST', '/api/bots', { id: 't5-' + t.replace(/_/g, 'u').toLowerCase().replace(/[^a-z0-9]/g, ''), name: 'T5 ' + t, tools: [t] });
    const c2 = await req('POST', '/api/bots', { id: 't5-mix', name: 'T5 mix', tools: ['read_file', t] });
    const u = await req('PUT', '/api/bots/scribe', { tools: [t] });
    const u2 = await req('PUT', '/api/bots/scribe', { tools: ['read_file', t] });
    const y = await req('POST', '/api/bots/scribe/try', { tools: [t] });
    const y2 = await req('POST', '/api/bots/newprev/try', { name: 'N', tools: [t] });
    // raw JSON with __proto__ as an array member and as an own key
    L(`${t.padEnd(22)} create ${c.code}/${c2.code} update ${u.code}/${u2.code} try ${y.code}/${y2.code}  msg=${(c.body.match(/unknown tool[^"]*/) || [c.body.slice(0, 60)])[0].slice(0, 60)}`);
  }
  const rawKey = await req('POST', '/api/bots', '{"id":"t5-rawkey","name":"raw","tools":["read_file"],"__proto__":{"tools":["x"]}}'); L('create with own key __proto__ in body: ' + rawKey.code + ' ' + rawKey.body.slice(0, 120));
  const after = snap(); const chg = Object.keys({ ...before, ...after }).filter((k) => before[k] !== after[k]); L('bots dir changes after all refused attempts: ' + JSON.stringify(chg));
  // controls: real tools still work
  const ok1 = await req('POST', '/api/bots', { id: 't5-ok', name: 'T5 ok', tools: ['read_file', 'list_dir', 'remember'] }); L('CONTROL create with real tools: ' + ok1.code + ' tools=' + (JSON.parse(ok1.body).tools || []).join(','));
  const ok2 = await req('PUT', '/api/bots/t5-ok', { tools: ['read_file'] }); L('CONTROL update real tools: ' + ok2.code + ' ' + (JSON.parse(ok2.body).tools || []).join(','));
  const ok3 = await req('POST', '/api/bots/t5-ok/try', { tools: ['list_dir'] }); L('CONTROL try real tools: ' + ok3.code + ' ' + ok3.body);
  const ctl = await req('POST', '/api/bots', { id: 't5-unk', name: 'T5 unk', tools: ['nonesuch'] }); L('CONTROL unknown tool create: ' + ctl.code + ' ' + ctl.body.slice(0, 100));
  L('files now: ' + Object.keys(snap()).join(','));
  await req('DELETE', '/api/bots/t5-ok/try'); await req('DELETE', '/api/bots/t5-ok'); // my own test bot, by exact id
  fs.writeFileSync(process.argv[2], out.join('\n') + '\n');
})();
