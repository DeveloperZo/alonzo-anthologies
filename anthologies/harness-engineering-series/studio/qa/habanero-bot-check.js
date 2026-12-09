// One message to the 'habanero' bot on the live Studio, then find that request in the meter (caller studio) and in habanero's
// recorder, and compare tokens. Keys are read from the secrets folder inside this script and never printed.
// Usage: node qa/habanero-bot-check.js <out.json>
const fs = require('fs'), os = require('os'), path = require('path');
const SEC = path.join(os.homedir(), '.studio', 'secrets'), rd = (f) => fs.readFileSync(path.join(SEC, f), 'utf8').trim();
const KEY = rd('studio-key-4321'), HK = rd('viewport-history-key'), MV = rd('habanero-meter-viewer-key');
const out = process.argv[2], B = 'http://127.0.0.1:4321', H = { 'x-studio-key': KEY, 'content-type': 'application/json' };
(async () => {
  const res = { at: new Date().toISOString() };
  const bots = await (await fetch(B + '/api/bots', { headers: H })).json(); res.bot = bots.find((b) => b.id === 'habanero') || null;
  const meter0 = await (await fetch('http://100.99.221.23:8081/meter/stats', { headers: { authorization: 'Bearer ' + MV } })).json();
  res.meter_before = meter0.by_caller_today.studio;
  const th = await (await fetch(B + '/api/threads', { method: 'POST', headers: H, body: JSON.stringify({ bot: 'habanero' }) })).json(); res.thread = th.id;
  const t0 = Date.now() / 1000;
  const r = await fetch(`${B}/api/threads/${th.id}/chat`, { method: 'POST', headers: H, body: JSON.stringify({ message: 'In one sentence: what is a llama-server slot?' }) });
  const sse = await r.text(); const t1 = Date.now() / 1000; res.seconds = Math.round((t1 - t0) * 10) / 10;
  res.events = [...new Set([...sse.matchAll(/^event: (\w+)/gm)].map((m) => m[1]))]; res.errors = [...sse.matchAll(/^event: error\ndata: (.*)$/gm)].map((m) => m[1]);
  const t = await (await fetch(B + '/api/threads/' + th.id, { headers: H })).json();
  res.reply = (t.messages.filter((m) => m.role === 'assistant').map((m) => m.content).join('\n') || '').slice(0, 400);
  // Studio's own usage log for this thread (OpenCode step tokens)
  const ul = fs.readFileSync(path.join(__dirname, '..', 'data', 'ollama-log.jsonl'), 'utf8').trim().split('\n').map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter((x) => x && x.thread === th.id);
  res.studio_usage = ul.map((u) => ({ ts: u.ts, kind: u.kind, prompt: u.prompt_eval_count, gen: u.eval_count }));
  await new Promise((s) => setTimeout(s, 40000));   // the recorder writes a record after its meter match (up to 25 s)
  const meter1 = await (await fetch('http://100.99.221.23:8081/meter/stats', { headers: { authorization: 'Bearer ' + MV } })).json();
  res.meter_after = meter1.by_caller_today.studio;
  res.meter_rows = meter1.recent.filter((m) => m.caller === 'studio' && Date.parse(m.ts) / 1000 >= t0 - 2).map((m) => ({ ts: m.ts, prompt: m.prompt, completion: m.completion, secs: m.secs }));
  const day = new Date().toLocaleDateString('sv-SE');
  const rq = (await (await fetch('http://100.99.221.23:4390/h/requests?day=' + day, { headers: { authorization: 'Bearer ' + HK } })).json()).requests;
  res.recorder_rows = rq.filter((x) => x.t1 >= t0 - 2 && x.t1 <= t1 + 30 && x.caller === 'studio').map((x) => ({ how: x.how, slot: x.slot, task: x.task, prompt: x.prompt, gen: x.gen, t1: x.t1 }));
  const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
  res.match = { meter_delta: res.meter_before && res.meter_after ? { requests: res.meter_after.requests - res.meter_before.requests, prompt: res.meter_after.prompt - res.meter_before.prompt, completion: res.meter_after.completion - res.meter_before.completion } : null,
    meter_rows: { requests: res.meter_rows.length, prompt: sum(res.meter_rows, (x) => x.prompt), completion: sum(res.meter_rows, (x) => x.completion) },
    recorder: { requests: res.recorder_rows.length, prompt: sum(res.recorder_rows, (x) => x.prompt), completion: sum(res.recorder_rows, (x) => x.gen) },
    studio_log: { rounds: res.studio_usage.length, prompt: sum(res.studio_usage, (x) => x.prompt || 0), completion: sum(res.studio_usage, (x) => x.gen || 0) } };
  fs.writeFileSync(out, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res.match), '\nreply:', res.reply.slice(0, 200), '\nerrors:', res.errors);
})().catch((e) => { console.error('FAILED', e.message); process.exit(1); });
