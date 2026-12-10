// Does the deduplicated served set reconcile with llama.cpp's own generated-token counter? (GET only)
const fs = require('fs'), os = require('os'), path = require('path');
const k = fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', 'viewport-history-key'), 'utf8').trim();
const g = async (p) => (await fetch('http://100.99.221.23:4390' + p, { headers: { authorization: 'Bearer ' + k } })).json();
(async () => {
  const [a, b] = await Promise.all([g('/h/requests?day=2026-12-08'), g('/h/samples?day=2026-12-08&step=1')]);
  const s = b.samples, t0 = s[0][0], t1 = s[s.length - 1][0];
  // requests that ended inside the sample window; counter moves when a request ends
  const inW = a.requests.filter((r) => r.t1 > t0 && r.t1 <= t1);
  const genRec = inW.reduce((x, r) => x + r.gen, 0), genCnt = s[s.length - 1][2] - s[0][2];
  const proRec = inW.reduce((x, r) => x + r.prompt, 0), proCnt = s[s.length - 1][1] - s[0][1];
  console.log('now', new Date().toISOString(), 'window', new Date(t0 * 1000).toISOString(), '->', new Date(t1 * 1000).toISOString());
  console.log('records in window', inW.length, 'gen records', genRec, 'gen counter delta', genCnt, 'ratio rec/counter', (genRec / genCnt).toFixed(4));
  console.log('prompt records', proRec, 'prompt counter delta', proCnt, 'ratio', (proRec / proCnt).toFixed(4), '(counter excludes cached; cached_total col exists)');
  console.log('dropped_duplicates', a.dropped_duplicates);
  // what the raw would add if the 402 dropped were extra: average gen per record
  const avg = genRec / inW.length; console.log('avg gen/record', avg.toFixed(1), 'if 402 extra gen were counted ->', (genRec + 402 * avg).toFixed(0));
})();
