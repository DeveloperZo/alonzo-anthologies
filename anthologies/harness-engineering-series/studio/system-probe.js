// R9 Systems probes. DRAFT, not wired into live Studio.
// Read-only: HTTP GET only, TCP connect only, `tailscale status`, Get-ScheduledTask, Get-CimInstance, file stat/tail.
// Never starts, stops or writes anything. Usage: node probes.js > snapshot.json
// Each probe returns { id, machine, name, kind, up, ms, detail, version?, last?, progress?, open?, links? }
// up: true | false | null (null = cannot tell / by design not running)
'use strict';
const net = require('net');
const fs = require('fs');
const { execFile } = require('child_process');

const WHL = 'F:\\Programming\\williams-home-library';
const MAC = '100.99.221.23';      // zos-mac-studio, target of relay model habanero-worker
const OPS = 'F:\\Programming\\alonzo-anthologies\\anthologies\\harness-engineering-series\\ops';
const T = 2500;

const run = (cmd, args, ms = 8000) => new Promise(res =>
  execFile(cmd, args, { timeout: ms, windowsHide: true, maxBuffer: 4e6 }, (e, out) => res(e && !out ? '' : String(out))));
const ps = (script) => run('powershell.exe', ['-NoProfile', '-Command', script]);

async function get(url, parse = 'json', ms = T, headers, retry) {
  const t0 = Date.now();
  try {
    const r = await fetch(url, { method: 'GET', headers, signal: AbortSignal.timeout(ms) });
    const txt = await r.text();
    let body = txt;
    if (parse === 'json') { try { body = JSON.parse(txt); } catch { /* keep text */ } }
    return { ok: r.ok, alive: r.status > 0 && r.status < 500, status: r.status, ms: Date.now() - t0, body };
  } catch (e) {
    // one retry on a timeout: tailnet hops drop a first packet now and then, and a flapping red node is a false alarm
    if (!retry && (e.name === 'TimeoutError' || (e.cause && e.cause.code === 'UND_ERR_CONNECT_TIMEOUT'))) return get(url, parse, ms, headers, true);
    return { ok: false, alive: false, status: 0, ms: Date.now() - t0, err: String(e.cause?.code || e.name || e) }; }
}
const tcp = (host, port) => new Promise(res => {
  const t0 = Date.now(), s = net.connect({ host, port, timeout: T });
  s.on('connect', () => { s.destroy(); res({ ok: true, ms: Date.now() - t0 }); });
  s.on('timeout', () => { s.destroy(); res({ ok: false, ms: T, err: 'timeout' }); });
  s.on('error', e => res({ ok: false, ms: Date.now() - t0, err: e.code || 'error' }));
});
const mtime = p => { try { return fs.statSync(p).mtime.toISOString(); } catch { return null; } };
const exists = p => fs.existsSync(p);

const mk = (o) => o;

// ---------- HTTP services on lemonpepper ----------
async function httpSvc(id, name, url, pick, extra = {}) {
  const r = await get(url);
  const up = r.alive;
  return mk({ id, machine: 'lemonpepper', name, kind: 'http', up, ms: r.ms,
    detail: up ? (r.ok && pick ? pick(r.body) : 'alive, HTTP ' + r.status + (r.status === 401 ? ' (needs auth)' : '')) : (r.err || 'HTTP ' + r.status), ...extra });
}
const probeStudio = () => httpSvc('studio', 'Studio :4321', 'http://127.0.0.1:4321/api/health', b => JSON.stringify(b), { open: 'http://127.0.0.1:4321/' });
const probeOpenCode = () => httpSvc('opencode', 'OpenCode :4400', 'http://127.0.0.1:4400/global/health', b => (b && b.version) ? 'version ' + b.version : JSON.stringify(b).slice(0, 80), {});
const probeCognee = () => httpSvc('cognee', 'Cognee :4477', 'http://127.0.0.1:4477/health', b => JSON.stringify(b).slice(0, 100));
const probeRelay = () => httpSvc('relay', 'Relay (litellm) :4000', 'http://127.0.0.1:4000/health/liveliness', b => String(typeof b === 'string' ? b : JSON.stringify(b)).slice(0, 60), { open: 'http://127.0.0.1:4000/ui' });
// Meter page on this PC (task MeterView). It reads habanero's meter :8081, so up here means the page and its feed both work.
const probeMeterView = () => httpSvc('meter-view', 'Meter page :8099 (this PC)', 'http://127.0.0.1:8099/api', b => (b && b.server_up) ? 'feed ok, ' + b.slots_in_use + '/' + b.slots_total + ' slots busy' : 'page up, feed says server down', { open: 'http://127.0.0.1:8099/' });
// Watchdog: ops\watchdog.ps1 every minute (task HomeWatchdog). Fresh state file = it ran in the last 3 min.
async function probeWatchdog() {
  const t = mtime(OPS + '\\logs\\watchdog-state.json'), age = t ? (Date.now() - Date.parse(t)) / 60000 : null;
  return mk({ id: 'watchdog', machine: 'lemonpepper', name: 'Watchdog (restarts dead services)', kind: 'task', up: age !== null && age < 3, ms: 0, last: t,
    detail: age === null ? 'never ran' : `last check ${age.toFixed(1)} min ago${age < 3 ? '' : ' (STALE: task HomeWatchdog not running)'}` });
}
// Restarts the watchdog made in the last 24 h, per service (ops\logs\restarts.jsonl). Added to each probe as restarts24h.
function restartCounts() {
  const c = {};
  try { for (const l of fs.readFileSync(OPS + '\\logs\\restarts.jsonl', 'utf8').split('\n')) { if (!l) continue; try { const r = JSON.parse(l); if (Date.now() - Date.parse(r.t) < 864e5) c[r.service] = (c[r.service] || 0) + 1; } catch { /* partial line */ } } } catch { /* no restarts yet */ }
  return c;
}
const RESTART_ID = { studio: 'studio', opencode: 'opencode', cognee: 'cognee', relay: 'relay', 'meter-view': 'meter-view', hermes: 'hermes-gateway', 'hermes-web': 'hermes-gateway', 'inkling-shadow': 'inkling-shadow' };
const probeBoard = () => httpSvc('board', 'Board gatekeeper :8089', 'http://127.0.0.1:8089/', () => 'responds');
const probeOllama = async () => {
  const v = await get('http://127.0.0.1:11434/api/version');
  const p = v.ok ? await get('http://127.0.0.1:11434/api/ps') : null;
  const loaded = p && p.body && Array.isArray(p.body.models) ? p.body.models.map(m => m.name) : [];
  return mk({ id: 'ollama', machine: 'lemonpepper', name: 'Ollama :11434', kind: 'http', up: v.ok, ms: v.ms,
    version: v.ok ? v.body.version : undefined, detail: v.ok ? (loaded.length ? 'loaded: ' + loaded.join(', ') : 'idle, nothing loaded') : v.err, models_loaded: loaded });
};
const probeLmStudio = async () => {
  const r = await get('http://127.0.0.1:1234/v1/models');
  const n = r.ok && r.body && r.body.data ? r.body.data.length : 0;
  return mk({ id: 'lmstudio', machine: 'lemonpepper', name: 'LM Studio :1234', kind: 'http', up: r.ok, ms: r.ms, detail: r.ok ? n + ' models listed' : r.err });
};
const probeKiroCrew = () => httpSvc('kirocrew', 'Kiro Crew gateway :5476', 'http://127.0.0.1:5476/', () => 'responds');

// ---------- scheduled tasks and processes ----------
async function taskState(name) {
  const o = (await ps(`(Get-ScheduledTask -TaskName '${name}' -ErrorAction SilentlyContinue).State`)).trim();
  return o || 'missing';
}
async function procLines(match) {
  const o = await ps(`Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match '${match}' -and $_.Name -notmatch 'powershell|pwsh|cmd|py\\.exe' } | ForEach-Object { "$($_.ProcessId)|$($_.Name)" }`);
  return o.split(/\r?\n/).filter(Boolean);
}
// Hermes' own health endpoint (127.0.0.1:8650/health). It asks Discord live, so it takes about 7 s: allow 15 s.
let hhP = null;
const getHermesHealth = () => (hhP = hhP || get('http://127.0.0.1:8650/health', 'json', 15000));
async function probeHermes() {
  const h = await getHermesHealth(), st = await taskState('HermesGateway');
  if (h.ok && h.body && h.body.gateway) {
    const b = h.body, up = !!b.gateway.running;
    return mk({ id: 'hermes', machine: 'lemonpepper', name: 'Hermes gateway', kind: 'http', up, ms: h.ms,
      detail: `gateway ${up ? 'running' : 'NOT running'}; task ${st}; model ${b.model && b.model.name}` + (b.reply_latency && b.reply_latency.last ? `; last reply ${b.reply_latency.last.seconds}s (median ${b.reply_latency.median_s}s, max ${b.reply_latency.max_s}s of ${b.reply_latency.count})` : ''),
      last: b.checked_at, task_state: st, reply_latency: b.reply_latency });
  }
  return probeHermesByProcess(st, h);
}
async function probeHermesByProcess(st, h) {
  const procs = (await procLines('hermes(\\.exe)?"? gateway run')).length;
  const log = WHL + '\\hermes\\gateway.log';
  const last = mtime(log);
  const up = procs > 0;
  return mk({ id: 'hermes', machine: 'lemonpepper', name: 'Hermes gateway (task HermesGateway)', kind: 'task', up, ms: 0,
    detail: `health endpoint ${h && h.err ? h.err : 'no answer'}; task ${st}; process ${up ? 'running' : 'NOT running'}`, last, task_state: st,
    note: 'Task state Ready with no process means the gateway is down. This is the failure that went unseen.' });
}
async function probeDiscordPresence() {
  // Presence comes from Hermes' own health endpoint, which asks Discord. This module never reads the bot token.
  const r = await getHermesHealth(), d = r.ok && r.body && r.body.discord_bot;
  if (d) return mk({ id: 'discord-agents-hub', machine: 'cloud', name: 'Discord agents-hub bot (#shared)', kind: 'http', up: d.presence === 'online', ms: r.ms,
    detail: `presence ${d.presence}${d.warning ? '; ' + d.warning : ''}${d.last_reply && d.last_reply.id ? '; last reply ' + d.last_reply.id : '; no reply yet'}`, last: r.body.checked_at });
  return mk({ id: 'discord-agents-hub', machine: 'cloud', name: 'Discord agents-hub bot (#shared)', kind: 'http', up: false, ms: r.ms, detail: 'Hermes health endpoint did not answer: ' + (r.err || 'HTTP ' + r.status) });
}
async function probeFactory() {
  const stop = exists(WHL + '\\Factory\\pipelines\\STOP');
  const st = await taskState('Factory nightly');
  const procs = await procLines('run-arbitrage|pipelines.{1,3}(run|supervis|loop)');
  const stopped = stop && st !== 'Running' && procs.length === 0;
  return mk({ id: 'factory', machine: 'lemonpepper', name: 'Factory supervisor', kind: 'task', up: stopped ? null : true, ms: 0,
    detail: `STOP file ${stop ? 'present' : 'ABSENT'}; task "Factory nightly" ${st}; ${procs.length} matching processes`, state: stopped ? 'stopped (as intended)' : 'MAYBE RUNNING',
    last: mtime(WHL + '\\Factory\\log.md') });
}
async function probeReplay() {
  const dir = WHL + '\\Factory\\replay';
  const procs = await procLines('replay');
  let latest = null;
  try { latest = fs.readdirSync(dir).map(n => ({ n, t: fs.statSync(dir + '\\' + n).mtimeMs })).sort((a, b) => b.t - a.t)[0]; } catch { /* none */ }
  const running = procs.filter(x => !/powershell|Kiro/i.test(x)).length > 0;
  return mk({ id: 'replay', machine: 'lemonpepper', name: 'Serennovas replay runner', kind: 'job', up: running ? true : null, ms: 0,
    detail: running ? 'replay process running' : 'idle (no replay process)', last: latest ? new Date(latest.t).toISOString() : null, latest_dir: latest && latest.n });
}
async function probeStudioTask() {
  const st = await taskState('StudioServer');
  return mk({ id: 'studio-task', machine: 'lemonpepper', name: 'StudioServer task', kind: 'task', up: st === 'Running', ms: 0, detail: 'task ' + st });
}
async function probeBoardTasks() {
  const a = await taskState('WHL board collector'), b = await taskState('WHL Gatekeeper');
  return mk({ id: 'board-tasks', machine: 'lemonpepper', name: 'Board collector + Gatekeeper tasks', kind: 'task', up: a === 'Running' && b === 'Running', ms: 0, detail: `collector ${a}; gatekeeper ${b}` });
}
// Logs & events: the real thing is the file the collector writes. Fresh status.json (under 15 min) means the log pipeline works.
// (Before: this node borrowed the task-state probe, which read "down" whenever a task sat between runs.)
async function probeLogs() {
  const f = WHL + '\\board\\status.json', t = mtime(f), age = t ? (Date.now() - Date.parse(t)) / 60000 : null;
  const ev = WHL + '\\Factory\\pipelines\\runs', last = mtime(WHL + '\\Factory\\log.md');
  return mk({ id: 'logs', machine: 'lemonpepper', name: 'Logs & events (board status.json)', kind: 'file', up: age !== null && age < 15, ms: 0,
    detail: age === null ? 'status.json missing' : `status.json written ${age.toFixed(1)} min ago${age < 15 ? '' : ' (STALE: collector not writing)'}`, last: t, factory_log: last });
}
// Hermes web app runs inside the gateway on 127.0.0.1:9120 (HERMES-SETUP.md). GET only; it answers a login page when up.
async function probeHermesWeb() {
  const r = await get('http://127.0.0.1:9120/', 'text', 4000);
  return mk({ id: 'hermes-web', machine: 'lemonpepper', name: 'Hermes web app :9120', kind: 'http', up: r.alive, ms: r.ms, detail: r.alive ? 'answers, HTTP ' + r.status : (r.err || 'HTTP ' + r.status) });
}
// Inkling shadow run: mac-studio\shadow\inkling-shadow.jsonl (written by the eval job). Absent until that job starts; then we count lines
// and read the tail. shortcut: reads only the last 64 KB; field names are the eval job's, so show raw tail keys until its format is fixed.
async function probeInklingShadow() {
  const f = WHL + '\\mac-studio\\shadow\\inkling-shadow.jsonl';
  if (!exists(f)) return mk({ id: 'inkling-shadow', machine: 'habanero', name: 'Inkling shadow stats', kind: 'file', up: null, ms: 0, detail: 'no shadow file yet (the eval job has not written ' + f + ')' });
  try {
    const st = fs.statSync(f), fd = fs.openSync(f, 'r'), n = Math.min(st.size, 65536), buf = Buffer.alloc(n);
    fs.readSync(fd, buf, 0, n, st.size - n); fs.closeSync(fd);
    const lines = buf.toString('utf8').split('\n').filter(Boolean); let last = null; try { last = JSON.parse(lines[lines.length - 1]); } catch { /* partial line */ }
    return mk({ id: 'inkling-shadow', machine: 'habanero', name: 'Inkling shadow stats', kind: 'file', up: true, ms: 0, last: st.mtime.toISOString(),
      detail: `${(st.size / 1024).toFixed(0)} KB; ${lines.length} recent records; last fields: ${last ? Object.keys(last).slice(0, 8).join(', ') : 'unreadable'}`, tail: last });
  } catch (e) { return mk({ id: 'inkling-shadow', machine: 'habanero', name: 'Inkling shadow stats', kind: 'file', up: false, ms: 0, detail: String(e.message) }); }
}
async function probeLlamaLocal() {
  // 3.8 llama.cpp test server: appears only while a test runs, on varying ports. Look for a llama-server process.
  const p = await procLines('llama-server');
  return mk({ id: 'llama-test', machine: 'lemonpepper', name: 'llama.cpp test server (3.8 etc.)', kind: 'proc', up: p.length ? true : null, ms: 0,
    detail: p.length ? p.length + ' llama-server process(es): ' + p.join(', ') : 'none running (on demand)' });
}

// ---------- tailnet ----------
async function tailnet() {
  const raw = await run('tailscale', ['status', '--json']);
  try { return JSON.parse(raw); } catch { return null; }
}
function peer(ts, host) {
  if (!ts) return null;
  const all = [ts.Self, ...Object.values(ts.Peer || {})];
  return all.find(p => p && ((p.DNSName || '').split('.')[0].toLowerCase() === host)) || null;
}
function peerProbe(ts, host, machine) {
  const p = peer(ts, host);
  if (!p) return mk({ id: 'ts-' + host, machine, name: `Tailscale: ${host}`, kind: 'tailnet', up: false, ms: 0, detail: 'not on this tailnet' });
  const last = p.LastSeen && !p.LastSeen.startsWith('0001') ? p.LastSeen : null;
  return mk({ id: 'ts-' + host, machine, name: `Tailscale: ${host}`, kind: 'tailnet', up: !!p.Online, ms: 0,
    detail: `${p.Online ? 'online' : 'offline'}; ${p.OS}; ${(p.TailscaleIPs || [])[0] || ''}`, last });
}
async function remoteTcp(id, machine, name, host, port, httpPath) {
  if (httpPath) {
    // Refused means the process is dead (hand-started servers); a timeout means the host or its GPU is busy. 4 s, since a
    // busy model server can take longer than the 2.5 s default to accept (get() already retries a timeout once).
    const r = await get(`http://${host}:${port}${httpPath}`, 'json', 4000);
    const n = r.ok && r.body && r.body.data ? r.body.data.map(m => m.id).join(', ') : '';
    return mk({ id, machine, name, kind: 'http', up: r.alive, ms: r.ms, detail: r.alive && !r.ok ? 'alive, HTTP ' + r.status + ' (needs auth)' : r.ok ? 'model ' + (n || 'ok') : (r.err || 'HTTP ' + r.status), model: n || undefined });
  }
  const r = await tcp(host, port);
  return mk({ id, machine, name, kind: 'tcp', up: r.ok, ms: r.ms, detail: r.ok ? 'port open' : r.err });
}

async function main() {
  hhP = null;
  const ts = await tailnet();
  const lp = peer(ts, 'lemonpepper');
  const probes = await Promise.all([
    probeLogs(), probeHermesWeb(), probeInklingShadow(), probeStudio(), probeStudioTask(), probeOpenCode(), probeCognee(), probeRelay(), probeMeterView(), probeWatchdog(), probeBoard(), probeBoardTasks(),
    probeOllama(), probeLmStudio(), probeLlamaLocal(), probeKiroCrew(), probeHermes(), probeDiscordPresence(), probeFactory(), probeReplay(),
    // habanero (llama.cpp) and its siblings. Target is the Mac that the relay model "habanero-worker" points at.
    remoteTcp('habanero-llama', 'habanero', 'habanero llama.cpp :8080 (habaneropowder)', MAC, 8080, '/v1/models'),
    remoteTcp('habanero-meter', 'habanero', 'habanero meter/worker :8081 (relay habanero-worker)', MAC, 8081, '/v1/models'),
    remoteTcp('splash', 'habanero', 'Splash model :8082', MAC, 8082, '/v1/models'),
    remoteTcp('inkling', 'habanero', 'Inkling model :8084', MAC, 8084, '/v1/models'),
    // limesalt and Langfuse sit on the tailnet only
    remoteTcp('langfuse', 'langfuse-box', 'Langfuse :3000', '100.107.245.88', 3000, '/api/public/health'),
  ]);
  probes.push(peerProbe(ts, 'lemonpepper', 'lemonpepper'));
  probes.push(peerProbe(ts, 'zos-mac-studio', 'habanero'));
  probes.push(peerProbe(ts, 'habanero', 'habanero'));
  probes.push(peerProbe(ts, 'limesalt', 'limesalt'));
  probes.push(peerProbe(ts, 'alonzos-s24-ultra', 'phone'));
  // habanero memory: declared sizes of the servers that answer (Mac is not readable from here, so this is a budget, not a measurement).
  const GB = { 'habanero-llama': 50, splash: 24, inkling: 25 }, LIMIT = 95, byId = Object.fromEntries(probes.map(p => [p.id, p]));
  const onMac = Object.keys(GB).filter(k => byId[k] && byId[k].up);
  const used = onMac.reduce((a, k) => a + GB[k], 0);
  if (byId['habanero-llama']) {
    Object.assign(byId['habanero-llama'], { memory: { simulated: false, measured: false, declared_gb: used, limit_gb: LIMIT, servers: onMac.map(k => ({ id: k, gb: GB[k] })), over: used > LIMIT } });
    byId['habanero-llama'].detail += `; memory ${used}/${LIMIT} GB declared${used > LIMIT ? ' OVER BUDGET' : ''} (${onMac.join(' + ') || 'none'})`;
  }
  const rc = restartCounts();
  for (const p of probes) if (RESTART_ID[p.id]) p.restarts24h = rc[RESTART_ID[p.id]] || 0;
  const out = { snapshot_at: new Date().toISOString(), host: process.env.COMPUTERNAME, probes };
  return out;
}
if (require.main === module) main().then((o) => console.log(JSON.stringify(o, null, 2)));

// Studio entry point. Cached 8 s so many tabs cost one round of probes. `vp` is VIEWPORT.snapshot() (habanero lanes and queue).
let cache = null, inflight = null;
async function probe(vp) {
  if (!cache || Date.now() - cache.t > 8000) {
    inflight = inflight || main().then((o) => { cache = { t: Date.now(), o }; return o; }).finally(() => { inflight = null; });
    // the first call (and any call after 30 s of silence) waits for fresh data; otherwise answer from cache while a refresh runs (Hermes health takes ~7 s)
    if (!cache || Date.now() - cache.t > 30000) await inflight;
  }
  const out = Object.assign({}, cache.o);
  // GPU queue: real, from Studio's own habanero reader (viewport.js: /slots and /metrics with the key, server-side only).
  // Callers: viewport.js matches finished requests to Factory, the Studio bots and named meter keys. A request still running
  // has no name until it lands (llama.cpp does not say who sent it), so slots show the live guess or "unknown".
  if (vp && vp.up && Array.isArray(vp.slots) && vp.slots.length) {
    const q = vp.queue || {}, now = Date.now(), tally = {};
    for (const r of vp.recent || []) if (r.caller && now - Date.parse(r.end) < 15 * 60000) { const t = (tally[r.caller] = tally[r.caller] || { name: r.caller, requests: 0, tokens: 0 }); t.requests++; t.tokens += r.gen || 0; }
    out.capacity = { simulated: false, tps: vp.tps, pps: vp.pps, processing: q.processing, deferred: q.deferred, model: vp.model, ctx: vp.slots[0] && vp.slots[0].ctx,
      slots: vp.slots.map((s) => ({ id: s.id, busy: s.phase !== 'idle', phase: s.phase, who: s.caller || undefined, tps: s.tps, ageS: s.ageS })),
      queued: Array.from({ length: Math.max(0, +q.deferred || 0) }, () => ({ who: 'unknown' })),
      callers: Object.values(tally).sort((a, b) => b.tokens - a.tokens),
      sources: 'habanero /slots + /metrics (key stays server-side); callers matched from Factory usage rows, Studio runs and the 8099 meter',
      splash: 'Splash :8082 needs its own key; no stats read (Studio only holds the habanero key)' };
  }
  return out;
}
module.exports = { main, probe };

