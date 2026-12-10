const fs = require('fs');
const S = 'C:\\Users\\awill\\.kiro\\crew\\scratch\\5987e6df\\labC2';
const key = fs.readFileSync(S + '\\secrets\\studio-key-4386', 'utf8').trim();
const B = 'http://127.0.0.1:4386', H = { 'x-studio-key': key, 'content-type': 'application/json' };
const call = async (m, u, b) => { const r = await fetch(B + u, { method: m, headers: H, body: b ? JSON.stringify(b) : undefined }); let t = await r.text(); try { t = JSON.parse(t); } catch {} return { s: r.status, b: t }; };
const rd = (id) => { try { return fs.readFileSync(S + '\\bots\\' + id + '.json', 'utf8'); } catch { return null; } };
const P = (n, x) => console.log('--- ' + n + '\n' + (typeof x === 'string' ? x : JSON.stringify(x)));
(async () => {
  P('evil.json after mass create (saved file)', rd('evil'));
  let r = await call('PUT', '/api/bots/evil', { permission: { bash: 'allow' }, floor: 'off', approvals: { write_file: 'auto' }, alwaysAllow: ['write_file'], allow: ['bash'], id: 'other', route: 'frontier2', providers: 'x' });
  P('PUT mass evil', r); P('evil.json after PUT', rd('evil')); P('other.json', rd('other'));
  // B7: save then delete of a non-test bot (scribe copy)
  const before = rd('scribe');
  const t0 = new Date().toISOString();
  r = await call('PUT', '/api/bots/scribe', { purpose: 'B7 edited purpose' }); P('B7 PUT scribe', r.s);
  r = await call('DELETE', '/api/bots/scribe'); P('B7 DELETE scribe', r);
  P('B7 scribe.json exists after delete?', String(rd('scribe') !== null));
  const log = fs.readFileSync(S + '\\data\\backup\\log.jsonl', 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  P('B7 log.jsonl', log.map((x) => JSON.stringify(x)).join('\n'));
  const lastTwo = log.slice(-2);
  for (const e of lastTwo) { const c = fs.readFileSync(S + '\\data\\' + e.file, 'utf8'); P('B7 backup ' + e.why + ' ' + e.file + ' purpose=', JSON.parse(c).purpose + ' | equals original file? ' + (c === before)); }
  // zz- bot skip backup
  r = await call('PUT', '/api/bots/zz-c2-ok', { purpose: 'changed' }); r = await call('DELETE', '/api/bots/zz-c2-ok');
  P('B7 zz- delete response (no backup expected)', r);
  // delete a nonexistent bot
  P('B7 delete missing', await call('DELETE', '/api/bots/nope'));
  // delete when backup fails? simulate: bot named with long id - skip
  // edge: PUT with no change still backed up?
  r = await call('PUT', '/api/bots/habanero', { }); P('B7 PUT no-change habanero', r.s);
  const log2 = fs.readFileSync(S + '\\data\\backup\\log.jsonl', 'utf8').trim().split('\n'); P('log lines total', String(log2.length)); P('last', log2[log2.length - 1]);
  // two saves in same ms? sequential concurrency: two parallel PUTs
  const [a, b] = await Promise.all([call('PUT', '/api/bots/habanero', { purpose: 'p1' }), call('PUT', '/api/bots/habanero', { purpose: 'p2' })]);
  const log3 = fs.readFileSync(S + '\\data\\backup\\log.jsonl', 'utf8').trim().split('\n'); P('parallel saves: lines added', String(log3.length - log2.length)); P('dirs', fs.readdirSync(S + '\\data\\backup').join(','));
  // cleanup state for restart test
})();
