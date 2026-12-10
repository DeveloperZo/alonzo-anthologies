const http = require('http'), fs = require('fs'), os = require('os');
const KEY = fs.readFileSync(os.homedir() + '\\.studio\\secrets\\studio-key-4321', 'utf8').trim();
const get = (p) => new Promise((res) => { const r = http.request({ host: '127.0.0.1', port: 4321, path: p, method: 'GET', headers: { cookie: 'studio_k=' + KEY } }, (rs) => { let b = ''; rs.on('data', (c) => b += c); rs.on('end', () => res({ s: rs.statusCode, b })); }); r.on('error', (e) => res({ s: 'ERR', b: String(e) })); r.end(); });
(async () => {
  console.log('at', new Date().toISOString());
  const v = await get('/api/viewport/factory/status'); console.log('viewport/factory/status', v.s, v.b);
  const be = JSON.parse((await get('/api/factory/belt')).b);
  console.log('belt top keys', Object.keys(be).join(','));
  const pk = (be.packages || be.items || []); console.log('n packages', pk.length, 'kinds', [...new Set(pk.map((p) => p.kind))].join(','));
  const card = pk.find((p) => /card/i.test(p.kind || '')); console.log('card pkg', JSON.stringify(card || null).slice(0, 400));
  if (card) { const id = card.id; const root = card.src && (card.src.root || card.root); const x = await get('/api/factory/card?id=' + encodeURIComponent(id) + (root ? '&root=' + encodeURIComponent(root) : '')); let j = {}; try { j = JSON.parse(x.b); } catch {} console.log('card', x.s, 'keys=' + Object.keys(j).join(','), 'judge keys=' + (j.judge ? Object.keys(j.judge).join(',') : 'none')); const m = x.b.replace(/"diff":"(?:[^"\\]|\\.)*"/, '"diff":""').match(/[A-Za-z]:\\\\[^"]{0,60}/g); console.log('card abs outside diff:', JSON.stringify(m)); }
})();
