const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const O = process.argv[2];
const key = fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', 'studio-key-4321'), 'utf8').trim();
const get = (p) => new Promise((ok) => { http.get({ host: '127.0.0.1', port: 4321, path: p, headers: { 'x-studio-key': key } }, (res) => { let d = ''; res.on('data', (c) => d += c); res.on('end', () => ok({ code: res.statusCode, body: d })); }).on('error', (e) => ok({ code: 'ERR', body: e.message })); });
const re = /(?<![A-Za-z0-9])[A-Za-z]:[\\/]|\\\\[A-Za-z]|(?<![\w.])\/(Users|home|mnt|etc|var|opt|tmp)\//;
const scan = (j) => { const h = []; (function w(v, p) { if (typeof v === 'string') { if (re.test(v)) h.push(p + '=' + v.slice(0, 80)); } else if (v && typeof v === 'object') for (const k in v) w(v[k], p + '.' + k); })(j, ''); return h; };
(async () => {
  const out = [];
  const st = JSON.parse((await get('/api/factory/stories')).body);
  const ids = st.stories.map((s) => s.id); out.push('stories ids: ' + ids.join(','));
  // packets
  let n = 0, hits = [];
  for (const s of st.stories) for (const d of s.docs || []) { const r = await get('/api/factory/packet?id=' + encodeURIComponent(s.id) + '&name=' + encodeURIComponent(d)); n++; let j; try { j = JSON.parse(r.body); } catch { continue; } if (r.code === 200) { const keys = Object.keys(j).join(','); if (keys !== 'id,name,bytes,lines,modified,text') hits.push('KEYS ' + s.id + '/' + d + ' ' + keys); const rest = { ...j }; delete rest.text; hits.push(...scan(rest)); } else out.push('packet ' + s.id + '/' + d + ' -> ' + r.code); }
  out.push(`packets fetched ${n}; non-key/abs-path problems: ${JSON.stringify(hits.slice(0, 10))}`);
  // cards
  const belt = JSON.parse((await get('/api/factory/belt')).body); const cids = new Set();
  (function w(v) { if (Array.isArray(v)) v.forEach(w); else if (v && typeof v === 'object') { if (v.source === 'card' && typeof v.id === 'string') cids.add(v.id); for (const k in v) w(v[k]); } })(belt);
  let cn = 0, ch = [], c200 = 0;
  for (const id of [...cids].slice(0, 60)) { const r = await get('/api/factory/card?id=' + encodeURIComponent(id)); cn++; if (r.code !== 200) { out.push('card ' + id + ' -> ' + r.code); continue; } c200++; const j = JSON.parse(r.body); const k = Object.keys(j).join(','); if (k !== 'id,diff,reason,judge') ch.push('KEYS ' + id + ' ' + k); if (j.judge) { const jk = Object.keys(j.judge).join(','); if (jk !== 'verdict,reasons') ch.push('JKEYS ' + jk); } const rest = { ...j }; delete rest.diff; ch.push(...scan(rest)); }
  out.push(`cards tried ${cn} (of ${cids.size} ids), 200: ${c200}; problems: ${JSON.stringify(ch.slice(0, 10))}`);
  // bad ids
  const bad = ['..', '.', '', '%2e%2e', '%2E%2E', '..%2f..', 'a%5Cb', 'a%2Fb', '%5C..%5C..', 'C%3A%5CWindows', '%2Fetc%2Fpasswd', 'C:\\x', '...', 'a..b', '.hidden', '%00', 'a%00b'];
  const sid = ids[0];
  for (const b of bad) {
    const a = await get('/api/factory/card?id=' + b), p = await get('/api/factory/packet?id=' + b + '&name=story.md'), p2 = await get('/api/factory/packet?id=' + sid + '&name=' + b + '.md');
    out.push(`id=[${b}] card ${a.code} packet-id ${p.code} packet-name ${p2.code}`);
  }
  for (const nm of ['..%2Fx.md', '..%5Cx.md', 'C%3A%5Cx.md', '%2Fetc%2Fx.md', 'story.txt', '']) out.push(`name=[${nm}] packet ${(await get('/api/factory/packet?id=' + sid + '&name=' + nm)).code}`);
  out.push('card root=abs ' + (await get('/api/factory/card?id=' + (ids[0]) + '&root=C%3A%5CWindows')).code);
  // other factory GETs
  for (const u of ['/api/factory/status', '/api/factory/belt', '/api/factory/floor', '/api/factory/floor?day=2026-12-08', '/api/factory/stories']) { const r = await get(u); let j; try { j = JSON.parse(r.body); } catch { j = null; } out.push(`${u} ${r.code} abs-hits ${j ? scan(j).length : 'n/a'}`); }
  fs.writeFileSync(O, out.join('\n') + '\n'); console.log(out.join('\n'));
})();
