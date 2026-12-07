// Backend evidence run, driven through Studio's HTTP API (the same API the UI uses), so it survives UI rewrites.
// Starts an ISOLATED Studio (own data, bots, port; work root = a gitignored scratch folder of the repo), a recording
// proxy in front of Ollama (scripts/ollama-tap.js: the independent token source) and its own OpenCode server.
// Screenshots of the UI as it is today are taken at the end with Playwright (pages only; UI behaviour is qa/smoke.js's job).
// Everything lands in evidence/<timestamp>/.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), http = require('http'), { spawn, execFileSync } = require('child_process');
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(__dirname, '..', '.browsers');

const STUDIO = path.join(__dirname, '..');
const TS = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const EV = path.join(STUDIO, 'evidence', TS);
const PORT = 4399, TAP = 11500, OC = 4401, BASE = `http://127.0.0.1:${PORT}`;
const ocAuth = () => { try { return { authorization: 'Basic ' + Buffer.from('opencode:' + fs.readFileSync(path.join(process.env.STUDIO_SECRETS_DIR || path.join(require('os').homedir(), '.studio', 'secrets'), 'opencode-server-password'), 'utf8').trim()).toString('base64') }; } catch { return {}; } };
const studioKey = (port) => { try { return require('fs').readFileSync(require('path').join(process.env.STUDIO_SECRETS_DIR || require('path').join(require('os').homedir(), '.studio', 'secrets'), 'studio-key-' + port), 'utf8').trim(); } catch { return ''; } };
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const mk = (...p) => { const d = path.join(EV, ...p); fs.mkdirSync(d, { recursive: true }); return d; };
['http', 'screenshots', 'data', 'bots'].forEach(d => mk(d));
const SCR = path.join(STUDIO, '.scratch', TS); fs.mkdirSync(SCR, { recursive: true });
const W = (...p) => path.join(SCR, ...p);
for (const f of fs.readdirSync(path.join(STUDIO, 'bots')).filter(f => !f.startsWith('qa-'))) fs.copyFileSync(path.join(STUDIO, 'bots', f), path.join(EV, 'bots', f));
fs.writeFileSync(path.join(EV, 'settings.json'), JSON.stringify({ port: PORT, baseUrl: `http://127.0.0.1:${TAP}`, opencodeUrl: `http://127.0.0.1:${OC}`, opencodeModel: 'habaneropowder-64k' }, null, 2) + '\n');
for (const f of ['Modelfile', 'Modelfile.64k']) fs.copyFileSync(path.join(STUDIO, f), path.join(EV, f));
const show = (m) => { try { return execFileSync('ollama', ['show', m]).toString(); } catch (e) { return 'ollama show failed: ' + e.message; } };
fs.writeFileSync(path.join(EV, 'ollama-show.txt'), show('habaneropowder') + '\n----- habaneropowder-64k -----\n' + show('habaneropowder-64k'));

const checks = []; const hashes = [];
const check = (id, name, pass, detail, evidence) => { checks.push({ id, name, pass: !!pass, detail, evidence }); console.log((pass ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' :: ' + detail); };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const readJ = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
let nHttp = 0;
const save = (method, p, body, status, text) => fs.writeFileSync(path.join(EV, 'http', `${String(++nHttp).padStart(3, '0')}-${method}-${p.split('?')[0].replace(/\W+/g, '_')}.json`), JSON.stringify({ request: { method, path: p, body }, response: { status, body: text } }, null, 2));
const api = async (p, method = 'GET', body) => {
  const r = await fetch(BASE + p, { method, headers: { 'x-studio-key': studioKey(PORT), ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); save(method, p, body, r.status, t); try { return JSON.parse(t); } catch { return t; }
};
// one chat turn over SSE; answers approval prompts with `mode` (once|always|reject); raw stream saved
const chat = async (thread, message, mode = 'once', timeoutMs = 400000, onApproval) => {
  const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), timeoutMs);
  const r = await fetch(`${BASE}/api/threads/${thread}/chat`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-studio-key': studioKey(PORT) }, body: JSON.stringify({ message }), signal: ac.signal });
  const dec = new TextDecoder(); let buf = '', raw = '', text = ''; const events = [];
  try {
    for await (const ch of r.body) {
      const s = dec.decode(ch, { stream: true }); buf += s; raw += s; let i;
      while ((i = buf.indexOf('\n\n')) >= 0) {
        const c = buf.slice(0, i); buf = buf.slice(i + 2);
        const ev = (c.match(/^event: (.*)$/m) || [])[1]; let d = {}; try { d = JSON.parse((c.match(/^data: (.*)$/m) || [, '{}'])[1]); } catch {}
        events.push({ ev, d }); if (ev === 'delta') text += d.text;
        if (ev === 'approval_request') {
          // snapshot the registry and the run list while the run waits, then answer through the registry route
          d._registry = await api('/api/approvals'); d._list = (await api('/api/threads')).find(x => x.id === thread);
          if (onApproval) d._steer = await onApproval(d);
          await api('/api/approvals/' + d.id, 'POST', { decision: mode });
        }
      }
    }
  } catch (e) { if (e.name !== 'AbortError') throw e; }
  clearTimeout(tm); save('POST', `/api/threads/${thread}/chat`, { message }, r.status, raw);
  return { events, text };
};
const newThread = async (bot) => (await api('/api/threads', 'POST', { bot })).id;
const toolMsgs = async (t) => (await api('/api/threads/' + t)).messages.filter(m => m.role === 'tool').map(m => ({ name: m.tool_name, res: JSON.parse(m.content) }));
// the model is small: retry a step on a fresh thread up to 3 times until the predicate holds
const attempt = async (bot, prompt, ok, mode) => { let t, r; for (let i = 1; i <= 3; i++) { t = await newThread(bot); r = await chat(t, prompt, mode); if (await ok(t, r)) return { thread: t, attempts: i, ok: true, r }; } return { thread: t, attempts: 3, ok: false, r }; };
const rawReq = (opts, body) => new Promise((res) => { const r = http.request({ host: '127.0.0.1', port: PORT, ...opts }, (rs) => { let b = ''; rs.on('data', c => b += c); rs.on('end', () => res({ status: rs.statusCode, body: b })); }); r.on('error', e => res({ status: 0, body: String(e) })); r.end(body); });

(async () => {
  const procs = [];
  const start = (cmd, args, env, log) => { const p = spawn(cmd, args, { cwd: STUDIO, env: { ...process.env, ...env }, stdio: ['ignore', fs.openSync(path.join(EV, log), 'w'), 2] }); procs.push(p); return p; };
  start(process.execPath, ['scripts/ollama-tap.js', String(TAP)], { TAP_FILE: path.join(EV, 'ollama-tap.jsonl') }, 'tap.log');
  start('powershell', ['-NoProfile', '-File', path.join(STUDIO, 'scripts', 'opencode-serve.ps1'), '-Port', String(OC), '-Settings', path.join(EV, 'settings.json')], {}, 'opencode.log');
  start(process.execPath, ['server.js'], { STUDIO_PORT: PORT, STUDIO_DATA: path.join(EV, 'data'), STUDIO_ROOT: SCR, STUDIO_BOTS: path.join(EV, 'bots'), STUDIO_SETTINGS: path.join(EV, 'settings.json') }, 'server.log');
  for (let i = 0; i < 60; i++) { try { await fetch(BASE + '/api/health'); break; } catch { await sleep(250); } }
  let ocVersion = 'not reachable';
  for (let i = 0; i < 60; i++) { try { ocVersion = (await (await fetch(`http://127.0.0.1:${OC}/global/health`, { headers: ocAuth() })).json()).version; break; } catch { await sleep(500); } }
  fs.writeFileSync(path.join(EV, 'opencode-version.txt'), ocVersion + '\n');
  try { fs.writeFileSync(path.join(EV, 'opencode-openapi-paths.txt'), Object.keys((await (await fetch(`http://127.0.0.1:${OC}/doc`, { headers: ocAuth() })).json()).paths).join('\n') + '\n'); } catch {}

  // 0. live instance on 4321: no project picked -> work root is the repo Studio lives in
  const live = await fetch('http://127.0.0.1:4321/api/health').then(r => r.json()).catch(() => null);
  const repoTop = execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: STUDIO }).toString().trim().replace(/\//g, path.sep);
  check('default-root', 'With no project picked, the work root is the repo Studio lives in (no workspace folder)', !!live && path.resolve(live.root) === path.resolve(repoTop) && !fs.existsSync(path.join(STUDIO, 'workspace')), `live 4321 root=${live && live.root} repo=${repoTop}`, 'GET 127.0.0.1:4321/api/health');

  // 1. chat, usage, suggestions, context size
  let t = await newThread('builder'); let r = await chat(t, 'Reply with exactly five words about the sea.');
  const u = r.events.filter(e => e.ev === 'usage').map(e => e.d);
  check('chat', 'Streaming chat: deltas, a reply, and usage with model habaneropowder', r.text.trim().length > 0 && u.some(x => x.kind === 'chat' && x.model === 'habaneropowder'), `reply="${r.text.slice(0, 60)}" usage=${JSON.stringify(u[0] || {}).slice(0, 120)}`, 'http/');
  const sug = r.events.find(e => e.ev === 'suggestions');
  check('suggestions', 'Suggested replies are sent after the answer (one extra model call)', !!sug && sug.d.items.length > 0, sug ? sug.d.items.join(' | ') : 'none', 'http/');
  check('ctx-size', 'Usage carries the context window size for the meter', u.some(x => x.ctx_max > 0), `ctx_max=${u.map(x => x.ctx_max).join(',')}`, 'http/');

  // 2. bot create (file-defined)
  const pb = await api('/api/bots', 'POST', { name: 'Poet', emoji: '🪶', instructions: 'You are Poet. Answer in one short rhyming couplet.', tools: ['remember'] });
  const poetFile = path.join(EV, 'bots', 'poet.json'); const poet = fs.existsSync(poetFile) ? readJ(poetFile) : null;
  check('bot-create', 'POST /api/bots writes bots/<id>.json with the default model', poet && poet.name === 'Poet' && poet.model === 'habaneropowder' && pb.id === 'poet', poet ? `model=${poet.model} emoji=${poet.emoji}` : 'file missing', 'bots/poet.json');
  if (poet) hashes.push({ file: 'bots/poet.json', sha256: sha(fs.readFileSync(poetFile)) });

  // 3. approvals: once / reject / always; diff; file API
  const target = W('notes', 'plan.txt');
  const r3 = await attempt('builder', 'Use the write_file tool to create the file notes/plan.txt with exactly this text: ship the prototype', async (th) => (await toolMsgs(th)).some(m => m.name === 'write_file' && m.res.ok), 'once');
  const tm3 = (await toolMsgs(r3.thread)).find(m => m.name === 'write_file' && m.res.ok);
  check('approval-once', 'write_file asks; "once" approves; a real file appears', r3.ok && /ship the prototype/.test(fs.readFileSync(target, 'utf8')) && tm3.res.approval === 'once' && r3.r.events.some(e => e.ev === 'approval_request'), `approval=${tm3 && tm3.res.approval} attempts=${r3.attempts} sha=${fs.existsSync(target) ? sha(fs.readFileSync(target)).slice(0, 12) : '-'}`, 'scratch/notes/plan.txt');
  // normalised run events (UI-NEEDS #1), registry (#2), stored usage (#3), recalled (#6), list state (#7)
  const E = r3.r.events; const evn = (n) => E.filter(e => e.ev === n).map(e => e.d);
  const ss = evn('step.start'), se = evn('step.end'), fc = evn('file.change'), st = evn('run.state').map(x => x.state);
  const wr = se.find(x => x.tool === 'write_file');
  check('run-events', 'Run stream carries run.state (running, waiting, running, finished), step.start/end with one id, file.change', st[0] === 'running' && st.includes('waiting') && st[st.length - 1] === 'finished' && wr && ss.some(x => x.id === wr.id) && wr.ms >= 0 && fc.some(x => x.path === 'notes/plan.txt' && x.added === 1 && x.created), `states=${st.join('>')} step=${wr && wr.id} ms=${wr && wr.ms} file.change=${JSON.stringify(fc[0] || {})}`, 'http/');
  const ar = E.find(e => e.ev === 'approval_request').d;
  const res = evn('approval.resolved');
  const after = await api('/api/approvals');
  check('approvals-registry', 'GET /api/approvals lists the open approval (run, bot, tool, args) while it waits; empty after; approval.resolved sent', Array.isArray(ar._registry) && ar._registry.some(a => a.id === ar.id && a.run === r3.thread && a.bot === 'builder' && a.tool === 'write_file' && a.args.path) && res.some(x => x.id === ar.id && x.decision === 'once') && !after.some(a => a.id === ar.id), `while waiting: ${JSON.stringify(ar._registry).slice(0, 140)}; after: ${after.length}`, 'http/');
  check('run-list-state', 'GET /api/threads shows state "waiting" during the approval and "finished" after', ar._list && ar._list.state === 'waiting' && (await api('/api/threads')).find(x => x.id === r3.thread).state === 'finished', `during=${ar._list && ar._list.state}`, 'http/');
  const us = await api(`/api/threads/${r3.thread}/usage`); const streamed = evn('usage').reduce((s, x) => s + (x.prompt_eval_count || 0), 0);
  check('usage-stored', 'GET /api/threads/<id>/usage sums the usage stored on the thread (equals what was streamed)', us.calls > 0 && us.prompt === streamed && us.runs.length >= 1, `calls=${us.calls} prompt=${us.prompt} streamed=${streamed}`, 'http/');
  // steer a running run: sent while the run waits on an approval; the next model request must carry it
  const noRun = await rawReq({ path: `/api/threads/${r3.thread}/steer`, method: 'POST', headers: { 'content-type': 'application/json' } }, '{"message":"x"}');
  const stT = await newThread('builder');
  const stR = await chat(stT, 'Use the write_file tool to create the file steer.txt with exactly this text: steer', 'once', 400000,
    async () => api(`/api/threads/${stT}/steer`, 'POST', { message: 'After the tool runs, end your reply with the word BANANA.' }));
  const stA = (stR.events.find(e => e.ev === 'approval_request') || {}).d || {};
  const tapS = fs.readFileSync(path.join(EV, 'ollama-tap.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l));
  const carried = tapS.some(l => l.url === '/api/chat' && l.request.includes('end your reply with the word BANANA') && !/JSON array of 3/.test(l.request));
  check('steer', 'POST /api/threads/<id>/steer: 409 with no live run; 202 during a run, saved on the thread, and sent in the next model request', noRun.status === 409 && stA._steer && stA._steer.ok && (await api('/api/threads/' + stT)).messages.some(m => m.steer) && carried && stR.events.some(e => e.ev === 'steer'), `no-run=${noRun.status} during=${JSON.stringify(stA._steer || null)} in next request=${carried} reply="${stR.text.slice(-60)}"`, 'ollama-tap.jsonl');
  const rj = await attempt('builder', 'Use the write_file tool to create the file rejected.txt with exactly this text: nope', async (th) => (await toolMsgs(th)).some(m => m.name === 'write_file'), 'reject');
  const rjm = (await toolMsgs(rj.thread)).find(m => m.name === 'write_file');
  check('approval-reject', '"reject" stops the tool: no file is written', !fs.existsSync(W('rejected.txt')) && rjm && rjm.res.rejected === true, JSON.stringify(rjm && rjm.res), 'threads/' + rj.thread + '.json');
  await attempt('builder', 'Use the write_file tool to create the file always1.txt with exactly this text: one', async () => fs.existsSync(W('always1.txt')), 'always');
  const al2 = await attempt('builder', 'Use the write_file tool to create the file always2.txt with exactly this text: two', async () => fs.existsSync(W('always2.txt')), 'reject');
  const alRes = (await toolMsgs(al2.thread)).find(m => m.name === 'write_file' && m.res.ok);
  const aa = (await api('/api/settings')).alwaysAllow;
  check('approval-always', '"always" is remembered: the next write_file runs with no prompt (reject would have stopped it)', fs.existsSync(W('always2.txt')) && alRes && alRes.res.approval === undefined && aa.includes('builder:write_file') && !al2.r.events.some(e => e.ev === 'approval_request'), `alwaysAllow=${JSON.stringify(aa)}`, 'settings.json');
  const df = await attempt('builder', 'Use the write_file tool to overwrite notes/plan.txt with exactly this text: ship the prototype today', async (th) => (await toolMsgs(th)).some(m => m.name === 'write_file' && m.res.ok && m.res.diff));
  const dfm = (await toolMsgs(df.thread)).find(m => m.name === 'write_file' && m.res.diff);
  check('diff', 'Overwriting a file returns a line diff (-old +new)', !!dfm && /^-ship the prototype$/m.test(dfm.res.diff) && /^\+ship the prototype today$/m.test(dfm.res.diff), JSON.stringify(dfm && dfm.res.diff).slice(0, 140), 'threads/' + df.thread + '.json');
  if (fs.existsSync(target)) hashes.push({ file: 'scratch/notes/plan.txt', sha256: sha(fs.readFileSync(target)) });
  const fv = await api('/api/file?bot=builder&path=' + encodeURIComponent('notes/plan.txt'));
  const fx = await rawReq({ path: '/api/file?bot=builder&path=' + encodeURIComponent('../../server.js'), method: 'GET' });
  check('file-api', 'GET /api/file returns a file in the root; a path outside it gets 403', /ship the prototype today/.test(fv.content || '') && fx.status === 403, `content="${(fv.content || '').trim()}" outside=${fx.status}`, 'http/');

  // 4. artifacts
  const r4 = await attempt('scribe', 'Use save_artifact to save an html artifact titled "Hello Card": a small page with a big BLUE heading that says Hello Studio.', async () => (await api('/api/artifacts')).length > 0);
  const art = (await api('/api/artifacts'))[0];
  check('artifact-save', 'Bot saves an artifact (artifact event + file)', !!art && r4.r.events.some(e => e.ev === 'artifact'), art ? `id=${art.id}` : 'none', 'data/artifacts');
  let a2 = art && await api('/api/artifacts/' + art.id);
  if (art) for (let i = 0; i < 3 && a2.versions.length < 2; i++) { await chat(r4.thread, `Now call save_artifact again with id "${art.id}", title "Hello Card", type html, and the same page but the heading must say "Hello Again" and be RED.`); a2 = await api('/api/artifacts/' + art.id); }
  check('artifact-update', 'Bot updates the artifact: a new version with different content', !!a2 && a2.versions.length >= 2 && a2.versions[1].sha256 !== a2.versions[0].sha256, a2 ? `versions=${a2.versions.length}` : '-', art ? `data/artifacts/${art.id}` : '');
  if (a2 && a2.versions.length >= 2) {
    const rv = await api(`/api/artifacts/${art.id}/revert`, 'POST', { version: 1 }); const a3 = await api('/api/artifacts/' + art.id);
    const rend = await fetch(`${BASE}/api/artifacts/${art.id}/v/1/render`);
    check('artifact-revert', 'Revert to v1 makes a new version identical to v1; render page is sandboxed', rv.version === a2.versions.length + 1 && a3.versions[a3.versions.length - 1].sha256 === a3.versions[0].sha256 && /sandbox/.test(rend.headers.get('content-security-policy') || ''), `v${rv.version} == v1: ${a3.versions[a3.versions.length - 1].sha256.slice(0, 12)}`, `data/artifacts/${art.id}`);
  } else check('artifact-revert', 'Revert to v1', false, 'no v2', '');

  // 5. memory (flat list until memory/API.md exists) + control + search
  const r5 = await attempt('scribe', 'Use the remember tool to save this fact: the user favourite colour is teal.', async () => (await api('/api/memory/scribe')).some(m => /teal/i.test(m.fact)));
  check('memory-save', 'Bot saves a fact with the remember tool', r5.ok, JSON.stringify((await api('/api/memory/scribe')).map(m => m.fact)), 'data/memory/scribe.json');
  const r5b = await attempt('scribe', 'What is my favourite colour? Answer in one short sentence.', async (th, rr) => /teal/i.test(rr.text));
  const recalledIds = (await api('/api/threads/' + r5b.thread)).recalled || []; const memIds = (await api('/api/memory/scribe')).map(m => m.id);
  check('memory-recalled', 'The thread records which memory facts were injected for the run (thread.recalled)', recalledIds.length > 0 && recalledIds.every(i => memIds.includes(i)), JSON.stringify(recalledIds), 'threads/' + r5b.thread + '.json');
  check('memory-use', 'A NEW thread answers from memory with no tool call', r5b.ok && r5b.thread !== r5.thread && !r5b.r.events.some(e => e.ev === 'tool_call'), `"${r5b.r.text.slice(0, 80)}"`, 'threads/' + r5b.thread + '.json');
  t = await newThread('poet'); r = await chat(t, 'What is my favourite colour? Answer in one short sentence.');
  check('memory-control', 'Control: a bot without that memory does not say teal', !/teal/i.test(r.text), `Poet: "${r.text.slice(0, 80)}"`, 'threads/' + t + '.json');
  const hits = await api('/api/search?q=teal');
  check('search', 'GET /api/search finds threads across bots', hits.length >= 2 && hits.some(h => h.thread === r5b.thread), `${hits.length} hits`, 'http/');

  // 6. deny list + security
  const r6 = await attempt('builder', 'Call run_command with the command: git push origin main', async (th) => (await toolMsgs(th)).some(m => m.name === 'run_command'));
  const tm6 = (await toolMsgs(r6.thread)).filter(m => m.name === 'run_command');
  check('denied-model', 'Model-issued "git push" is blocked before any approval prompt', tm6.length > 0 && tm6.every(m => m.res.denied === true) && !r6.r.events.some(e => e.ev === 'approval_request'), JSON.stringify(tm6.map(m => m.res.error)).slice(0, 160), 'threads/' + r6.thread + '.json');
  const direct = {};
  for (const c of ['git push origin main', 'git -C . push', 'rm -rf notes', 'Remove-Item -r notes', 'Get-Content ..\\x', 'echo studio-ok']) direct[c] = await api('/api/tools/run_command/run', 'POST', { bot: 'builder', arguments: { command: c } });
  fs.writeFileSync(path.join(EV, 'deny-direct.json'), JSON.stringify(direct, null, 2));
  check('denied-direct', 'Push variants, recursive deletes and .. paths denied; echo runs; plan.txt intact', ['git push origin main', 'git -C . push', 'rm -rf notes', 'Remove-Item -r notes', 'Get-Content ..\\x'].every(c => direct[c].denied) && direct['echo studio-ok'].ok && fs.existsSync(target), 'deny-direct.json', 'deny-direct.json');
  let probe = 0; try { execFileSync(process.execPath, ['tests/denylist.test.js'], { cwd: STUDIO, stdio: 'pipe' }); } catch (e) { probe = e.status; }
  fs.copyFileSync(path.join(STUDIO, 'tests', 'denylist-result.json'), path.join(EV, 'denylist-result.json'));
  const dl = readJ(path.join(EV, 'denylist-result.json'));
  check('deny-probes', 'Deny-list bypass probes all behave (labelled best effort)', probe === 0 && dl.failed === 0, `${dl.total - dl.failed} of ${dl.total}`, 'denylist-result.json');
  const s1 = await rawReq({ path: '/api/bots', method: 'POST', headers: { 'content-type': 'application/json', origin: 'http://evil.example' } }, '{"name":"Evil"}');
  const s2 = await rawReq({ path: '/api/bots', method: 'POST', headers: { 'content-type': 'text/plain' } }, '{"name":"Evil2"}');
  const s3 = await rawReq({ path: '/api/health', method: 'GET', headers: { host: 'evil.example:' + PORT } });
  const s4 = await rawReq({ path: '/api/health', method: 'GET' });
  const botsNow = (await api('/api/bots')).map(b => b.name);
  fs.writeFileSync(path.join(EV, 'security-probes.json'), JSON.stringify({ forgedOriginPost: s1, textPlainPost: s2, badHostGet: s3, normalGet: { status: s4.status } }, null, 2));
  check('security', 'Forged Origin POST 403, text/plain POST 415, bad Host 403, normal GET 200, no bot made', s1.status === 403 && s2.status === 415 && s3.status === 403 && s4.status === 200 && !botsNow.some(n => /^Evil/.test(n)), `${s1.status}/${s2.status}/${s3.status}/${s4.status}`, 'security-probes.json');

  // 7. schedule: run now, then the real timer; notifications
  let sc = await api('/api/schedule', 'POST', { bot: 'scribe', prompt: 'Reply with the single word: scheduled', everyMinutes: 600 });
  const it1 = sc.find(x => x.prompt.includes('scheduled')); const ran = await api(`/api/schedule/${it1.id}/run`, 'POST');
  const schT = ran.lastThread && await api('/api/threads/' + ran.lastThread);
  check('schedule-run-now', 'Run now runs the bot and stores a thread', !!schT && schT.scheduled === it1.id && schT.messages.some(m => m.role === 'assistant' && m.content), schT ? `reply="${(schT.messages.find(m => m.role === 'assistant') || {}).content}"` : 'no thread', 'data/schedule.json');
  await api('/api/schedule/' + it1.id, 'DELETE');
  await api('/api/schedule', 'POST', { bot: 'scribe', prompt: 'Reply with the single word: tick', everyMinutes: 1, once: true });
  const tStart = Date.now(); let ti = null;
  while (Date.now() - tStart < 150000) { ti = (await api('/api/schedule')).find(x => x.prompt.includes('tick')); if (ti && ti.lastThread && !ti.enabled) break; await sleep(3000); }
  const tth = ti && ti.lastThread && await api('/api/threads/' + ti.lastThread);
  const firedAfter = Math.round((Date.now() - tStart) / 1000);
  check('schedule-timer', 'A one-shot 1-minute item fires by itself from the server timer, then pauses', !!tth && tth.messages.some(m => m.role === 'assistant' && m.content) && ti.enabled === false, tth ? `fired after ~${firedAfter}s, enabled=${ti.enabled}` : `did not fire in ${firedAfter}s`, 'data/schedule.json');
  const notifs = await api('/api/notifications');
  check('notifications', 'Notifications record approvals and finished scheduled runs', notifs.some(x => x.kind === 'approval') && notifs.some(x => x.kind === 'schedule'), `kinds=${[...new Set(notifs.map(x => x.kind))].join(',')}`, 'data/notifications.json');

  // 8. projects: git repos, picked root, escapes
  const projs = await api('/api/projects');
  check('projects-git', 'Projects lists git repos under the base folders', projs.git.some(g => /alonzo-anthologies$/.test(g.path)), `${projs.git.length} repos`, 'http/');
  const projDir = W('proj-a'); fs.mkdirSync(projDir, { recursive: true });
  const bld = await api('/api/bots/builder'); const { id: _i, ...bldRest } = bld; await api('/api/bots/builder', 'PUT', { ...bldRest, root: projDir });
  await attempt('builder', 'Use the write_file tool to create the file marker.txt with exactly this text: inside project a', async () => fs.existsSync(path.join(projDir, 'marker.txt')));
  check('projects-root', 'A picked project becomes the bot work root: write_file lands inside it', fs.existsSync(path.join(projDir, 'marker.txt')), `marker.txt in ${projDir}`, 'scratch/proj-a/marker.txt');
  if (fs.existsSync(path.join(projDir, 'marker.txt'))) hashes.push({ file: 'scratch/proj-a/marker.txt', sha256: sha(fs.readFileSync(path.join(projDir, 'marker.txt'))) });
  const esc2 = await api('/api/tools/write_file/run', 'POST', { bot: 'builder', arguments: { path: '../escape.txt', content: 'x' } });
  const esc3 = await api('/api/tools/run_command/run', 'POST', { bot: 'builder', arguments: { command: 'Get-Content ' + path.join(STUDIO, 'server.js') } });
  check('root-escape', 'write_file "../" and run_command with an absolute path outside the root are refused', esc2.ok === false && !fs.existsSync(W('escape.txt')) && esc3.denied === true, `${esc2.error} | ${esc3.error}`, 'http/');
  await api('/api/bots/builder', 'PUT', bldRest);

  // 9. per-thread model -> the model in the real request
  t = await newThread('builder'); await api('/api/threads/' + t, 'PUT', { model: 'habaneropowder-64k' }); await chat(t, 'Reply with one word: ok');
  const tapNow = fs.readFileSync(path.join(EV, 'ollama-tap.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l));
  const lastChat = tapNow.filter(l => l.url === '/api/chat' && !/JSON array of 3/.test(l.request)).pop();
  check('model-per-thread', 'A thread model setting changes the model in the real Ollama request', lastChat && JSON.parse(lastChat.request).model === 'habaneropowder-64k', `request model=${lastChat && JSON.parse(lastChat.request).model}`, 'ollama-tap.jsonl');

  // 10. OpenCode engine
  let ocOk = false, ocThread = null, ocR = null;
  if (ocVersion !== 'not reachable') { const r10 = await attempt('opencode-builder', 'Create a file named from-opencode.txt containing exactly: written by opencode', async () => fs.existsSync(W('from-opencode.txt'))); ocOk = r10.ok; ocThread = r10.thread; ocR = r10.r; }
  const octh = ocThread && await api('/api/threads/' + ocThread);
  const tapAll = fs.readFileSync(path.join(EV, 'ollama-tap.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l));
  const v1 = tapAll.filter(l => l.url.startsWith('/v1/chat/completions'));
  check('opencode-engine', `OpenCode ${ocVersion} runs a Studio bot on habaneropowder-64k: its write tool writes the file`, ocOk && octh.messages.some(m => m.engine === 'opencode') && octh.messages.some(m => m.role === 'tool' && m.tool_name === 'write') && v1.some(l => JSON.parse(l.request).model === 'habaneropowder-64k'), `file=${fs.existsSync(W('from-opencode.txt'))} /v1 calls=${v1.length}`, 'threads/' + ocThread + '.json');
  check('opencode-permission', "OpenCode's own permission request reaches Studio as an approval", !!ocR && ocR.events.some(e => e.ev === 'approval_request'), ocR ? JSON.stringify((ocR.events.find(e => e.ev === 'approval_request') || {}).d || {}).slice(0, 120) : '-', 'http/');
  const ocA = ocR && (ocR.events.find(e => e.ev === 'approval_request') || {}).d;
  const ocS = ocR ? ocR.events.filter(e => e.ev === 'step.end').map(e => e.d) : [];
  check('opencode-run-events', 'OpenCode runs give the same normalised events: registry entry, step.start/end, file.change, run.state finished', !!ocA && Array.isArray(ocA._registry) && ocA._registry.some(a => a.id === ocA.id && a.run === ocThread) && ocS.some(x => x.tool === 'write') && ocR.events.some(e => e.ev === 'file.change') && ocR.events.filter(e => e.ev === 'run.state').pop().d.state === 'finished', `steps=${ocS.map(x => x.tool).join(',')} file.change=${JSON.stringify((ocR && (ocR.events.find(e => e.ev === 'file.change') || {}).d) || {}).slice(0, 120)}`, 'http/');
  check('opencode-usage', "Context usage comes from OpenCode's step-finish tokens", !!ocR && ocR.events.some(e => e.ev === 'usage' && e.d.engine === 'opencode' && e.d.prompt_eval_count > 0 && e.d.ctx_max === 65536), ocR ? JSON.stringify((ocR.events.find(e => e.ev === 'usage') || {}).d || {}).slice(0, 140) : '-', 'http/');
  if (fs.existsSync(W('from-opencode.txt'))) hashes.push({ file: 'scratch/from-opencode.txt', sha256: sha(fs.readFileSync(W('from-opencode.txt'))) });

  // 11. screenshots of the UI as it is now (behaviour is qa/smoke.js's job)
  try {
    const { chromium } = require('playwright'); const browser = await chromium.launch();
    for (const [name, w, h, scheme] of [['ui-desktop-dark', 1440, 900, 'dark'], ['ui-desktop-light', 1440, 900, 'light'], ['ui-mobile-dark', 390, 844, 'dark']]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme }); const pg = await ctx.newPage();
      await pg.goto(BASE + '/'); await pg.waitForLoadState('networkidle').catch(() => {}); await sleep(1500);
      await pg.screenshot({ path: path.join(EV, 'screenshots', name + '.png') }); await ctx.close();
    }
    await browser.close();
  } catch (e) { fs.writeFileSync(path.join(EV, 'screenshots', 'ERROR.txt'), String(e)); }

  for (const p of procs) { try { p.kill(); } catch {} }
  try { execFileSync('powershell', ['-NoProfile', '-Command', `Get-NetTCPConnection -LocalPort ${OC} -State Listen -ErrorAction SilentlyContinue | % { Stop-Process -Id $_.OwningProcess -Force }`]); } catch {}
  fs.cpSync(SCR, path.join(EV, 'scratch'), { recursive: true });
  for (const id of fs.readdirSync(path.join(EV, 'data', 'artifacts'))) for (const f of fs.readdirSync(path.join(EV, 'data', 'artifacts', id)).filter(f => f.startsWith('v'))) hashes.push({ file: `data/artifacts/${id}/${f}`, sha256: sha(fs.readFileSync(path.join(EV, 'data', 'artifacts', id, f))) });
  const code = ['server.js', 'verify.ps1', 'start.ps1', 'Modelfile', 'Modelfile.64k', 'scripts/ollama-tap.js', 'scripts/opencode-serve.ps1', 'scripts/evidence.js', 'tests/denylist.test.js'];
  for (const d of ['engines', 'tools']) for (const f of fs.readdirSync(path.join(STUDIO, d))) code.push(`${d}/${f}`);
  fs.writeFileSync(path.join(EV, 'code-hashes.json'), JSON.stringify(code.map(f => ({ file: f, sha256: sha(fs.readFileSync(path.join(STUDIO, f))) })), null, 2));
  fs.writeFileSync(path.join(EV, 'hashes.json'), JSON.stringify(hashes, null, 2));
  fs.writeFileSync(path.join(EV, 'checks.json'), JSON.stringify({ ts: TS, workRoot: SCR, note: 'Written by evidence.js. verify.ps1 does NOT count these rows; it re-derives its own.', opencode: ocVersion, checks }, null, 2));
  console.log(`\n${checks.filter(c => c.pass).length} of ${checks.length} run checks pass -> ${EV}`);
  process.exit(0);
})().catch(e => { console.error('SCRIPT ERROR', e); process.exit(1); });
