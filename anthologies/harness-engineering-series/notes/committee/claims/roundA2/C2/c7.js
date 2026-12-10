// C7 + C5 live checks, GET only
const fs = require('fs'), path = require('path'), os = require('os'); const sec = path.join(os.homedir(), '.studio', 'secrets'), rk = (f) => fs.readFileSync(path.join(sec, f), 'utf8').trim();
const hab = { authorization: 'Bearer ' + rk('habanero-api-key') }, st = { 'x-studio-key': rk('studio-key-4321') };
const sl = async () => { const t = Date.now(); const a = await (await fetch('http://100.99.221.23:8080/slots', { headers: hab })).json(); return { t: (t + Date.now()) / 2, a }; };
const dec = (s) => (Array.isArray(s.next_token) ? s.next_token[0] : s.next_token || {}).n_decoded || 0;
(async () => {
  for (let k = 0; k < 3; k++) {
    const A = await sl(); await new Promise((r) => setTimeout(r, 2000)); const B = await sl();
    const v = await (await fetch('http://127.0.0.1:4321/api/viewport', { headers: st })).json();
    console.log(new Date().toISOString(), 'round', k);
    for (const s of B.a) { const p = A.a.find((x) => x.id === s.id); const own = (dec(s) - dec(p)) / ((B.t - A.t) / 1000); const vs = v.slots.find((x) => x.id === s.id);
      console.log(' slot', s.id, 'busy', s.is_processing, 'task', p.id_task, s.id_task, 'own tok/s', own.toFixed(1), 'studio tok/s', vs && vs.tps, 'ratio', vs && own > 0 ? (vs.tps / own).toFixed(2) : 'n/a'); }
    console.log(' sum own', B.a.reduce((x, s, i) => x + Math.max(0, (dec(s) - dec(A.a[i])) / ((B.t - A.t) / 1000)), 0).toFixed(1), 'studio total tps', v.tps);
  }
  // C5: totals route vs recorder sums for a window
  const d = new Date().toLocaleDateString('en-CA'), to = Math.floor(Date.now() / 1000), from = to - 1800;
  const tt = await (await fetch(`http://127.0.0.1:4321/api/viewport/history/totals?day=${d}&from=${from}&to=${to}`, { headers: st })).json();
  const rq = (await (await fetch('http://100.99.221.23:4390/h/requests?day=' + d, { headers: { authorization: 'Bearer ' + rk('viewport-history-key') } })).json()).requests.filter((r) => r.t1 >= from && r.t1 < to);
  const fu = fs.readFileSync('F:/Programming/williams-home-library/Factory/pipelines/runs/usage.jsonl', 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((r) => r.t1 >= from && r.t1 < to);
  console.log('window', new Date(from * 1000).toLocaleTimeString(), '-', new Date(to * 1000).toLocaleTimeString());
  console.log('studio totals', tt.requests, tt.prompt, tt.gen, JSON.stringify(tt.byCaller));
  console.log('raw recorder sum', rq.length, rq.reduce((s, r) => s + r.prompt, 0), rq.reduce((s, r) => s + r.gen, 0), 'unique ids', new Set(rq.map((r) => r.id)).size);
  console.log('factory usage', fu.length, fu.reduce((s, r) => s + r.prompt, 0), fu.reduce((s, r) => s + r.completion, 0));
  const fr = rq.filter((r) => r.caller === 'factory'); console.log('recorder factory rows', fr.length, fr.reduce((s, r) => s + r.prompt, 0), fr.reduce((s, r) => s + r.gen, 0));
  // control: a range with from>=to must be 400
  const c = await fetch(`http://127.0.0.1:4321/api/viewport/history/totals?day=${d}&from=${to}&to=${from}`, { headers: st }); console.log('control from>to status', c.status);
  const c2 = await fetch(`http://127.0.0.1:4321/api/viewport/flows?from=0&to=${to}`, { headers: st }); const j = await c2.json(); console.log('flows from=0 -> from used', j.from, new Date(j.from * 1000).toString());
  const c3 = await fetch(`http://127.0.0.1:4321/api/viewport/flows?from=${to - 86400 * 40}&to=${to}`, { headers: st }); console.log('flows 40d status', c3.status);
  const c4 = await fetch(`http://127.0.0.1:4321/api/viewport`); console.log('no key viewport GET status', c4.status);
})();
