const { req } = require('./t.js'); const fs = require('fs');
(async () => {
  const st = async (tag) => { const x = await req('GET', '/api/factory/status'); let j = {}; try { j = JSON.parse(x.b); } catch {} const pr = (j.checks || []).find((c) => c.id === 'processes'); console.log(tag, x.s, 'state=' + j.state, '| processes:', pr && pr.result, '| keys:', Object.keys(j).join(',').slice(0, 120)); return j; };
  const tag = process.argv[2];
  const j = await st(tag);
  const f = await req('GET', '/api/viewport/factory/status'); try { const jj = JSON.parse(f.b); console.log('  viewport/factory/status', f.s, 'state=' + jj.state); } catch { console.log('  viewport', f.s); }
  const b = await req('GET', '/api/factory/belt'); try { console.log('  belt state=' + JSON.parse(b.b).state); } catch { console.log('  belt', b.s); }
  const o = await req('POST', '/api/factory/stop', Buffer.alloc(3 * 1024 * 1024, 97).toString()); console.log('  big body stop', o.s, o.b.slice(0, 80));
})();
