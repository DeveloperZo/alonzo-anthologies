// GET-only probe of the habanero history recorder (key read in-process, never printed).
const fs = require('fs'), os = require('os'), path = require('path');
const k = fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', 'viewport-history-key'), 'utf8').trim();
const g = async (p) => { const r = await fetch('http://100.99.221.23:4390' + p, { headers: { authorization: 'Bearer ' + k }, signal: AbortSignal.timeout(20000) }); return { s: r.status, j: await r.json().catch(() => null) }; };
(async () => {
  console.log('now', new Date().toISOString());
  const h = await g('/h/health'); console.log('health', h.s, JSON.stringify(h.j));
  const d = await g('/h/days'); console.log('days', JSON.stringify(d.j));
  const day = process.argv[2] || new Date().toLocaleDateString('en-CA');
  const q = await g('/h/requests?day=' + day); const rq = (q.j && (q.j.requests || q.j.rows)) || [];
  console.log('requests', q.s, 'keys', Object.keys(q.j || {}).join(','), 'n', rq.length, 'dropped_duplicates', q.j && q.j.dropped_duplicates);
  console.log('sample record', JSON.stringify(rq[0]));
  // duplicates in what is served: rule1 same slot+task within 10 min; rule2 same prompt/gen within 3 s
  let p1 = 0, p2 = 0, tok = 0; const seen2 = [];
  for (let i = 0; i < rq.length; i++) for (let j = i + 1; j < rq.length; j++) {
    const a = rq[i], b = rq[j];
    if (a.slot != null && a.slot === b.slot && a.task != null && a.task === b.task && Math.abs(a.t1 - b.t1) < 600) { p1++; tok += Math.min(a.prompt + a.gen, b.prompt + b.gen); seen2.push([i, j, 'r1']); }
    else if (a.prompt === b.prompt && a.gen === b.gen && Math.abs(a.t1 - b.t1) < 3 && (a.slot == null || b.slot == null)) { p2++; tok += a.prompt + a.gen; seen2.push([i, j, 'r2']); }
  }
  const same_prompt_gen_any = (() => { let n = 0; for (let i = 0; i < rq.length; i++) for (let j = i + 1; j < rq.length; j++) if (rq[i].prompt === rq[j].prompt && rq[i].gen === rq[j].gen && Math.abs(rq[i].t1 - rq[j].t1) < 3) n++; return n; })();
  console.log('served-file dup pairs: rule1', p1, 'rule2', p2, 'tokens', tok, 'same prompt+gen within 3s (any slot)', same_prompt_gen_any);
  const idc = {}; for (const r of rq) { const key = r.id || r.rid; if (key) idc[key] = (idc[key] || 0) + 1; }
  console.log('repeated ids', Object.values(idc).filter((n) => n > 1).length, 'tokens total', rq.reduce((a, r) => a + r.prompt + r.gen, 0));
  const sm = await g('/h/samples?day=' + day + '&step=1'); const ss = (sm.j && sm.j.samples) || [];
  console.log('samples', sm.s, 'n', ss.length);
  const gaps = []; for (let i = 1; i < ss.length; i++) gaps.push(ss[i][0] - ss[i - 1][0]);
  gaps.sort((a, b) => a - b); console.log('sample gap median', gaps[Math.floor(gaps.length / 2)], 'p95', gaps[Math.floor(gaps.length * .95)], 'max', gaps[gaps.length - 1], 'first', ss[0] && ss[0][0], 'last', ss.length && ss[ss.length - 1][0]);
  fs.writeFileSync(process.argv[3] || 'rq.json', JSON.stringify(rq));
})().catch((e) => console.log('ERR', e.message));
