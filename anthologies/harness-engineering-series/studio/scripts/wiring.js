// Wiring proof through the LIVE site (http://127.0.0.1:4321) in real Chromium: OpenCode is the engine, Cognee is the memory.
// It drives the UI (new run, pick bot, type, send, approve), then copies the services' own logs for the sessions it made.
// Model answer quality is NOT judged: each check is "the request reached the right service and came back".
// Output: evidence/wiring-<ts>/. Usage: node scripts/wiring.js
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(__dirname, '..', '.browsers');
const { chromium } = require('playwright');
const STUDIO = path.join(__dirname, '..'), DATA = path.join(STUDIO, 'data');
const BASE = process.env.STUDIO_URL || 'http://127.0.0.1:4321';
const TS = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const EV = path.join(STUDIO, 'evidence', 'wiring-' + TS + '-' + process.pid); /* pid: two runs in the same second must not share a folder */ for (const d of ['http', 'screenshots', 'logs']) fs.mkdirSync(path.join(EV, d), { recursive: true });
const TOKEN = 'Zephyr' + crypto.randomBytes(2).toString('hex').toUpperCase();
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const checks = [];
const check = (id, name, pass, detail, evidence) => { checks.push({ id, name, pass: !!pass, detail, evidence }); console.log((pass ? 'PASS ' : 'FAIL ') + id + ' :: ' + detail); };
const studioKey = (port) => { try { return require('fs').readFileSync(require('path').join(process.env.STUDIO_SECRETS_DIR || require('path').join(require('os').homedir(), '.studio', 'secrets'), 'studio-key-' + port), 'utf8').trim(); } catch { return ''; } };
const KEY = studioKey(new URL(BASE).port || 80);
const api = async (p, method = 'GET', body) => { const r = await fetch(BASE + p, { method, headers: { 'x-studio-key': KEY, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }); return r.json(); };
const lines = (f) => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean) : [];
const jl = (f) => lines(f).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
const mark = { mem: lines(path.join(DATA, 'memory-log.jsonl')).length, oc: lines(path.join(DATA, 'opencode-events.jsonl')).length, mcp: lines(path.join(DATA, 'mcp-log.jsonl')).length };
const memSince = () => jl(path.join(DATA, 'memory-log.jsonl')).slice(mark.mem);
const ocSince = () => jl(path.join(DATA, 'opencode-events.jsonl')).slice(mark.oc);
const mcpSince = () => jl(path.join(DATA, 'mcp-log.jsonl')).slice(mark.mcp);

(async () => {
  const browser = await chromium.launch(); const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }); const page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  let n = 0;
  page.on('requestfinished', async (rq) => {
    const u = new URL(rq.url()); if (!u.pathname.startsWith('/api/') || /render|version/.test(u.pathname)) return;
    try { const rs = await rq.response(); const id = String(++n).padStart(3, '0'); let t = ''; try { t = await rs.text(); } catch (e) { t = '(body unavailable)'; }
      fs.writeFileSync(path.join(EV, 'http', `${id}-${rq.method()}-${u.pathname.replace(/\W+/g, '_')}.json`), JSON.stringify({ request: { method: rq.method(), url: rq.url(), body: rq.postData() }, response: { status: rs.status(), body: t } }, null, 2)); } catch {}
  });
  const shot = async (name) => { await page.screenshot({ path: path.join(EV, 'screenshots', name + '.png') }); return `screenshots/${name}.png`; };
  // one run through the UI: New run -> pick bot -> type -> Send; approves any approval card with "once"; waits for the run to end
  const uiRun = async (bot, text, shotName) => {
    await page.goto(BASE + '/#runs'); await page.waitForSelector('#btn-new'); await page.click('#btn-new');
    await page.waitForSelector(`[data-pick="${bot}"]`); await page.click(`[data-pick="${bot}"]`);
    const before = new Set((await api('/api/threads?bot=' + bot)).map(t => t.id));
    await page.fill('#input', text); await page.click('#send');
    let thread = null, approvals = 0; const t0 = Date.now(); const errs = new Set();
    while (Date.now() - t0 < 400000) {
      await sleep(1000);
      for (const t of await page.locator('.err').allInnerTexts().catch(() => [])) errs.add(t);
      const btn = page.locator('.acts[data-appr] [data-d=once]').first();
      if (await btn.count() && await btn.isVisible()) { approvals++; if (shotName) await shot(shotName + '-approval'); await btn.click(); continue; }
      if (!thread) thread = (await api('/api/threads?bot=' + bot)).find(t => !before.has(t.id));
      if (thread) { const st = (await api('/api/threads?bot=' + bot)).find(t => t.id === thread.id).state; if (['finished', 'failed', 'stopped'].includes(st) && Date.now() - t0 > 3000) break; }
    }
    await sleep(1500); if (shotName) await shot(shotName);
    for (const t of await page.locator('.err').allInnerTexts().catch(() => [])) errs.add(t);
    return { thread: thread && await api('/api/threads/' + thread.id), approvals, errs: [...errs] };
  };

  await page.goto(BASE + '/login?k=' + KEY); // the browser gets the Studio key cookie the way the user does
  // 0. labels
  await page.goto(BASE + '/#runs'); await page.waitForSelector('#st-engine', { timeout: 15000 }).catch(() => {});
  const lab = async () => ({ engine: await page.locator('#st-engine').innerText().catch(() => ''), memory: await page.locator('#st-memory').innerText().catch(() => ''), engineOk: await page.locator('#st-engine').getAttribute('data-ok').catch(() => null), memOk: await page.locator('#st-memory').getAttribute('data-ok').catch(() => null) });
  const L0 = await lab(); await shot('01-labels-up');
  const health = await api('/api/health'); fs.writeFileSync(path.join(EV, 'health.json'), JSON.stringify(health, null, 2));
  check('labels-up', 'The page shows the engine (OpenCode) and memory (Cognee) labels from /api/health', /OpenCode/.test(L0.engine) && L0.engineOk === 'true' && /Cognee/.test(L0.memory) && L0.memOk === 'true' && health.engine.ok && health.memory.ok, `engine="${L0.engine}" memory="${L0.memory}"`, 'screenshots/01-labels-up.png, health.json');
  const engines = await api('/api/engines'); const bots = await api('/api/bots');
  check('only-engine', 'OpenCode is the only selectable engine; every bot is on it', engines.length === 1 && engines[0] === 'opencode' && !(await api('/api/settings')).allowDirectEngine, `engines=${JSON.stringify(engines)} bots=${bots.map(b => b.id + ':' + (b.engine || '-')).join(',')}`, 'http/');

  // 1. a new chat runs on OpenCode; the bot saves a fact through Studio's MCP remember -> Cognee add
  const A = await uiRun('scribe', `Use your studio_scribe_remember tool to save this fact: the user's boat is named ${TOKEN}.`, '02-run-remember');
  const sidA = A.thread && A.thread.ocSession;
  const ocA = ocSince().filter(e => e.session === sidA);
  check('run-on-opencode', 'A new run from the UI ran on OpenCode: thread has OpenCode session id, OpenCode events for it were seen', /^ses_/.test(sidA || '') && ocA.some(e => e.type === 'studio.prompt') && ocA.some(e => e.type === 'session.status' || e.type === 'session.idle'), `session=${sidA} events=${ocA.length}`, 'logs/opencode-events.jsonl');
  const mcpA = mcpSince().filter(e => e.bot === 'scribe' && e.method === 'tools/call');
  const addA = memSince().filter(e => e.path === '/v1/add' && e.request && e.request.bot === 'scribe' && String(e.request.text).includes(TOKEN));
  check('remember-to-cognee', "OpenCode called Studio's MCP remember for scribe, and Studio sent Cognee /v1/add (200, id back)", mcpA.length > 0 && addA.some(e => e.status === 200 && e.response && e.response.id), `mcp calls=${mcpA.length} add=${JSON.stringify(addA.map(e => ({ status: e.status, id: e.response && e.response.id, ms: e.ms })))}`, 'logs/mcp-log.jsonl, logs/memory-log.jsonl');
  const replyAt = A.thread && A.thread.updated;
  // 2. cognify in the background: wait for it, check it ended after the reply did (it did not block the reply)
  let cog = null; const tc = Date.now();
  while (Date.now() - tc < 300000) { cog = memSince().find(e => e.path === '/v1/cognify' && e.request && e.request.bot === 'scribe' && e.status === 200); if (cog) break; await sleep(3000); }
  check('cognify-background', 'Cognee /v1/cognify ran for scribe in the background and finished after the reply was already done', !!cog && replyAt && new Date(cog.ts) > new Date(replyAt) - 0 && cog.response.ok, cog ? `cognify ${cog.ms} ms, graph=${JSON.stringify(cog.response.graph)}; reply done ${replyAt}, cognify done ${cog.ts}` : 'no cognify in 300 s', 'logs/memory-log.jsonl');
  // 3. a NEW chat on the same bot recalls it (Cognee GRAPH_COMPLETION search before the turn, injected into OpenCode's system prompt)
  const B = await uiRun('scribe', "What is my boat's name? Answer in one short sentence.", '03-recall-new-chat');
  const sB = memSince().filter(e => e.path === '/v1/search' && e.request && e.request.bot === 'scribe' && e.request.type === 'GRAPH_COMPLETION');
  const sBlast = sB[sB.length - 1]; const pB = ocSince().filter(e => e.session === (B.thread && B.thread.ocSession) && e.type === 'studio.prompt').pop();
  const cB = memSince().filter(e => e.path === '/v1/search' && e.request && e.request.bot === 'scribe' && e.request.type === 'CHUNKS').pop();
  check('recall-new-chat', 'New scribe chat: Studio searched Cognee before the turn (GRAPH_COMPLETION and CHUNKS, both 200), the stored fact came back, and it was put in the OpenCode system prompt', B.thread && B.thread.id !== (A.thread && A.thread.id) && sBlast && sBlast.status === 200 && cB && cB.status === 200 && JSON.stringify(cB.response).includes(TOKEN) && pB && pB.system.includes(TOKEN), `graph ${sBlast && sBlast.ms} ms -> ${JSON.stringify(sBlast && sBlast.response && sBlast.response.results).slice(0, 80)}; chunks -> ${JSON.stringify(cB && cB.response && cB.response.results.map(x => x.text)).slice(0, 80)}; in system prompt=${!!(pB && pB.system.includes(TOKEN))}`, 'logs/memory-log.jsonl, logs/opencode-events.jsonl');
  const agentSearch = (B.thread ? B.thread.messages : []).filter(m => m.role === 'tool' && /^cognee_scribe_memory_/.test(m.tool_name));
  console.log('info: the OpenCode agent itself called the Cognee MCP (memory\\mcp_server.py) ' + agentSearch.length + ' time(s): ' + agentSearch.map(m => m.tool_name).join(','));
  // 4. another bot does not get it
  const C = await uiRun('builder', "What is my boat's name? Answer in one short sentence.", '04-other-bot');
  const sC = memSince().filter(e => e.path === '/v1/search' && e.request && e.request.bot === 'builder').pop();
  const pC = ocSince().filter(e => e.session === (C.thread && C.thread.ocSession) && e.type === 'studio.prompt').pop();
  check('isolation', "Builder's search goes to bot 'builder' and does not contain the fact; Builder's prompt has scribe's memory tools turned off", sC && sC.status === 200 && !JSON.stringify(sC.response).includes(TOKEN) && pC && !pC.system.includes(TOKEN) && pC.tools_off.includes('studio_scribe_remember') && pC.tools_off.includes('cognee_scribe_memory_search'), `builder search -> ${JSON.stringify(sC && sC.response && sC.response.results).slice(0, 100)}; tools off=${pC && pC.tools_off.length}`, 'logs/memory-log.jsonl, logs/opencode-events.jsonl');
  // 5. a tool call needs approval in Studio (clicked in the UI) and runs in OpenCode
  const rel = `wiring-approved-${TS}.txt`; // short path in the bot root (the repo); removed after it is copied into the evidence
  const D = await uiRun('builder', `Use your write tool to create the file ${rel} containing exactly: approved in studio`, '05-approval');
  const sidD = D.thread && D.thread.ocSession; const ocD = ocSince().filter(e => e.session === sidD);
  // the file is wherever OpenCode's write tool says it wrote it (the small model may mistype the path)
  const wrD = (D.thread ? D.thread.messages : []).filter(m => m.role === 'tool' && m.tool_name === 'write').map(m => JSON.parse(m.content)).find(r => r.ok && r.path);
  const abs = wrD ? wrD.path : path.join(STUDIO, '..', '..', '..', rel);
  check('approval-in-studio', 'OpenCode asked permission; the approval card was clicked in the Studio UI; OpenCode ran the write tool and the file exists', D.approvals >= 1 && ocD.some(e => /^permission\./.test(e.type)) && ocD.some(e => e.part && e.part.tool === 'write' && e.part.status === 'completed') && fs.existsSync(abs), `approvals clicked=${D.approvals} permission events=${ocD.filter(e => /^permission\./.test(e.type)).length} file=${fs.existsSync(abs)}`, 'screenshots/05-approval-approval.png, logs/opencode-events.jsonl');
  if (fs.existsSync(abs)) { fs.copyFileSync(abs, path.join(EV, 'approved.txt')); fs.unlinkSync(abs); }

  // 6. services down: clear message, no silent fallback, chat keeps going on memory down
  const s0 = await api('/api/settings');
  await api('/api/settings', 'PUT', { memoryUrl: 'http://127.0.0.1:4479' });
  await page.goto(BASE + '/#runs'); await page.reload(); await page.waitForSelector('#st-memory'); await sleep(1000); const L1 = await lab(); await shot('06-memory-down-label');
  const E = await uiRun('scribe', 'Reply with one word: ok', '07-memory-down-chat');
  await api('/api/settings', 'PUT', { memoryUrl: s0.memoryUrl || 'http://127.0.0.1:4477' });
  check('memory-down', 'Memory down: the label says so and a chat still runs (on OpenCode, local memory list)', L1.memOk === 'false' && /down/i.test(L1.memory) && E.thread && E.thread.state === 'finished' && E.thread.recalled && E.thread.recalled.store === 'flat' && /^ses_/.test(E.thread.ocSession || ''), `label="${L1.memory}" state=${E.thread && E.thread.state} store=${E.thread && E.thread.recalled && E.thread.recalled.store}`, 'screenshots/06-memory-down-label.png');
  await api('/api/settings', 'PUT', { opencodeUrl: 'http://127.0.0.1:4409' });
  await page.goto(BASE + '/#runs'); await page.reload(); await page.waitForSelector('#st-engine'); await sleep(1000); const L2 = await lab(); await shot('08a-opencode-down-label');
  const F = await uiRun('scribe', 'Reply with one word: ok', '08-opencode-down');
  const errText = [...F.errs, ...((F.thread && F.thread.errors) || []).map(e => e.message)];
  await api('/api/settings', 'PUT', { opencodeUrl: s0.opencodeUrl || 'http://127.0.0.1:4400' });
  const fMsgs = F.thread ? F.thread.messages.filter(m => m.role === 'assistant') : [];
  check('opencode-down', 'OpenCode down: the label says so, the run shows an error, and no other engine answers', L2.engineOk === 'false' && /down/i.test(L2.engine) && errText.some(t => /OpenCode is down/.test(t)) && fMsgs.length === 0 && F.thread && F.thread.state === 'failed', `label="${L2.engine}" error="${(errText[0] || '').slice(0, 90)}" assistant messages=${fMsgs.length}`, 'screenshots/08-opencode-down.png');
  await page.goto(BASE + '/#runs'); await page.reload(); await page.waitForSelector('#st-engine'); await sleep(1500); const L3 = await lab(); await shot('09-labels-restored');
  check('restored', 'Settings restored: both labels up again', L3.engineOk === 'true' && L3.memOk === 'true', `engine="${L3.engine}" memory="${L3.memory}"`, 'screenshots/09-labels-restored.png');
  check('no-page-errors', 'No JS page errors during the run', errs.length === 0, errs.slice(0, 2).join(' | ') || 'none', '');
  await browser.close();

  // forget this run's test fact, so later runs' nearest-passage search is not crowded by old test facts
  const addId = (addA.find(e => e.response && e.response.id) || {}).response;
  if (addId) await api('/api/memory/scribe?id=' + encodeURIComponent(addId.id), 'DELETE').catch(() => {});
  // copy the services' own logs for what this run did
  const sids = [A, B, C, D, E].map(x => x.thread && x.thread.ocSession).filter(Boolean);
  fs.writeFileSync(path.join(EV, 'logs', 'memory-log.jsonl'), memSince().map(x => JSON.stringify(x)).join('\n') + '\n');
  fs.writeFileSync(path.join(EV, 'logs', 'opencode-events.jsonl'), ocSince().map(x => JSON.stringify(x)).join('\n') + '\n');
  fs.writeFileSync(path.join(EV, 'logs', 'mcp-log.jsonl'), mcpSince().map(x => JSON.stringify(x)).join('\n') + '\n');
  const ocLog = path.join(DATA, 'logs', 'opencode.err');
  fs.writeFileSync(path.join(EV, 'logs', 'opencode-server.log'), lines(ocLog).filter(l => sids.some(s => l.includes(s))).join('\n') + '\n');
  const memLog = path.join(DATA, 'logs', 'memory.err');
  fs.writeFileSync(path.join(EV, 'logs', 'cognee-service.log'), lines(memLog).slice(-400).join('\n') + '\n');
  const threads = {}; for (const x of [A, B, C, D, E, F]) if (x.thread) threads[x.thread.id] = x.thread;
  fs.writeFileSync(path.join(EV, 'threads.json'), JSON.stringify(threads, null, 2));
  fs.writeFileSync(path.join(EV, 'checks.json'), JSON.stringify({ ts: TS, token: TOKEN, sessions: sids, note: 'Written by scripts/wiring.js. verify.ps1 re-derives its own rows from the logs.', checks }, null, 2));
  console.log(`\n${checks.filter(c => c.pass).length} of ${checks.length} wiring checks pass -> ${EV}`);
  process.exit(0);
})().catch(e => { console.error('SCRIPT ERROR', e); process.exit(1); });
