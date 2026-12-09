// Real test traffic for the viewport check: N workers send real chat requests to habanero through the meter (port 8081)
// with the Studio meter key, so the meter names them "studio". Reads source files as prompts so prompt sizes vary.
// Writes one line per request to load-log.jsonl (start, end, usage) so the viewport's numbers can be checked against it.
const fs = require('fs'), path = require('path');
const key = fs.readFileSync(path.join(process.env.USERPROFILE, '.studio/secrets/habanero-meter-studio-key'), 'utf8').trim();
const secs = Number(process.argv[2] || 180), N = Number(process.argv[3] || 4), out = path.join(__dirname, 'load-log.jsonl');
const files = ['F:/Programming/williams-home-library/board/board.js', 'F:/Programming/williams-home-library/board/collector.py', 'F:/Programming/williams-home-library/mac-studio/ui/hmui.py', 'F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio/engines/opencode.js'];
const t0 = Date.now();
async function one(w, i) {
  const f = files[(w + i) % files.length], txt = fs.readFileSync(f, 'utf8'), size = [3000, 12000, 24000, 6000][(w + i) % 4];
  const body = { model: 'habaneropowder', stream: true, max_tokens: [300, 900, 1500, 600][(w * 3 + i) % 4], messages: [{ role: 'user', content: `Summarise what this file does in plain words, then list its functions.\n\n${txt.slice(0, size)}` }] };
  const s = Date.now(); let usage = null, err = null;
  try {
    const r = await fetch('http://100.99.221.23:8081/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const dec = new TextDecoder(); let buf = '';
    for await (const c of r.body) { buf += dec.decode(c, { stream: true }); let k; while ((k = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, k).trim(); buf = buf.slice(k + 1); if (l.startsWith('data:') && l !== 'data: [DONE]') { try { const j = JSON.parse(l.slice(5)); if (j.usage) usage = j.usage; } catch {} } } }
  } catch (e) { err = String(e.message); }
  fs.appendFileSync(out, JSON.stringify({ worker: w, i, file: path.basename(f), start: new Date(s).toISOString(), end: new Date().toISOString(), usage, err }) + '\n');
}
(async () => { await Promise.all([...Array(N)].map(async (_, w) => { await new Promise((r) => setTimeout(r, w * 2500)); for (let i = 0; Date.now() - t0 < secs * 1000; i++) await one(w, i); })); console.log('done'); })();
