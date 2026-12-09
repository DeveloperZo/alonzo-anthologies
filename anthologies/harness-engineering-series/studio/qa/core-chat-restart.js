// Restart survival proof: start a routed run that needs approval, restart the StudioServer task, approve after it comes back, see it finish.
const fs = require('fs'), os = require('os'), http = require('http'), cp = require('child_process');
const key = fs.readFileSync(os.homedir() + '/.studio/secrets/studio-key-4321', 'utf8').trim();
const rq = (m, u, b) => new Promise((ok) => { const r = http.request('http://127.0.0.1:4321' + u, { method: m, headers: { Cookie: 'studio_k=' + key, origin: 'http://127.0.0.1:4321', 'content-type': 'application/json' } }, (x) => { let d = ''; x.on('data', (c) => d += c); x.on('end', () => { try { ok({ s: x.statusCode, j: JSON.parse(d) }); } catch { ok({ s: x.statusCode, j: null }); } }); }); r.on('error', () => ok({ s: 0, j: null })); r.end(m === 'POST' ? JSON.stringify(b || {}) : undefined); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), FILE = 'F:\\Programming\\alonzo-anthologies\\core-chat-restart-test.txt', log = [];
const say = (s) => { log.push(new Date().toISOString() + ' ' + s); console.log(s); };
(async () => {
  const e = (await rq('POST', '/api/main/send', { message: '@builder Create a file named core-chat-restart-test.txt in the current folder containing the word hello.' })).j; say('started thread ' + e.thread);
  let a1; for (let i = 0; i < 120 && !a1; i++) { await sleep(2000); a1 = ((await rq('GET', '/api/approvals')).j || []).find((a) => a.run === e.thread); } if (!a1) throw new Error('no approval appeared before the restart');
  say('approval pending before restart: ' + a1.id);
  cp.execSync('powershell -NoProfile -ExecutionPolicy Bypass -File ' + require('path').join(__dirname, 'studio-restart.ps1')); say('StudioServer task restarted');
  let up = false; for (let i = 0; i < 60 && !up; i++) { await sleep(2000); up = (await rq('GET', '/api/health')).s === 200; } say('server back: ' + up);
  let a2; for (let i = 0; i < 60 && !a2; i++) { await sleep(2000); a2 = ((await rq('GET', '/api/approvals')).j || []).find((a) => a.run === e.thread); } if (!a2) throw new Error('approval did not come back after the restart');
  say('approval re-attached after restart: ' + a2.id + (a2.id === a1.id ? ' (same id)' : ' (new id)'));
  say('answering: ' + JSON.stringify((await rq('POST', '/api/approvals/' + a2.id, { decision: 'once' })).j));
  let t; for (let i = 0; i < 90; i++) { await sleep(2000); t = (await rq('GET', '/api/threads/' + e.thread)).j; const m = (await rq('GET', '/api/main')).j.entries.find((x) => x.id === e.id); if (m && m.state !== 'running' && m.state !== 'waiting') { say('main entry: ' + m.state + ' / ' + (m.result || '').slice(0, 80)); break; } }
  say('file written: ' + fs.existsSync(FILE) + ', thread state: ' + (t && t.state) + ', thread.live cleared: ' + !(t && t.live));
  fs.writeFileSync(process.argv[2] || 'restart-check.txt', log.join('\n') + '\n'); try { fs.unlinkSync(FILE); } catch {}
})().catch((x) => { console.error('FAILED', x.message); process.exit(1); });
