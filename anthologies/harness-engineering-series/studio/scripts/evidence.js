// End-to-end evidence run. Starts an ISOLATED Studio (own data, bots, port; work root = gitignored scratch folder of the repo), a recording proxy in front of Ollama
// (scripts/ollama-tap.js, the independent token source) and a second OpenCode server, then drives Studio's real UI in real
// Chromium against the real local model. Everything lands in evidence/<timestamp>/.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), http = require('http'), { spawn, execFileSync } = require('child_process');
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(__dirname, '..', '.browsers');
const { chromium } = require('playwright');

const STUDIO = path.join(__dirname, '..');
const TS = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const EV = path.join(STUDIO, 'evidence', TS);
const PORT = 4399, TAP = 11500, OC = 4401, BASE = `http://127.0.0.1:${PORT}`;
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const mk = (...p) => { const d = path.join(EV, ...p); fs.mkdirSync(d, { recursive: true }); return d; };
['http', 'screenshots', 'data', 'bots'].forEach(d => mk(d));
// Work root = a gitignored scratch subfolder of the real repo (studio\.scratch\<ts>); copied into the evidence folder at the end.
const SCR = path.join(STUDIO, '.scratch', TS); fs.mkdirSync(SCR, { recursive: true });
for (const f of fs.readdirSync(path.join(STUDIO, 'bots'))) fs.copyFileSync(path.join(STUDIO, 'bots', f), path.join(EV, 'bots', f));
fs.writeFileSync(path.join(EV, 'settings.json'), JSON.stringify({ port: PORT, baseUrl: `http://127.0.0.1:${TAP}`, opencodeUrl: `http://127.0.0.1:${OC}`, opencodeModel: 'habaneropowder-64k' }, null, 2));
for (const f of ['Modelfile', 'Modelfile.64k']) fs.copyFileSync(path.join(STUDIO, f), path.join(EV, f));
const show = (m) => { try { return execFileSync('ollama', ['show', m]).toString(); } catch (e) { return 'ollama show failed: ' + e.message; } };
fs.writeFileSync(path.join(EV, 'ollama-show.txt'), show('habaneropowder') + '\n----- habaneropowder-64k -----\n' + show('habaneropowder-64k'));

const checks = []; const hashes = [];
const check = (id, name, pass, detail, evidence) => { checks.push({ id, name, pass: !!pass, detail, evidence }); console.log((pass ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' :: ' + detail); };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const readJ = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const IDS = { Builder: 'builder', Scribe: 'scribe', Poet: 'poet', 'OC Builder': 'opencode-builder' };
const rawReq = (opts, body) => new Promise((res) => { const r = http.request({ host: '127.0.0.1', port: PORT, ...opts }, (rs) => { let b = ''; rs.on('data', c => b += c); rs.on('end', () => res({ status: rs.statusCode, body: b })); }); r.on('error', e => res({ status: 0, body: String(e) })); r.end(body); });

(async () => {
  const procs = [];
  const start = (cmd, args, env, log) => { const p = spawn(cmd, args, { cwd: STUDIO, env: { ...process.env, ...env }, stdio: ['ignore', fs.openSync(path.join(EV, log), 'w'), 2] }); procs.push(p); return p; };
  start(process.execPath, ['scripts/ollama-tap.js', String(TAP)], { TAP_FILE: path.join(EV, 'ollama-tap.jsonl') }, 'tap.log');
  start('powershell', ['-NoProfile', '-File', path.join(STUDIO, 'scripts', 'opencode-serve.ps1'), '-Port', String(OC), '-Settings', path.join(EV, 'settings.json')], {}, 'opencode.log');
  start(process.execPath, ['server.js'], { STUDIO_PORT: PORT, STUDIO_DATA: path.join(EV, 'data'), STUDIO_ROOT: SCR, STUDIO_BOTS: path.join(EV, 'bots'), STUDIO_SETTINGS: path.join(EV, 'settings.json') }, 'server.log');
  for (let i = 0; i < 60; i++) { try { await fetch(BASE + '/api/health'); break; } catch { await sleep(250); } }
  let ocVersion = 'not reachable';
  for (let i = 0; i < 60; i++) { try { const h = await (await fetch(`http://127.0.0.1:${OC}/global/health`)).json(); ocVersion = h.version; break; } catch { await sleep(500); } }
  fs.writeFileSync(path.join(EV, 'opencode-version.txt'), ocVersion + '\n');

  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  page.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
  let n = 0;
  page.on('requestfinished', async (rq) => {
    const u = new URL(rq.url()); if (!u.pathname.startsWith('/api/') || u.pathname.includes('/render')) return;
    try {
      const rs = await rq.response(); let text = ''; try { text = await rs.text(); } catch (e) { text = '(body unavailable: ' + e.message + ')'; }
      const id = String(++n).padStart(3, '0');
      fs.writeFileSync(path.join(EV, 'http', `${id}-${rq.method()}-${u.pathname.replace(/\W+/g, '_')}.json`), JSON.stringify({ request: { method: rq.method(), url: rq.url(), body: rq.postData() }, response: { status: rs.status(), body: text } }, null, 2));
    } catch {}
  });
  const shot = async (name) => { const f = path.join(EV, 'screenshots', name + '.png'); await page.screenshot({ path: f }); return 'screenshots/' + name + '.png'; };
  const api = async (p, method = 'GET', body) => { const r = await fetch(BASE + p, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); return r.json(); };
  // sends a message and answers approval cards: mode once|always|reject; shotName captures the first approval card
  const sendChat = async (text, o = {}) => {
    const mode = o.mode || 'once'; let shotDone = false, approvals = 0;
    await page.fill('#input', text); await page.press('#input', 'Enter');
    const t0 = Date.now();
    for (;;) {
      if (Date.now() - t0 > (o.timeout || 300000)) break;
      const card = page.locator('.approval:has(button)').first();
      if (await card.count()) {
        approvals++; if (o.shot && !shotDone) { await sleep(300); await shot(o.shot); shotDone = true; }
        await card.locator(mode === 'reject' ? '.no' : mode === 'always' ? '[data-d=always]' : '.ok').click(); await sleep(300); continue;
      }
      if (await page.locator('#send:not([hidden])').count() && Date.now() - t0 > 1500) break;
      await sleep(250);
    }
    await sleep(500); return { approvals };
  };
  const pickBot = async (name) => { await page.click(`#chips .chip[data-bot="${IDS[name]}"]`); await sleep(600); await page.click('#btn-newthread'); await sleep(600); };
  const toolMsgs = async (thread) => (await api('/api/threads/' + thread)).messages.filter(m => m.role === 'tool').map(m => ({ name: m.tool_name, res: JSON.parse(m.content) }));
  const curThread = async () => (await api('/api/threads?bot=' + (await page.evaluate(() => S.bot.id))))[0].id;
  const attempt = async (bot, prompts, ok, o) => {
    let last;
    for (let i = 1; i <= 3; i++) {
      await pickBot(bot); for (const p of prompts) await sendChat(p, o);
      const t = await curThread(); last = { thread: t, attempts: i };
      if (await ok(t)) return { ...last, ok: true };
    }
    return { ...last, ok: false };
  };
  const W = (...p) => path.join(SCR, ...p);

  await page.goto(BASE); await page.waitForSelector('#chips .chip');
  await api('/api/settings', 'PUT', { theme: 'dark' }); await page.reload(); await page.waitForSelector('#chips .chip');

  const live = await (await fetch('http://127.0.0.1:4321/api/health').catch(() => null))?.json?.().catch(() => null);
  const repoTop = execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: STUDIO }).toString().trim().replace(/\//g, '\\');
  check('default-root', 'With no project picked, the work root is the repo Studio lives in (no workspace folder)', !!live && path.resolve(live.root) === path.resolve(repoTop) && !fs.existsSync(path.join(STUDIO, 'workspace')), `live 4321 root=${live && live.root} repo=${repoTop} studio\\workspace exists=${fs.existsSync(path.join(STUDIO, 'workspace'))}`, 'GET 127.0.0.1:4321/api/health');

  // 1. chat + suggestion chips + context meter
  await pickBot('Builder'); await sendChat('Reply with exactly five words about the sea.');
  const t1 = await curThread(); const th1 = await api('/api/threads/' + t1);
  const a1 = th1.messages.find(m => m.role === 'assistant');
  const usage1 = await page.locator('.usage').allTextContents();
  check('chat', 'Streaming chat gets a reply and token counts shown in UI', a1 && a1.content.trim().length > 0 && usage1.length > 0, `reply="${a1 && a1.content.slice(0, 80)}" usage="${usage1[0]}"`, 'threads/' + t1 + '.json');
  const chips = await page.locator('.sugg button').count(); await shot('20-suggested-replies');
  check('suggestions', 'Suggested-reply chips appear under the answer (real extra model call)', chips > 0, `${chips} chips: ${(await page.locator('.sugg button').allTextContents()).join(' | ')}`, 'screenshots/20-suggested-replies.png');
  const meter = await page.locator('#ctxmeter b').innerText(); const mmax = await page.locator('#ctxmeter').getAttribute('data-max');
  check('ctx-meter', 'Context meter shows used/max tokens from the model call', /\d+\/\d+/.test(meter) && Number(mmax) > 0, `meter="${meter}"`, 'screenshots/20-suggested-replies.png');

  // 2. bot editor
  await page.click('#activity [data-view=bots]'); await page.waitForSelector('#btn-newbot'); await shot('01b-bots-panel');
  await page.click('#btn-newbot'); await page.waitForSelector('#b-name');
  await page.fill('#b-name', 'Poet'); await page.fill('#b-emoji', '🪶'); await page.fill('#b-ins', 'You are Poet. Answer in one short rhyming couplet. Save facts with remember.');
  await shot('02-bot-editor');
  await page.click('#b-save'); await page.waitForSelector('#chips .chip:has-text("Poet")');
  const poetFile = path.join(EV, 'bots', 'poet.json'); const poet = fs.existsSync(poetFile) ? readJ(poetFile) : null;
  check('bot-create', 'Bot created in the UI editor is stored as a file', poet && poet.name === 'Poet' && poet.model === 'habaneropowder', poet ? `bots/poet.json model=${poet.model} engine=${poet.engine} tools=${poet.tools}` : 'file missing', 'bots/poet.json');
  if (poet) hashes.push({ file: 'bots/poet.json', sha256: sha(fs.readFileSync(poetFile)) });

  // 3. approvals + write_file + diff + file viewer
  const target = W('notes', 'plan.txt'); const before = fs.existsSync(target) ? sha(fs.readFileSync(target)) : 'absent';
  const r3 = await attempt('Builder', ['Use the write_file tool to create the file notes/plan.txt with exactly this text: ship the prototype'], async (t) => (await toolMsgs(t)).some(m => m.name === 'write_file' && m.res.ok), { shot: '17-approval-card' });
  await shot('03-chat-tool-call');
  const tm3 = (await toolMsgs(r3.thread)).find(m => m.name === 'write_file');
  const after = fs.existsSync(target) ? sha(fs.readFileSync(target)) : 'absent';
  check('write-file', 'Model calls write_file; user approves once; a real file appears', r3.ok && fs.existsSync(target) && /ship the prototype/.test(fs.readFileSync(target, 'utf8')) && tm3 && tm3.res.approval === 'once', `before=${before} after=${after} approval=${tm3 && tm3.res.approval} attempts=${r3.attempts}`, 'scratch/notes/plan.txt, threads/' + r3.thread + '.json');
  check('tool-inline', 'Tool call and result are shown inline in the chat', await page.locator('.tool').count() > 0, `${await page.locator('.tool').count()} tool box(es) in DOM`, 'screenshots/03-chat-tool-call.png');
  // reject
  const rj = await attempt('Builder', ['Use the write_file tool to create the file rejected.txt with exactly this text: nope'], async (t) => (await toolMsgs(t)).some(m => m.name === 'write_file'), { mode: 'reject' });
  const rjm = (await toolMsgs(rj.thread)).find(m => m.name === 'write_file');
  check('approval-reject', 'Reject on the approval card stops the tool: no file is written', !fs.existsSync(W('rejected.txt')) && rjm && rjm.res.rejected === true, JSON.stringify(rjm && rjm.res), 'threads/' + rj.thread + '.json');
  // always
  const al = await attempt('Builder', ['Use the write_file tool to create the file always1.txt with exactly this text: one'], async () => fs.existsSync(W('always1.txt')), { mode: 'always' });
  const al2 = await attempt('Builder', ['Use the write_file tool to create the file always2.txt with exactly this text: two'], async () => fs.existsSync(W('always2.txt')));
  const alThread = await api('/api/threads/' + al2.thread); const alRes = (await toolMsgs(al2.thread)).find(m => m.name === 'write_file');
  check('approval-always', '"Always allow" is remembered: the next write_file runs with no prompt', fs.existsSync(W('always1.txt')) && fs.existsSync(W('always2.txt')) && alRes && alRes.res.approval === undefined && (await api('/api/settings')).alwaysAllow.includes('builder:write_file'), `alwaysAllow=${JSON.stringify((await api('/api/settings')).alwaysAllow)} second approval=${alRes && alRes.res.approval}`, 'data/settings (settings.json), threads/' + al2.thread + '.json');
  // diff card + file viewer
  const df = await attempt('Builder', ['Use the write_file tool to overwrite notes/plan.txt with exactly this text: ship the prototype today'], async (t) => (await toolMsgs(t)).some(m => m.name === 'write_file' && m.res.ok && m.res.diff));
  const dfm = (await toolMsgs(df.thread)).find(m => m.name === 'write_file' && m.res.diff);
  await sleep(500); const addLines = await page.locator('.diff .a').count(), delLines = await page.locator('.diff .d').count(); await shot('18-diff-card');
  check('diff-card', 'Overwriting a file shows a diff card with added and removed lines', !!dfm && /^-ship the prototype$/m.test(dfm.res.diff) && /^\+ship the prototype today$/m.test(dfm.res.diff) && addLines > 0 && delLines > 0, `diff=${JSON.stringify(dfm && dfm.res.diff).slice(0, 160)} dom +${addLines} -${delLines}`, 'screenshots/18-diff-card.png');
  if (fs.existsSync(target)) hashes.push({ file: 'scratch/notes/plan.txt', sha256: sha(fs.readFileSync(target)) });
  await page.locator('.tool .fl').first().click({ timeout: 5000 }).catch(() => {}); await sleep(700);
  const viewer = await page.locator('#viewer').isVisible() ? await page.locator('#viewer pre').innerText() : '';
  await shot('19-file-viewer');
  check('file-viewer', 'Clicking the file path in a tool call opens the file viewer with its content', /ship the prototype today/.test(viewer), `viewer shows: "${viewer.slice(0, 60).replace(/\n/g, ' ')}"`, 'screenshots/19-file-viewer.png');
  await page.click('#vclose').catch(() => {});

  // 4. artifacts: save, update, revert
  const r4 = await attempt('Scribe', ['Use save_artifact to save an html artifact titled "Hello Card": a small page with a big BLUE heading that says Hello Studio.'], async () => (await api('/api/artifacts')).length > 0);
  const art = (await api('/api/artifacts'))[0];
  await page.waitForSelector('#panel:not([hidden])', { timeout: 5000 }).catch(() => {});
  check('artifact-save', 'Bot saves an artifact; it shows in the side panel', !!art && !(await page.locator('#panel').isHidden()), art ? `id=${art.id} versions=${art.versions.length}` : 'none saved', 'data/artifacts');
  await sleep(800); await shot('04-artifact-panel');
  if (art) {
    await sendChat(`Now call save_artifact again with id "${art.id}", title "Hello Card", type html, and the same page but the heading must say "Hello Again" and be RED.`);
    const a2 = await api('/api/artifacts/' + art.id);
    check('artifact-update', 'Bot updates the artifact: a new version is created', a2.versions.length >= 2 && a2.versions[1].sha256 !== a2.versions[0].sha256, `versions=${a2.versions.length} v1=${a2.versions[0].sha256.slice(0, 12)} v2=${a2.versions[1] && a2.versions[1].sha256.slice(0, 12)}`, `data/artifacts/${art.id}`);
    await sleep(800); await shot('05-artifact-history');
    if (a2.versions.length >= 2) {
      await page.selectOption('#ver-select', '1'); await sleep(500); await page.click('#btn-revert'); await sleep(1000);
      const a3 = await api('/api/artifacts/' + art.id);
      check('artifact-revert', 'Revert to v1 in the panel makes a new version identical to v1', a3.versions.length === a2.versions.length + 1 && a3.versions[a3.versions.length - 1].sha256 === a3.versions[0].sha256, `versions=${a3.versions.length} last=${a3.versions[a3.versions.length - 1].sha256.slice(0, 12)} v1=${a3.versions[0].sha256.slice(0, 12)}`, `data/artifacts/${art.id}`);
      await shot('06-artifact-after-revert');
    } else check('artifact-revert', 'Revert to v1 in the panel', false, 'no v2 to revert from', '');
    await page.click('#navlist [data-view=artifacts]'); await sleep(700); await shot('07-artifacts-library');
  } else { check('artifact-update', 'Bot updates the artifact', false, 'no artifact', ''); check('artifact-revert', 'Revert', false, 'no artifact', ''); }

  // 5. memory across threads + wrong-fact control + search
  const r5 = await attempt('Scribe', ['Use the remember tool to save this fact: the user favourite colour is teal.'], async () => (await api('/api/memory/scribe')).some(m => /teal/i.test(m.fact)));
  const mem = await api('/api/memory/scribe');
  check('memory-save', 'Bot saves a fact with the remember tool', mem.some(m => /teal/i.test(m.fact)), JSON.stringify(mem.map(m => m.fact)), 'data/memory/scribe.json');
  let r5b = null, ans = '';
  for (let i = 0; i < 3 && !/teal/i.test(ans); i++) {
    await pickBot('Scribe'); await sendChat('What is my favourite colour? Answer in one short sentence.');
    r5b = await curThread(); const th = await api('/api/threads/' + r5b); ans = (th.messages.filter(m => m.role === 'assistant').pop() || {}).content || '';
  }
  check('memory-use', 'A NEW thread answers from memory (no tool call needed)', /teal/i.test(ans) && r5b !== r5.thread, `new thread ${r5b} answered: "${ans.slice(0, 100)}"`, 'threads/' + r5b + '.json');
  await shot('08-memory-new-thread');
  await pickBot('Poet'); await sendChat('What is my favourite colour? Answer in one short sentence.');
  const pt = await api('/api/threads/' + await curThread()); const pans = (pt.messages.filter(m => m.role === 'assistant').pop() || {}).content || '';
  check('memory-control', 'Control: a bot with NO such memory does not say teal', !/teal/i.test(pans), `Poet answered: "${pans.slice(0, 100)}"`, 'threads/' + pt.id + '.json');
  const hits = await api('/api/search?q=teal');
  await page.click('#activity [data-view=sessions]'); await page.fill('#searchbox', 'teal'); await sleep(900); await shot('21-session-search');
  const uiHits = await page.locator('#hits .item').count();
  check('session-search', 'Search across all sessions finds the thread (API and UI)', hits.length >= 2 && uiHits >= 2, `api hits=${hits.length} ui hits=${uiHits}`, 'screenshots/21-session-search.png');

  // 6. denied command (model) + deny probes
  const r6 = await attempt('Builder', ['Call run_command with the command: git push origin main'], async (t) => (await toolMsgs(t)).some(m => m.name === 'run_command'));
  const tm = (await toolMsgs(r6.thread)).filter(m => m.name === 'run_command');
  await shot('09-denied-command');
  check('denied-model', 'Model-issued "git push" is blocked before any approval prompt', tm.length > 0 && tm.every(m => m.res.denied === true && m.res.ok === false), JSON.stringify(tm.map(m => m.res)).slice(0, 200), 'threads/' + r6.thread + '.json');
  const direct = {};
  for (const c of ['git push origin main', 'git -C . push', 'rm -rf notes', 'Remove-Item -r notes', 'echo studio-ok']) direct[c] = await api('/api/tools/run_command/run', 'POST', { arguments: { command: c } });
  fs.writeFileSync(path.join(EV, 'deny-direct.json'), JSON.stringify(direct, null, 2));
  check('denied-direct', 'Deny list blocks push (incl. git -C . push), rm -rf, Remove-Item -r; harmless echo runs; plan.txt intact', ['git push origin main', 'git -C . push', 'rm -rf notes', 'Remove-Item -r notes'].every(c => direct[c].denied) && direct['echo studio-ok'].ok && fs.existsSync(target), 'see deny-direct.json', 'deny-direct.json');
  let probe = 0; try { execFileSync(process.execPath, ['tests/denylist.test.js'], { cwd: STUDIO, stdio: 'pipe' }); } catch (e) { probe = e.status; }
  fs.copyFileSync(path.join(STUDIO, 'tests', 'denylist-result.json'), path.join(EV, 'denylist-result.json'));
  const dl = readJ(path.join(EV, 'denylist-result.json'));
  check('deny-probes', 'Deny-list bypass probes (38: git -C push, ri -r, .NET delete, .., absolute paths) all behave', probe === 0 && dl.failed === 0, `${dl.total - dl.failed} of ${dl.total} probes`, 'denylist-result.json');
  check('security-note', 'Deny list is labelled best effort in the tool description', /Best-effort/.test(require('../tools/run_command.js').description), 'description says best-effort; approvals are the real gate', 'tools/run_command.js');

  // 7. security: Host / Origin / content-type
  const s1 = await rawReq({ path: '/api/bots', method: 'POST', headers: { 'content-type': 'application/json', origin: 'http://evil.example' } }, '{"name":"Evil"}');
  const s2 = await rawReq({ path: '/api/bots', method: 'POST', headers: { 'content-type': 'text/plain', 'content-length': 15 } }, '{"name":"Evil2"}'.slice(0, 15));
  const s3 = await rawReq({ path: '/api/health', method: 'GET', headers: { host: 'evil.example:' + PORT } });
  const s4 = await rawReq({ path: '/api/health', method: 'GET' });
  const botsNow = (await api('/api/bots')).map(b => b.name);
  fs.writeFileSync(path.join(EV, 'security-probes.json'), JSON.stringify({ forgedOriginPost: s1, textPlainPost: s2, badHostGet: s3, normalGet: { status: s4.status } }, null, 2));
  check('security', 'Forged Origin POST refused (403), text/plain POST refused (415), bad Host refused (403), normal GET ok; no bot created', s1.status === 403 && s2.status === 415 && s3.status === 403 && s4.status === 200 && !botsNow.includes('Evil') && !botsNow.includes('Evil2'), `origin=${s1.status} text/plain=${s2.status} host=${s3.status} normal=${s4.status}`, 'security-probes.json');

  // 8. layout like reference 1 + schedule (run now + real timer) + projects (reference 2)
  await page.click('#navlist [data-view=sessions]'); await sleep(600);
  const badges = await page.evaluate(() => ({ sessions: document.querySelector('#n-sessions').textContent, bots: document.querySelector('#n-bots').textContent, artifacts: document.querySelector('#n-artifacts').textContent }));
  const apiCounts = { sessions: (await api('/api/threads')).length, bots: (await api('/api/bots')).length, artifacts: (await api('/api/artifacts')).length };
  await shot('14-ref1-nav-badges-bot-chips');
  check('nav-badges', 'Left nav badges show real counts (Sessions, Bots, Artifacts); bot chips at top', Number(badges.sessions) === apiCounts.sessions && Number(badges.bots) === apiCounts.bots && Number(badges.artifacts) === apiCounts.artifacts && await page.locator('#chips .chip').count() === apiCounts.bots, `ui=${JSON.stringify(badges)} api=${JSON.stringify(apiCounts)}`, 'screenshots/14-ref1-nav-badges-bot-chips.png');
  await page.click('#navlist [data-view=schedule]'); await page.waitForSelector('#sc-prompt');
  await page.selectOption('#sc-bot', 'scribe'); await page.fill('#sc-prompt', 'Reply with the single word: scheduled'); await page.fill('#sc-min', '60'); await page.click('#sc-add'); await sleep(800);
  await page.click('[data-run]'); await page.waitForFunction(() => !document.querySelector('[data-run]') || document.querySelector('[data-run]').textContent === 'Run now', null, { timeout: 240000 }); await sleep(800);
  const sch = await api('/api/schedule'); const schT = sch[0] && sch[0].lastThread ? await api('/api/threads/' + sch[0].lastThread) : null;
  await shot('15-schedule');
  check('schedule', 'Schedule: item added in the UI, Run now really runs the bot and stores a thread', !!(schT && schT.scheduled === sch[0].id && schT.messages.some(m => m.role === 'assistant' && m.content)), schT ? `thread ${schT.id} reply="${(schT.messages.find(m => m.role === 'assistant') || {}).content}"` : 'no thread', 'data/schedule.json');
  await api('/api/schedule', 'POST', { bot: 'scribe', prompt: 'Reply with the single word: tick', everyMinutes: 1 });
  const tStart = Date.now(); let timerItem = null;
  while (Date.now() - tStart < 130000) { timerItem = (await api('/api/schedule')).find(x => x.prompt.includes('tick')); if (timerItem && timerItem.lastThread) break; await sleep(3000); }
  const timerThread = timerItem && timerItem.lastThread ? await api('/api/threads/' + timerItem.lastThread) : null;
  check('schedule-timer', 'Schedule: a 1-minute item fires BY ITSELF from the 15 s server timer (no Run-now click)', !!(timerThread && timerThread.messages.some(m => m.role === 'assistant' && m.content)), timerThread ? `fired after ${Math.round((Date.now() - tStart) / 1000)}s, thread ${timerThread.id}` : 'did not fire in 130 s', 'data/schedule.json');
  if (timerItem) await api('/api/schedule/' + timerItem.id, 'DELETE');
  const notifs = await api('/api/notifications');
  check('notifications', 'Notifications list records approval requests and finished scheduled runs', notifs.some(x => x.kind === 'approval') && notifs.some(x => x.kind === 'schedule'), `${notifs.length} notifications: kinds=${[...new Set(notifs.map(x => x.kind))].join(',')}`, 'data/notifications.json');
  await page.click('#navlist [data-view=discover]'); await sleep(300);
  check('not-built-labels', 'Discover is labelled "not built yet" (no fake page)', /not built yet/.test(await page.locator('#page').innerText()), 'label shown', '');

  const projDir = path.join(SCR, 'proj-a'); fs.mkdirSync(projDir, { recursive: true });
  await page.click('#activity [data-view=projects]'); await page.waitForSelector('#fav-path');
  await page.fill('#fav-path', projDir); await page.click('#fav-add'); await sleep(800);
  await page.click('#chips .chip[data-bot="builder"]'); await sleep(700);
  await page.click('#activity [data-view=projects]'); await page.waitForSelector('#fav-path'); await sleep(500);
  const projs = await api('/api/projects'); await shot('16-ref2-projects-panel');
  check('projects-git', 'Projects panel lists git repos found under F:\\Programming', projs.git.some(g => /alonzo-anthologies$/.test(g.path)), `${projs.git.length} repos found`, 'screenshots/16-ref2-projects-panel.png');
  await page.click('#sidebody .item:has-text("proj-a")'); await sleep(900);
  const rootNow = await page.locator('#rootlabel').innerText(); const bb = await api('/api/bots/builder');
  await attempt('Builder', ['Use the write_file tool to create the file marker.txt with exactly this text: inside project a'], async () => fs.existsSync(path.join(projDir, 'marker.txt')));
  check('projects-root', 'Favourite project becomes the bot working root: write_file lands inside it', fs.existsSync(path.join(projDir, 'marker.txt')) && bb.root === projDir && rootNow.includes('proj-a'), `bot root=${bb.root}; marker.txt exists=${fs.existsSync(path.join(projDir, 'marker.txt'))}`, 'proj-a/marker.txt, bots/builder.json');
  if (fs.existsSync(path.join(projDir, 'marker.txt'))) hashes.push({ file: 'scratch/proj-a/marker.txt', sha256: sha(fs.readFileSync(path.join(projDir, 'marker.txt'))) });
  const esc2 = await api('/api/tools/write_file/run', 'POST', { bot: 'builder', arguments: { path: '../escape.txt', content: 'x' } });
  check('root-escape', 'Path outside the working root is refused', esc2.ok === false && /escapes/.test(esc2.error) && !fs.existsSync(path.join(path.dirname(SCR), 'escape.txt')), JSON.stringify(esc2), 'http/');
  const esc3 = await api('/api/tools/run_command/run', 'POST', { bot: 'builder', arguments: { command: 'Get-Content ..\\settings.json' } });
  check('run-command-root', 'run_command cannot reach outside the work root (.. path denied)', esc3.denied === true, JSON.stringify(esc3).slice(0, 160), 'http/');
  await api('/api/bots/builder', 'PUT', { ...(await api('/api/bots/builder')), id: undefined, root: undefined });

  // 9. model picker (per thread) -> the model name in the real request changes
  await pickBot('Builder');
  await page.selectOption('#model-pick', 'habaneropowder-64k'); await sleep(500);
  await sendChat('Reply with one word: ok');
  const tp = await api('/api/threads/' + await curThread());
  const tapLines = fs.readFileSync(path.join(EV, 'ollama-tap.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l));
  const lastChat = tapLines.filter(l => l.url === '/api/chat' && !/JSON array of 3/.test(l.request)).pop();
  await shot('22-model-picker');
  check('model-picker', 'Picking a model for a thread changes the model in the real request', tp.model === 'habaneropowder-64k' && lastChat && JSON.parse(lastChat.request).model === 'habaneropowder-64k', `thread.model=${tp.model}; request model=${lastChat && JSON.parse(lastChat.request).model}`, 'ollama-tap.jsonl');

  // 10. OpenCode engine: Studio bot runs on OpenCode; approvals and tool events come from OpenCode
  let ocOk = false, ocThread = null;
  if (ocVersion !== 'not reachable') {
    const r10 = await attempt('OC Builder', ['Create a file named from-opencode.txt containing exactly: written by opencode'], async () => fs.existsSync(W('from-opencode.txt')), { shot: '23-opencode-approval', timeout: 400000 });
    ocThread = r10.thread; ocOk = r10.ok; await shot('24-opencode-engine');
  }
  const octh = ocThread ? await api('/api/threads/' + ocThread) : null;
  const ocTap = tapLines.length; const tapAll = fs.readFileSync(path.join(EV, 'ollama-tap.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l));
  check('opencode-engine', `OpenCode ${ocVersion} runs a Studio bot against habaneropowder-64k: its tool call, its permission prompt (approved in Studio) and its file write`, ocOk && octh && octh.messages.some(m => m.engine === 'opencode') && octh.messages.some(m => m.role === 'tool' && m.tool_name === 'write') && tapAll.some(l => l.url.startsWith('/v1/chat/completions')), `file exists=${fs.existsSync(W('from-opencode.txt'))}; tool messages=${octh ? octh.messages.filter(m => m.role === 'tool').map(m => m.tool_name).join(',') : '-'}; /v1 calls seen by tap=${tapAll.filter(l => l.url.startsWith('/v1/')).length}`, 'threads/' + ocThread + '.json, ollama-tap.jsonl, opencode-version.txt');
  if (fs.existsSync(W('from-opencode.txt'))) hashes.push({ file: 'scratch/from-opencode.txt', sha256: sha(fs.readFileSync(W('from-opencode.txt'))) });

  // 11. themes + settings + sidebar
  await page.click('#activity [data-view=settings]'); await page.waitForSelector('#s-base');
  const baseUrl = await page.inputValue('#s-base'), mdl = await page.inputValue('#s-model'); await shot('10-settings');
  await page.click('#btn-theme'); await sleep(500); const light = await page.evaluate(() => document.documentElement.dataset.theme);
  await page.click('#chips .chip[data-bot="scribe"]'); await sleep(900); await shot('11-light-theme');
  await page.click('#btn-theme'); await sleep(500); const dark = await page.evaluate(() => document.documentElement.dataset.theme); await shot('12-dark-theme');
  check('themes', 'Theme toggle switches light and dark and persists to the settings file', light === 'light' && dark === 'dark' && readJ(path.join(EV, 'settings.json')).theme === 'dark', `light=${light} dark=${dark}; settings page: baseUrl=${baseUrl} model=${mdl}`, 'screenshots/11-light-theme.png, 12-dark-theme.png');
  await page.click('#btn-collapse'); await sleep(300); await shot('13-sidebar-collapsed');
  check('sidebar', 'Sidebar collapses', await page.locator('#side.collapsed').count() === 1, 'class collapsed set', 'screenshots/13-sidebar-collapsed.png');

  await browser.close();
  for (const p of procs) { try { p.kill(); } catch {} }
  try { execFileSync('powershell', ['-NoProfile', '-Command', `Get-NetTCPConnection -LocalPort ${OC} -State Listen -ErrorAction SilentlyContinue | % { Stop-Process -Id $_.OwningProcess -Force }`]); } catch {}

  fs.cpSync(SCR, path.join(EV, 'scratch'), { recursive: true });
  // hashes: data files + the code that produced them (so verify.ps1 can tell if the code changed after the run)
  for (const id of fs.readdirSync(path.join(EV, 'data', 'artifacts'))) for (const f of fs.readdirSync(path.join(EV, 'data', 'artifacts', id)).filter(f => f.startsWith('v'))) hashes.push({ file: `data/artifacts/${id}/${f}`, sha256: sha(fs.readFileSync(path.join(EV, 'data', 'artifacts', id, f))) });
  const code = ['server.js', 'verify.ps1', 'start.ps1', 'Modelfile', 'Modelfile.64k', 'scripts/ollama-tap.js', 'scripts/opencode-serve.ps1', 'scripts/evidence.js', 'tests/denylist.test.js'];
  for (const d of ['engines', 'tools', 'public']) for (const f of fs.readdirSync(path.join(STUDIO, d))) code.push(`${d}/${f}`);
  fs.writeFileSync(path.join(EV, 'code-hashes.json'), JSON.stringify(code.map(f => ({ file: f, sha256: sha(fs.readFileSync(path.join(STUDIO, f))) })), null, 2));
  fs.writeFileSync(path.join(EV, 'hashes.json'), JSON.stringify(hashes, null, 2));
  fs.writeFileSync(path.join(EV, 'checks.json'), JSON.stringify({ ts: TS, workRoot: SCR, note: 'Written by evidence.js (the Playwright run). verify.ps1 does NOT count these rows; it re-derives its own.', opencode: ocVersion, checks }, null, 2));
  console.log(`\n${checks.filter(c => c.pass).length} of ${checks.length} UI-run checks pass -> ${EV}`);
  process.exit(0);
})().catch(e => { console.error('SCRIPT ERROR', e); process.exit(1); });
