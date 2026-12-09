// Number-vs-source check for the viewport. Reads each source directly (not through Studio) and compares.
// Never prints the habanero key.
const fs = require('fs'), path = require('path');
const hk = fs.readFileSync(path.join(process.env.USERPROFILE, '.studio/secrets/habanero-api-key'), 'utf8').trim();
const sk = fs.readFileSync(path.join(process.env.USERPROFILE, '.studio/secrets/studio-key-4391'), 'utf8').trim();
const H = 'http://100.99.221.23:8080', V = 'http://127.0.0.1:4391/api/viewport';
const hab = (p) => fetch(H + p, { headers: { authorization: 'Bearer ' + hk } });
const vp = async () => (await fetch(V, { headers: { 'x-studio-key': sk } })).json();
const prom = (t) => Object.fromEntries(t.split('\n').filter((l) => l && l[0] !== '#').map((l) => l.split(/\s+/)).map(([k, v]) => [k, Number(v)]));
const rows = [];
const row = (what, viewport, source, ok, note = '') => rows.push({ what, viewport, source, ok: ok ? 'match' : 'DIFF', note });
(async () => {
  // 1. slots: same moment, both reads
  const [v1, s1] = await Promise.all([vp(), hab('/slots').then((r) => r.json())]);
  const busyV = v1.slots.filter((x) => x.phase !== 'idle').length, busyS = s1.filter((x) => x.is_processing).length;
  row('slots busy', busyV, busyS + ' (/slots)', Math.abs(busyV - busyS) <= 1, 'reads 0-500 ms apart');
  for (const x of v1.slots) { const s = s1.find((y) => y.id === x.id); if (!s || !s.is_processing || x.phase === 'idle') continue; const nt = s.next_token[0] || {};
    row(`slot ${x.id} written`, x.decoded, nt.n_decoded + ' (/slots n_decoded)', Math.abs(x.decoded - nt.n_decoded) <= 60, 'one poll apart at ~50 tok/s');
    const pr = nt.n_decoded > 0 ? s.n_prompt_tokens_processed + s.n_prompt_tokens_cache : s.n_prompt_tokens;
    row(`slot ${x.id} prompt`, x.prompt, pr + ' (/slots)', x.prompt === pr || x.task !== s.id_task); }
  row('context size', v1.ctx, '65536 (/props n_ctx)', v1.ctx === 65536);
  // 2. writing speed: sum of decode deltas over 10 s, read straight from /slots, vs the viewport's average over the same 10 s
  // the check polls /slots itself every 250 ms and adds up written tokens per task (a new task counts from 0)
  let prev = await hab('/slots').then((r) => r.json()); const t0 = Date.now(), vs = []; let d = 0;
  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 250)); const [cur, v] = await Promise.all([hab('/slots').then((r) => r.json()), i % 2 ? vp() : null]); if (v) vs.push(v.tps);
    for (const s of cur) { const p = prev.find((y) => y.id === s.id), n = (s.next_token[0] || {}).n_decoded || 0; if (!s.is_processing) continue; d += p && p.id_task === s.id_task ? Math.max(0, n - ((p.next_token[0] || {}).n_decoded || 0)) : n; }
    prev = cur;
  }
  const dt = (Date.now() - t0) / 1000, tpsS = d / dt, tpsV = vs.reduce((x, y) => x + y, 0) / vs.length;
  row('writing speed, 10 s mean', tpsV.toFixed(1) + ' tok/s', tpsS.toFixed(1) + ' tok/s (own /slots poll, 250 ms)', Math.abs(tpsV - tpsS) / Math.max(1, tpsS) < 0.15, 'both miss the last <0.5 s of a request that ends');
  // 3. server counters
  const v2 = await vp(), m = prom(await hab('/metrics').then((r) => r.text()));
  row('server generated total', v2.totals.server.gen, m['llamacpp:tokens_predicted_total'] + ' (/metrics)', Math.abs(v2.totals.server.gen - m['llamacpp:tokens_predicted_total']) < 8000, 'viewport reads /metrics every 5 s');
  row('waiting at the model', v2.queue.deferred, m['llamacpp:requests_deferred'] + ' (/metrics)', Math.abs((v2.queue.deferred || 0) - m['llamacpp:requests_deferred']) <= 2);
  // 4. Factory queue
  const pend = fs.readdirSync('F:/Programming/williams-home-library/Factory/pipelines/queue/pending').length;
  row('Factory queue', v2.queue.pipeline.pending, pend + ' (files in queue/pending)', Math.abs(v2.queue.pipeline.pending - pend) <= 8, 'viewport reads every 5 s');
  // 5. per request: every viewport row that matches a request this test sent (load-log.jsonl, the reply's own usage)
  const load = fs.readFileSync(path.join(__dirname, 'load-log.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((x) => x.usage);
  let n = 0, exact = 0, worst = 0;
  for (const r of v2.recent) { if (Date.now() - Date.parse(r.end) < 15000) continue; // several test requests can share a prompt size and end within 3 s; take the one whose count is closest
    const L = load.filter((x) => x.usage.prompt_tokens === r.prompt && Math.abs(Date.parse(x.end) - Date.parse(r.end)) < 3000).sort((a, b) => Math.abs(a.usage.completion_tokens - r.gen) - Math.abs(b.usage.completion_tokens - r.gen))[0]; if (!L) continue; n++;
    if (L.usage.completion_tokens === r.gen) exact++; worst = Math.max(worst, Math.abs(L.usage.completion_tokens - r.gen)); }
  row('landed requests: tokens written', `${exact} of ${n} exact`, 'reply usage of each test request', n > 0 && exact >= n - 1, `worst gap ${worst} tokens (a row not yet matched to the meter keeps the polled count)`);
  const meter = await (await fetch('http://127.0.0.1:8099/api')).json();
  row('meter: studio requests today', (v2.totals.meter.byCaller.studio || {}).requests, (meter.by_caller_today.studio || {}).requests + ' (meter /api)', Math.abs((v2.totals.meter.byCaller.studio || {}).requests - (meter.by_caller_today.studio || {}).requests) <= 4, 'viewport reads the meter every 5 s; 4 slots can finish inside that');
  console.log(JSON.stringify({ at: new Date().toISOString(), rows }, null, 1));
})();
