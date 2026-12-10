const http = require('http'), fs = require('fs'), os = require('os');
const KEY = fs.readFileSync(os.homedir() + '\\.studio\\secrets\\studio-key-4321', 'utf8').trim();
const get = (p) => new Promise((res) => { const r = http.request({ host: '127.0.0.1', port: 4321, path: p, method: 'GET', headers: { cookie: 'studio_k=' + KEY } }, (rs) => { let b = ''; rs.on('data', (c) => b += c); rs.on('end', () => res({ s: rs.statusCode, b })); }); r.on('error', (e) => res({ s: 'ERR', b: String(e) })); r.end(); });
(async () => {
  console.log('at', new Date().toISOString());
  const be = JSON.parse((await get('/api/factory/belt')).b);
  const all = []; for (const l of Object.values(be.lanes)) for (const k of Object.keys(l)) if (Array.isArray(l[k])) for (const x of l[k]) all.push({ lane: l.id || l.name, ...x });
  console.log('lanes', Object.values(be.lanes).map((l) => (l.id || l.name) + ':' + Object.keys(l).join('/')).join(' | '));
  const c = all.find((x) => /card/i.test(JSON.stringify(x.src || {})) || x.kind === 'card'); console.log('card item', JSON.stringify(c || all[0]).slice(0, 500));
  const it = c || all[0]; const src = it.src || {};
  const root = it.root || src.root; const id = it.id;
  const x = await get('/api/factory/card?id=' + encodeURIComponent(id) + (root ? '&root=' + encodeURIComponent(root) : '')); let j = {}; try { j = JSON.parse(x.b); } catch {}
  console.log('card', x.s, 'keys=' + Object.keys(j).join(','), 'judge=' + JSON.stringify(j.judge || null).slice(0, 200), x.b.slice(0, 200));
  const m = JSON.stringify({ ...j, diff: '' }).match(/[A-Za-z]:\\\\[^"]{0,60}/g); console.log('card abs outside diff:', JSON.stringify(m));
})();


