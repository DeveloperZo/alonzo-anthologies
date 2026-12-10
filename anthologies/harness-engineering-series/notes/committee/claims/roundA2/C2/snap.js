// C2 evidence snapshot: GET only. Keys are read from %USERPROFILE%\.studio\secrets into memory, never printed or written.
const fs = require('fs'), path = require('path'), os = require('os');
const sec = path.join(os.homedir(), '.studio', 'secrets'), rk = (f) => fs.readFileSync(path.join(sec, f), 'utf8').trim();
const out = process.argv[2] || '.', tag = process.argv[3] || 'a';
const g = async (url, headers, name, text) => { const t = new Date().toISOString(); try { const r = await fetch(url, { headers, signal: AbortSignal.timeout(15000) }); const b = await r.text();
  fs.writeFileSync(path.join(out, `${tag}-${name}`), b); console.log(t, r.status, name, b.length); } catch (e) { console.log(t, 'ERR', name, e.message); } };
(async () => {
  const hist = { authorization: 'Bearer ' + rk('viewport-history-key') }, hab = { authorization: 'Bearer ' + rk('habanero-api-key') }, st = { 'x-studio-key': rk('studio-key-4321') };
  const d = process.argv[4] || new Date().toLocaleDateString('en-CA');
  const lo = new Date(d + 'T00:00:00').getTime() / 1000;
  await Promise.all([
    g('http://100.99.221.23:4390/h/requests?day=' + d, hist, 'rec-requests.json'),
    g('http://100.99.221.23:4390/h/samples?day=' + d + '&step=1', hist, 'rec-samples.json'),
    g('http://100.99.221.23:4390/h/health', hist, 'rec-health.json'),
    g('http://127.0.0.1:8099/api', {}, 'meter-api.json'),
    g('http://100.99.221.23:8080/metrics', hab, 'hab-metrics.txt'),
    g('http://100.99.221.23:8080/slots', hab, 'hab-slots.json'),
    g('http://127.0.0.1:4321/api/viewport', st, 'studio-viewport.json'),
    g('http://127.0.0.1:4321/api/viewport/flows?from=' + lo + '&to=' + (Date.now() / 1000), st, 'studio-flows.json'),
    g('http://127.0.0.1:4321/api/health', {}, 'studio-health.json'),
  ]);
})();
