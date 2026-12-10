// GET-only: compare Studio /api/viewport/live home.slots[].tok_s with habanero /slots n_decoded rates. Keys read in-process, never printed.
const fs = require('fs'), os = require('os'), path = require('path');
const sec = (f) => fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', f), 'utf8').trim();
const sk = sec('studio-key-4321'), hk = sec('habanero-api-key');
const hab = async () => { const r = await fetch('http://100.99.221.23:8080/slots', { headers: { authorization: 'Bearer ' + hk }, signal: AbortSignal.timeout(4000) }); return { s: r.status, t: Date.now(), j: r.status === 200 ? await r.json() : null }; };
const stu = async () => { const r = await fetch('http://127.0.0.1:4321/api/viewport/live', { headers: { 'x-studio-key': sk } }); return { s: r.status, t: Date.now(), j: await r.json() }; };
(async () => {
  const out = [];
  let prev = await hab(); console.log(new Date().toISOString(), 'habanero /slots status', prev.s);
  for (let i = 0; i < 6; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const [h, s] = [await hab(), await stu()];
    const dt = (h.t - prev.t) / 1000;
    const hr = (h.j || []).map((x, k) => { const p = (prev.j || [])[k] || {}; return { id: x.id, busy: !!x.is_processing, n_decoded: x.next_token && x.next_token[0] ? x.next_token[0].n_decoded : null, rate: x.next_token && p.next_token ? ((x.next_token[0].n_decoded - p.next_token[0].n_decoded) / dt) : null }; });
    const sl = ((s.j.home || {}).slots || []).map((x) => ({ slot: x.slot ?? x.id, phase: x.phase, tok_s: x.tok_s }));
    console.log(new Date().toISOString(), JSON.stringify({ hab: hr, studio: sl, home_tok_s: (s.j.home || {}).tok_s }));
    prev = h;
  }
})().catch((e) => console.log('ERR', e.message));
