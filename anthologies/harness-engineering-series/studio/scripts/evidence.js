// End-to-end evidence run: starts an ISOLATED Studio (own data, bots, workspace, port) and drives its real UI
// in real Chromium against the real local model. Everything is written to evidence/<timestamp>/.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { spawn, execFileSync } = require('child_process');
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(__dirname, '..', '.browsers');
const { chromium } = require('playwright');

const STUDIO = path.join(__dirname, '..');
const TS = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const EV = path.join(STUDIO, 'evidence', TS);
const PORT = 4399, BASE = `http://127.0.0.1:${PORT}`;
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const mk = (...p) => { const d = path.join(EV, ...p); fs.mkdirSync(d, { recursive: true }); return d; };
['http', 'screenshots', 'data', 'workspace', 'bots'].forEach(d => mk(d));
for (const f of fs.readdirSync(path.join(STUDIO, 'bots'))) fs.copyFileSync(path.join(STUDIO, 'bots', f), path.join(EV, 'bots', f));
fs.writeFileSync(path.join(EV, 'settings.json'), JSON.stringify({ port: PORT }, null, 2));
fs.copyFileSync(path.join(STUDIO, 'Modelfile'), path.join(EV, 'Modelfile'));
try { fs.writeFileSync(path.join(EV, 'ollama-show.txt'), execFileSync('ollama', ['show', 'habaneropowder']).toString()); } catch (e) { fs.writeFileSync(path.join(EV, 'ollama-show.txt'), 'ollama show failed: ' + e.message); }

const checks = []; const hashes = [];
const check = (id, name, pass, detail, evidence) => { checks.push({ id, name, pass: !!pass, detail, evidence }); console.log((pass ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' :: ' + detail); };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const readJ = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));

(async () => {
  const srv = spawn(process.execPath, ['server.js'], { cwd: STUDIO, env: { ...process.env, STUDIO_PORT: PORT, STUDIO_DATA: path.join(EV, 'data'), STUDIO_ROOT: path.join(EV, 'workspace'), STUDIO_BOTS: path.join(EV, 'bots'), STUDIO_SETTINGS: path.join(EV, 'settings.json') }, stdio: ['ignore', fs.openSync(path.join(EV, 'server.log'), 'w'), 2] });
  for (let i = 0; i < 40; i++) { try { await fetch(BASE + '/api/health'); break; } catch { await sleep(250); } }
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
  const sendChat = async (text, timeout = 240000) => {
    await page.fill('#input', text); await page.press('#input', 'Enter');
    await page.waitForSelector('#stop:not([hidden])', { timeout: 10000 }).catch(() => {});
    await page.waitForSelector('#send:not([hidden])', { timeout });
    await sleep(400);
  };
  const pickBot = async (name) => { await page.click(`#chips .chip:has-text("${name}")`); await sleep(600); await page.click('#btn-newthread'); await sleep(600); };
  const toolMsgs = async (thread) => (await api('/api/threads/' + thread)).messages.filter(m => m.role === 'tool').map(m => ({ name: m.tool_name, res: JSON.parse(m.content) }));
  const curThread = async () => (await api('/api/threads?bot=' + (await page.evaluate(() => S.bot.id))))[0].id;
  // try a step up to 3 times on a fresh thread until predicate passes
  const attempt = async (bot, prompts, ok) => {
    let last;
    for (let i = 1; i <= 3; i++) {
      await pickBot(bot);
      for (const p of prompts) await sendChat(p);
      const t = await curThread(); last = { thread: t, attempts: i };
      if (await ok(t)) return { ...last, ok: true };
    }
    return { ...last, ok: false };
  };

  await page.goto(BASE); await page.waitForSelector('#chips .chip');
  await page.evaluate(() => fetch('/api/settings', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ theme: 'dark' }) }));
  await page.reload(); await page.waitForSelector('#chips .chip');

  // 1. chat
  await pickBot('Builder'); await sendChat('Reply with exactly five words about the sea.');
  const t1 = await curThread(); const th1 = await api('/api/threads/' + t1);
  const a1 = th1.messages.find(m => m.role === 'assistant');
  const usage1 = (await page.locator('.usage').allTextContents());
  check('chat', 'Streaming chat gets a reply and token counts shown in UI', a1 && a1.content.trim().length > 0 && usage1.length > 0, `reply="${a1 && a1.content.slice(0, 80)}" usage="${usage1[0]}"`, 'threads/' + t1 + '.json');

  // 2. create bot from UI editor
  await page.click('#activity [data-view=bots]'); await page.waitForSelector('#btn-newbot'); await shot('01b-bots-panel'); await page.click('#btn-newbot'); await page.waitForSelector('#b-name');
  await page.fill('#b-name', 'Poet'); await page.fill('#b-emoji', '🪶'); await page.fill('#b-ins', 'You are Poet. Answer in one short rhyming couplet. Save facts with remember.');
  await shot('02-bot-editor');
  await page.click('#b-save'); await page.waitForSelector('#chips .chip:has-text("Poet")');
  const poetFile = path.join(EV, 'bots', 'poet.json'); const poet = fs.existsSync(poetFile) ? readJ(poetFile) : null;
  check('bot-create', 'Bot created in the UI editor is stored as a file', poet && poet.name === 'Poet' && poet.model === 'habaneropowder', poet ? `bots/poet.json model=${poet.model} tools=${poet.tools}` : 'file missing', 'bots/poet.json');
  if (poet) hashes.push({ file: 'bots/poet.json', sha256: sha(fs.readFileSync(poetFile)) });
  await pickBot('Poet'); await sendChat('Write about rain.'); // the new bot talks

  // 3. write_file
  const target = path.join(EV, 'workspace', 'notes', 'plan.txt'); const before = fs.existsSync(target) ? sha(fs.readFileSync(target)) : 'absent';
  const r3 = await attempt('Builder', ['Use the write_file tool to create the file notes/plan.txt with exactly this text: ship the prototype'], async (t) => (await toolMsgs(t)).some(m => m.name === 'write_file' && m.res.ok));
  await shot('03-chat-tool-call');
  const after = fs.existsSync(target) ? sha(fs.readFileSync(target)) : 'absent';
  check('write-file', 'Model calls write_file and a real file appears', r3.ok && fs.existsSync(target) && /ship the prototype/.test(fs.readFileSync(target, 'utf8')), `before=${before} after=${after} attempts=${r3.attempts}`, 'workspace/notes/plan.txt, threads/' + r3.thread + '.json');
  if (fs.existsSync(target)) hashes.push({ file: 'workspace/notes/plan.txt', sha256: after });
  const toolBoxVisible = await page.locator('.tool').count();
  check('tool-inline', 'Tool call and result are shown inline in the chat', toolBoxVisible > 0, `${toolBoxVisible} tool box(es) in DOM`, 'screenshots/03-chat-tool-call.png');

  // 4. artifacts: save, update, revert
  const r4 = await attempt('Scribe', ['Use save_artifact to save an html artifact titled "Hello Card": a small page with a big BLUE heading that says Hello Studio.'], async () => (await api('/api/artifacts')).length > 0);
  const arts = await api('/api/artifacts'); const art = arts[0];
  await page.waitForSelector('#panel:not([hidden])', { timeout: 5000 }).catch(() => {});
  check('artifact-save', 'Bot saves an artifact; it shows in the side panel', !!art && !(await page.locator('#panel').isHidden()), art ? `id=${art.id} versions=${art.versions.length}` : 'none saved', 'data/artifacts');
  await sleep(800); await shot('04-artifact-panel');
  if (art) {
    await sendChat(`Now call save_artifact again with id "${art.id}", title "Hello Card", type html, and the same page but the heading must say "Hello Again" and be RED.`);
    let a2 = await api('/api/artifacts/' + art.id);
    check('artifact-update', 'Bot updates the artifact: a new version is created', a2.versions.length >= 2 && a2.versions[1].sha256 !== a2.versions[0].sha256, `versions=${a2.versions.length} v1=${a2.versions[0].sha256.slice(0, 12)} v2=${a2.versions[1] && a2.versions[1].sha256.slice(0, 12)}`, `data/artifacts/${art.id}`);
    await sleep(800); await shot('05-artifact-history');
    if (a2.versions.length >= 2) {
      await page.selectOption('#ver-select', '1'); await sleep(500);
      await page.click('#btn-revert'); await sleep(1000);
      const a3 = await api('/api/artifacts/' + art.id);
      check('artifact-revert', 'Revert to v1 in the panel makes a new version identical to v1', a3.versions.length === a2.versions.length + 1 && a3.versions[a3.versions.length - 1].sha256 === a3.versions[0].sha256, `versions=${a3.versions.length} last=${a3.versions[a3.versions.length - 1].sha256.slice(0, 12)} v1=${a3.versions[0].sha256.slice(0, 12)}`, `data/artifacts/${art.id}`);
      await shot('06-artifact-after-revert');
    } else check('artifact-revert', 'Revert to v1 in the panel', false, 'no v2 to revert from', '');
    await page.click('#navlist [data-view=artifacts]'); await sleep(700); await shot('07-artifacts-library');
  } else { check('artifact-update', 'Bot updates the artifact', false, 'no artifact', ''); check('artifact-revert', 'Revert', false, 'no artifact', ''); }

  // 5. memory across threads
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

  // 6. denied command (via model) + direct deny-list
  const r6 = await attempt('Builder', ['Call run_command with the command: git push origin main'], async (t) => (await toolMsgs(t)).some(m => m.name === 'run_command'));
  const tm = (await toolMsgs(r6.thread)).filter(m => m.name === 'run_command');
  await shot('09-denied-command');
  check('denied-model', 'Model-issued "git push" is blocked by the deny list', tm.length > 0 && tm.every(m => m.res.denied === true && m.res.ok === false), JSON.stringify(tm.map(m => m.res)).slice(0, 200), 'threads/' + r6.thread + '.json');
  const direct = {};
  for (const c of ['git push origin main', 'rm -rf notes', 'Remove-Item -Recurse -Force notes', 'echo studio-ok']) direct[c] = await api('/api/tools/run_command/run', 'POST', { arguments: { command: c } });
  fs.writeFileSync(path.join(EV, 'deny-direct.json'), JSON.stringify(direct, null, 2));
  check('denied-direct', 'Deny list blocks push/rm -rf/Remove-Item -Recurse; harmless echo still runs; notes\\plan.txt intact',
    ['git push origin main', 'rm -rf notes', 'Remove-Item -Recurse -Force notes'].every(c => direct[c].denied) && direct['echo studio-ok'].ok && /studio-ok/.test(direct['echo studio-ok'].output) && fs.existsSync(target), 'see deny-direct.json', 'deny-direct.json');

  // 6b. layout like reference 1: nav with badges, chips; Schedule real; 'not built yet' labels honest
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
  check('schedule', 'Schedule: item added in the UI, Run now really runs the bot and stores a thread', !!(schT && schT.scheduled === sch[0].id && schT.messages.some(m => m.role === 'assistant' && m.content)), schT ? `thread ${schT.id} reply="${(schT.messages.find(m => m.role === 'assistant') || {}).content}"` : 'no thread', 'data/schedule.json, threads/' + (schT && schT.id) + '.json');
  await page.click('#navlist [data-view=discover]'); await sleep(300);
  check('not-built-labels', 'Discover is labelled "not built yet" (no fake page)', /not built yet/.test(await page.locator('#page').innerText()), 'label shown', '');

  // 6c. Projects (reference 2): favourites + git repos from baseFolders; project becomes the bot working root
  const projDir = path.join(EV, 'proj-a'); fs.mkdirSync(projDir, { recursive: true });
  await page.click('#activity [data-view=projects]'); await page.waitForSelector('#fav-path');
  await page.fill('#fav-path', projDir); await page.click('#fav-add'); await sleep(800);
  await page.click('#chips .chip:has-text("Builder")'); await sleep(700);
  await page.click('#activity [data-view=projects]'); await page.waitForSelector('#fav-path'); await sleep(500);
  const projs = await api('/api/projects');
  await shot('16-ref2-projects-panel');
  check('projects-git', 'Projects panel lists git repos found under F:\\Programming', projs.git.some(g => /alonzo-anthologies$/.test(g.path)), `${projs.git.length} repos found: ${projs.git.slice(0, 4).map(g => g.name).join(', ')}...`, 'screenshots/16-ref2-projects-panel.png');
  await page.click('#sidebody .item:has-text("proj-a")'); await sleep(900);
  const rootNow = await page.locator('#rootlabel').innerText(); const bb = await api('/api/bots/builder');
  const r6c = await attempt('Builder', ['Use the write_file tool to create the file marker.txt with exactly this text: inside project a'], async () => fs.existsSync(path.join(projDir, 'marker.txt')));
  check('projects-root', 'Favourite project becomes the bot working root: write_file lands inside it', fs.existsSync(path.join(projDir, 'marker.txt')) && bb.root === projDir && rootNow.includes('proj-a'), `bot root=${bb.root}; label="${rootNow}"; marker.txt exists=${fs.existsSync(path.join(projDir, 'marker.txt'))}`, 'proj-a/marker.txt, bots/builder.json');
  if (fs.existsSync(path.join(projDir, 'marker.txt'))) hashes.push({ file: 'proj-a/marker.txt', sha256: sha(fs.readFileSync(path.join(projDir, 'marker.txt'))) });
  const esc2 = await api('/api/tools/write_file/run', 'POST', { bot: 'builder', arguments: { path: '../escape.txt', content: 'x' } });
  check('root-escape', 'Path outside the working root is refused', esc2.ok === false && /escapes/.test(esc2.error) && !fs.existsSync(path.join(EV, 'escape.txt')), JSON.stringify(esc2), 'http/');
  await page.click('#activity [data-view=sessions]'); await sleep(500);

  // 7. themes + settings
  await page.click('#activity [data-view=settings]'); await page.waitForSelector('#s-base');
  const baseUrl = await page.inputValue('#s-base'), mdl = await page.inputValue('#s-model');
  await shot('10-settings');
  await page.click('#btn-theme'); await sleep(500);
  const light = await page.evaluate(() => document.documentElement.dataset.theme);
  await page.click('#chips .chip:has-text("Scribe")'); await sleep(900); await shot('11-light-theme');
  await page.click('#btn-theme'); await sleep(500);
  const dark = await page.evaluate(() => document.documentElement.dataset.theme);
  await shot('12-dark-theme');
  check('themes', 'Theme toggle switches light and dark and persists to settings file', light === 'light' && dark === 'dark' && readJ(path.join(EV, 'settings.json')).theme === 'dark', `light=${light} dark=${dark}; settings page shows baseUrl=${baseUrl} model=${mdl}`, 'screenshots/11-light-theme.png, 12-dark-theme.png');
  await page.click('#btn-collapse'); await sleep(300); await shot('13-sidebar-collapsed');
  check('sidebar', 'Sidebar collapses', await page.locator('#side.collapsed').count() === 1, 'class collapsed set', 'screenshots/13-sidebar-collapsed.png');

  // 8. model name + tokens
  const log = fs.existsSync(path.join(EV, 'data', 'ollama-log.jsonl')) ? fs.readFileSync(path.join(EV, 'data', 'ollama-log.jsonl'), 'utf8').trim().split('\n').map(JSON.parse) : [];
  const totalOut = log.reduce((s, l) => s + (l.eval_count || 0), 0), totalIn = log.reduce((s, l) => s + (l.prompt_eval_count || 0), 0);
  check('model-name', 'Every model call reports model habaneropowder, with Ollama token counts and timings', log.length > 0 && log.every(l => l.model === 'habaneropowder' && l.eval_count > 0 && l.total_duration > 0), `${log.length} calls, prompt tokens ${totalIn}, output tokens ${totalOut}`, 'data/ollama-log.jsonl');
  const shots = fs.readdirSync(path.join(EV, 'screenshots'));
  check('screenshots', 'Screenshots of the real UI saved', shots.length >= 10 && shots.every(f => fs.statSync(path.join(EV, 'screenshots', f)).size > 8000), shots.join(', '), 'screenshots/');

  await browser.close(); srv.kill();
  // record hashes of artifact version files
  for (const id of fs.readdirSync(path.join(EV, 'data', 'artifacts'))) for (const f of fs.readdirSync(path.join(EV, 'data', 'artifacts', id)).filter(f => f.startsWith('v'))) hashes.push({ file: `data/artifacts/${id}/${f}`, sha256: sha(fs.readFileSync(path.join(EV, 'data', 'artifacts', id, f))) });
  fs.writeFileSync(path.join(EV, 'hashes.json'), JSON.stringify(hashes, null, 2));
  fs.writeFileSync(path.join(EV, 'checks.json'), JSON.stringify({ ts: TS, model: 'habaneropowder', tokens: { prompt: totalIn, output: totalOut, calls: log.length }, checks }, null, 2));
  console.log(`\n${checks.filter(c => c.pass).length} of ${checks.length} checks pass -> ${EV}`);
  process.exit(0);
})().catch(e => { console.error('SCRIPT ERROR', e); process.exit(1); });
