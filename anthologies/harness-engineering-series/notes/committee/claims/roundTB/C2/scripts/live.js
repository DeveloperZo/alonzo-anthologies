// LIVE Studio: GET only. Key read from file, never printed.
const http = require('http'), fs = require('fs'), os = require('os');
const KEY = fs.readFileSync(os.homedir() + '\\.studio\\secrets\\studio-key-4321', 'utf8').trim();
const lab = 'C:\\Users\\awill\\.kiro\\crew\\scratch\\5987e6df\\labC2TB';
const get = (p) => new Promise((res) => { const r = http.request({ host: '127.0.0.1', port: 4321, path: p, method: 'GET', headers: { cookie: 'studio_k=' + KEY } }, (rs) => { let b = ''; rs.on('data', (c) => b += c); rs.on('end', () => res({ s: rs.statusCode, b })); }); r.setTimeout(15000, () => { r.destroy(); res({ s: 'TIMEOUT', b: '' }); }); r.on('error', (e) => res({ s: 'ERR', b: String(e) })); r.end(); });
const ABS = /(?:[A-Za-z]:\\\\|[A-Za-z]:\/|\\\\\\\\[A-Za-z]|"\/(?:Users|home|mnt|var|tmp)\/)/;
(async () => {
  const out = []; const log = (...a) => { const l = a.join(' '); out.push(l); console.log(l); };
  log('live read at', new Date().toISOString());
  const st = await get('/api/factory/status'); let sj = {}; try { sj = JSON.parse(st.b); } catch {}
  log('status', st.s, 'state=' + sj.state, 'why=' + sj.why);
  const relay = (sj.checks || []).find((c) => /relay/i.test(c.id || c.what || '')); log('relay check:', JSON.stringify(relay || null).slice(0, 300));
  const scan = (name, b) => { let txt = b; const hits = []; const re = /[A-Za-z]:\\\\[^"\s]{0,80}|[A-Za-z]:\/[^"\s]{0,60}/g; let m; while ((m = re.exec(txt))) { hits.push(m[0]); if (hits.length > 6) break; } log(' scan', name, hits.length ? 'ABS: ' + JSON.stringify(hits) : 'no drive-letter paths'); };
  scan('status', st.b);
  const sto = await get('/api/factory/stories'); log('stories', sto.s, sto.b.length + 'b'); scan('stories', sto.b);
  let stories = []; try { const j = JSON.parse(sto.b); stories = Array.isArray(j) ? j : (j.stories || []); } catch {}
  const fl = await get('/api/factory/floor'); log('floor', fl.s, fl.b.length + 'b'); scan('floor', fl.b);
  const be = await get('/api/factory/belt'); log('belt', be.s, be.b.length + 'b', 'state=' + (JSON.parse(be.b || '{}').state)); scan('belt', be.b);
  for (const p of ['/api/viewport/factory/status', '/api/viewport/factory/jobs', '/api/viewport/factory/output']) { const x = await get(p); log(p, x.s, x.b.length + 'b'); scan(p, x.b); }
  // packet + card on first story / card ids
  const sid = stories[0] && (stories[0].id || stories[0].story); log('first story id', sid, 'keys', stories[0] ? Object.keys(stories[0]).join(',') : '');
  let bj = {}; try { bj = JSON.parse(be.b); } catch {}
  const pk = JSON.stringify(bj).match(/"id":"([^"]+)"/g) || []; log('belt ids sample', pk.slice(0, 5).join(' '));
  if (sid) { const docs = (stories[0].docs || stories[0].files || []); log('story docs', JSON.stringify(docs).slice(0, 200));
    const nm = (docs[0] && (docs[0].name || docs[0])) || 'brief.md';
    const x = await get('/api/factory/packet?id=' + encodeURIComponent(sid) + '&name=' + encodeURIComponent(nm)); let j = {}; try { j = JSON.parse(x.b); } catch {} log('packet', x.s, 'keys=' + Object.keys(j).join(','));
    const t = j.text; const rest = { ...j }; delete rest.text; scan('packet minus text', JSON.stringify(rest)); }
  const cards = (JSON.stringify(bj).match(/"card[^"]*":"([^"]+)"/g) || []); log('card refs', cards.slice(0, 3).join(' '));
  for (const bad of ['..', '.', '', '%2e%2e', '..%2f..', 'a%5cb', 'C%3A%5CWindows', '%2Fetc', 'a\\b'.replace('\\', '%5C'), '%252e%252e']) {
    const a = await get('/api/factory/packet?id=' + bad + '&name=brief.md'); const b2 = await get('/api/factory/card?id=' + bad); const c2 = await get('/api/factory/packet?id=' + encodeURIComponent(sid || 'x') + '&name=' + bad);
    log('bad id', JSON.stringify(bad), 'packet id->', a.s, 'card id->', b2.s, 'packet name->', c2.s);
  }
  fs.writeFileSync(lab + '\\live.out.txt', out.join('\n'));
})();
