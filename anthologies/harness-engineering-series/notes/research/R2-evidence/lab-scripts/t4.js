// T4 / T-OC2: kill -9 the PRIVATE Studio (owner of port 4391) mid-run, restart it, see what survives
const L = require('./lab'); const { execSync } = require('child_process'); const path = require('path'); const fs = require('fs');
const B = __dirname;
const pidOnPort = () => execSync(`powershell -NoProfile -Command "(Get-NetTCPConnection -LocalPort 4391 -State Listen).OwningProcess"`).toString().trim();
const dir = encodeURIComponent(path.join(B, 'work'));
const ocMsgs = async (sid) => { const ms = await L.j(`${L.O}/session/${sid}/message?directory=${dir}`); return (Array.isArray(ms) ? ms : []).map(m => ({ role: m.info.role, completed: !!(m.info.time && m.info.time.completed), err: m.info.error && m.info.error.name, parts: m.parts.map(p => p.type + (p.text ? ':' + p.text.length : '')) })); };
(async () => {
  await L.j(L.S + '/api/settings', 'PUT', { opencodeUrl: 'http://127.0.0.1:4491' });
  const t = await L.newThread(); console.log('thread', t.id);
  const c = L.chat(t.id, 'Write a story of about 2500 words about a fox who learns to swim. Plain prose, no tools.');
  const t0 = Date.now();
  while (!c.events.some(e => e.ev === 'delta') && Date.now() - t0 < 90000) await L.sleep(200);
  await L.sleep(800);
  const pre = await L.th(t.id); const sid = pre.ocSession;
  console.log('before kill: state on disk', pre.state, 'msgs', pre.messages.length, 'deltas seen', c.events.filter(e => e.ev === 'delta').length);
  const pid = pidOnPort(); execSync(`powershell -NoProfile -Command "Stop-Process -Id ${pid} -Force"`); console.log('KILLED Studio pid', pid);
  await c.done; console.log('client stream:', JSON.stringify(L.brief(c.events).EOF ? 'EOF' : c.events.slice(-1)));
  await L.sleep(1000);
  let up = false; try { await fetch(L.S + '/api/health', { signal: AbortSignal.timeout(1500) }); up = true; } catch {} console.log('Studio reachable while dead?', up);
  console.log('thread file on disk (read directly):', JSON.stringify((({ state, runs, ocSession, updated }) => ({ state, runs, ocSession, updated }))(JSON.parse(fs.readFileSync(path.join(B, 'data', 'threads', t.id + '.json'), 'utf8')))), 'messages', JSON.parse(fs.readFileSync(path.join(B, 'data', 'threads', t.id + '.json'), 'utf8')).messages.map(m => m.role));
  await L.sleep(15000);
  console.log('OC 15s after Studio death: status', JSON.stringify(await L.ocStatus()), 'record', JSON.stringify(await ocMsgs(sid)));
  console.log('RESTART_NOW');
})();
