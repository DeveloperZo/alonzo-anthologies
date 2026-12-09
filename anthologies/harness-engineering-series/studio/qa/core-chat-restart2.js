// Restart while the model is working (no approval): start a routed run, restart StudioServer 4 s in, see the run finish with its answer.
const fs = require('fs'), os = require('os'), http = require('http'), cp = require('child_process'), path = require('path');
const key = fs.readFileSync(os.homedir() + '/.studio/secrets/studio-key-4321', 'utf8').trim();
const rq = (m, u, b) => new Promise((ok) => { const r = http.request('http://127.0.0.1:4321' + u, { method: m, headers: { Cookie: 'studio_k=' + key, origin: 'http://127.0.0.1:4321', 'content-type': 'application/json' } }, (x) => { let d = ''; x.on('data', (c) => d += c); x.on('end', () => { try { ok({ s: x.statusCode, j: JSON.parse(d) }); } catch { ok({ s: x.statusCode, j: null }); } }); }); r.on('error', () => ok({ s: 0, j: null })); r.end(m === 'POST' ? JSON.stringify(b || {}) : undefined); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), log = [], say = (s) => { log.push(new Date().toISOString() + ' ' + s); console.log(s); };
(async () => {
  const e = (await rq('POST', '/api/main/send', { message: 'Explain in three sentences why the sky is blue.' })).j; say('started thread ' + e.thread + ' via ' + e.bot);
  await sleep(4000); cp.execSync('powershell -NoProfile -ExecutionPolicy Bypass -File ' + path.join(__dirname, 'studio-restart.ps1')); say('StudioServer task restarted 4 s into the run');
  let up = false; for (let i = 0; i < 60 && !up; i++) { await sleep(2000); up = (await rq('GET', '/api/health')).s === 200; }
  let m; for (let i = 0; i < 90; i++) { await sleep(2000); m = ((await rq('GET', '/api/main')).j || { entries: [] }).entries.find((x) => x.id === e.id); if (m && m.state !== 'running' && m.state !== 'waiting') break; }
  const t = (await rq('GET', '/api/threads/' + e.thread)).j; const reply = ((t && t.messages) || []).filter((x) => x.role === 'assistant' && x.content).map((x) => x.content).pop() || '';
  say('main entry: ' + (m && m.state) + '; thread state ' + (t && t.state) + '; live cleared ' + !(t && t.live) + '; answer: ' + reply.slice(0, 120));
  fs.writeFileSync(process.argv[2], log.join('\n') + '\n');
})().catch((x) => { console.error('FAILED', x.message); process.exit(1); });
