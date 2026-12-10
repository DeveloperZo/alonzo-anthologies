const { req } = require('./t.js'); const fs = require('fs');
const L = 'C:\\Users\\awill\\.kiro\\crew\\scratch\\5987e6df\\labC2TB\\data\\factory-control.jsonl';
(async () => {
  const n0 = fs.readFileSync(L, 'utf8').trim().split('\n').length;
  for (const [p, b] of [['start', { confirm: 'start' }], ['stop', { confirm: 'stop' }], ['start', { confirm: 'stop' }], ['stop', 'null']]) { const x = await req('POST', '/api/factory/' + p, b); console.log(p, JSON.stringify(b), x.s, x.b.slice(0, 160)); }
  const lines = fs.readFileSync(L, 'utf8').trim().split('\n'); console.log('appended', lines.length - n0); console.log(lines.slice(n0).join('\n'));
})();
