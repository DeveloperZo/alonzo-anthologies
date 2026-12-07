// Studio smoke test. Run: node qa/smoke.js   (env STUDIO_URL to override, QA_HEADED=1 to watch)
// Prints one line per check: "PASS|FAIL <name> - <detail>". Exits 1 on any FAIL. Target: under 3 minutes.
// Touches only: a bot "qa-smoke", threads/schedule/artifacts/memory it creates, and one file under <root>/qa-smoke-tmp/. All are removed at the end.
const path = require('path'), fs = require('fs');
process.env.PLAYWRIGHT_BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(__dirname, '..', '.browsers');
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
const BASE = process.env.STUDIO_URL || 'http://127.0.0.1:4321';
const HOST = new URL(BASE).host;
const AUTH = require('./auth').studioAuth(BASE); // per-boot Studio key, read by this test process only (see qa/auth.js)
const results = []; const cleanup = [];
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
async function check(name, fn) {
  const t0 = Date.now();
  try { const d = await fn(); results.push(true); console.log(`PASS ${name}${d ? ' - ' + d : ''} (${Date.now() - t0}ms)`); }
  catch (e) { results.push(false); console.log(`FAIL ${name} - ${String(e.message).split('\n')[0]}`); }
}
const ok = (c, msg) => { if (!c) throw new Error(msg); };
async function api(p, method = 'GET', body, headers = {}, { noKey = false } = {}) {
  const r = await fetch(BASE + p, { method, headers: { ...(noKey ? {} : AUTH.headers()), ...(body ? { 'content-type': 'application/json' } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
  let j; try { j = await r.json(); } catch { j = null; } return { status: r.status, j };
}
// POST a chat and read the SSE stream. onEvent may return a promise. Returns {events, text}.
async function chat(threadId, message, { onEvent, abortAfter, timeoutMs = 120000 } = {}) {
  const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), timeoutMs);
  const r = await fetch(`${BASE}/api/threads/${threadId}/chat`, { method: 'POST', headers: { 'content-type': 'application/json', ...AUTH.headers() }, body: JSON.stringify({ message }), signal: ac.signal });
  ok(r.status === 200, 'chat HTTP ' + r.status);
  const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '', text = ''; const events = [];
  try {
    for (;;) {
      const { value, done } = await rd.read(); if (done) break; buf += dec.decode(value, { stream: true });
      let i; while ((i = buf.indexOf('\n\n')) >= 0) {
        const c = buf.slice(0, i); buf = buf.slice(i + 2);
        const ev = (c.match(/^event: (.*)$/m) || [])[1]; let d = {}; try { d = JSON.parse((c.match(/^data: (.*)$/m) || [, '{}'])[1]); } catch {}
        events.push({ ev, d }); if (ev === 'delta') text += d.text || '';
        if (onEvent) await onEvent(ev, d);
        if (abortAfter && abortAfter(ev, d, events)) { ac.abort(); return { events, text, aborted: true }; }
      }
    }
  } catch (e) { if (e.name !== 'AbortError') throw e; else if (Date.now() && !abortAfter) throw new Error('chat timed out after ' + timeoutMs + 'ms'); }
  finally { clearTimeout(tm); }
  return { events, text };
}
const approveAll = async (ev, d) => { if (ev === 'approval_request') await api('/api/approvals/' + d.id, 'POST', { decision: 'once' }); };

(async () => {
  const t00 = Date.now(); let root = '', thread, memThread;
  const BOT = 'qa-smoke-' + Math.random().toString(36).slice(2, 7); // unique per run: two smoke runs at once must not delete each other's bot
  // ---------- backend ----------
  await check('server up + health ok + model present', async () => {
    const { status, j } = await api('/api/health'); ok(status === 200 && j.ok, 'health not ok: ' + JSON.stringify(j)); ok(j.modelPresent, 'model not present in Ollama: ' + j.model); root = j.root; return j.model;
  });
  await check('models list non-empty', async () => { const { j } = await api('/api/models'); ok(Array.isArray(j) && j.length, 'no models from Ollama'); return j.length + ' models'; });
  await check('tools list has the 6 core tools', async () => {
    const { j } = await api('/api/tools'); const n = j.map(t => t.name); for (const t of ['read_file', 'write_file', 'list_dir', 'run_command', 'remember', 'save_artifact']) ok(n.includes(t), 'missing tool ' + t);
  });
  await check('forged Origin POST refused (403)', async () => {
    const r = await fetch(BASE + '/api/threads', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'http://evil.example' }, body: '{"bot":"x"}' }); ok(r.status === 403, 'got ' + r.status);
  });
  await check('same-Origin POST accepted (not 403)', async () => {
    const r = await fetch(BASE + '/api/search?q=zz', { method: 'POST', headers: { origin: 'http://' + HOST, ...AUTH.headers() } }); ok(r.status !== 403, 'got 403');
  });
  await check('no key: the same write is refused (401), and the page asks for the login link', async () => {
    ok(AUTH.ok, 'no studio-key-<port> in the secrets folder: is Studio running?');
    const a = await api('/api/threads', 'POST', { bot: 'builder' }, {}, { noKey: true }); ok(a.status === 401, 'POST /api/threads without key gave ' + a.status);
    const b = await api('/api/approvals/x', 'POST', { decision: 'once' }, {}, { noKey: true }); ok(b.status === 401, 'POST /api/approvals without key gave ' + b.status);
    const w = await api('/api/approvals/x', 'POST', { decision: 'once' }, { 'x-studio-key': 'deadbeef' }, { noKey: true }); ok(w.status === 401, 'wrong key gave ' + w.status);
    const pg = await fetch(BASE + '/'); ok(pg.status === 401, 'GET / without cookie gave ' + pg.status);
    const rd = await api('/api/approvals', 'GET', null, {}, { noKey: true }); ok(rd.status === 401, 'GET /api/approvals without key gave ' + rd.status);
    const hl = await api('/api/health', 'GET', null, {}, { noKey: true }); ok(hl.status === 200, 'GET /api/health without key gave ' + hl.status + ' (it must stay open)');
    const withKey = await api('/api/approvals/x', 'POST', { decision: 'once' }); ok(withKey.status === 404, 'with key should pass auth (404 no such approval), gave ' + withKey.status);
    return 'no key 401, wrong key 401, page 401; with key 404';
  });
  await check('bad Host header refused (403)', async () => {
    const http = require('http'); const u = new URL(BASE);
    const st = await new Promise((res, rej) => { const q = http.request({ host: u.hostname, port: u.port, path: '/api/health', headers: { host: 'evil.example' } }, r => { r.resume(); res(r.statusCode); }); q.on('error', rej); q.end(); });
    ok(st === 403, 'got ' + st);
  });
  await check('path traversal in /api/file refused', async () => {
    const { status } = await api('/api/file?bot=builder&path=' + encodeURIComponent('..\\..\\settings.json')); ok(status === 403, 'got ' + status);
  });
  await check('bot create / edit / delete', async () => {
    await api('/api/bots/' + BOT, 'DELETE');
    let r = await api('/api/bots', 'POST', { name: BOT, tools: ['write_file', 'read_file', 'list_dir', 'run_command', 'remember', 'save_artifact'], instructions: 'You are a QA test bot. Use tools when asked. Keep replies to one short sentence.' });
    ok(r.status === 201, 'create ' + r.status + ' ' + JSON.stringify(r.j)); cleanup.push(() => api('/api/bots/' + BOT, 'DELETE'));
    r = await api('/api/bots/' + BOT, 'PUT', { name: BOT, emoji: 'Q', model: r.j.model, tools: r.j.tools, instructions: 'edited' });
    ok(r.status === 200 && r.j.instructions === 'edited', 'edit did not persist');
    r = await api('/api/bots/' + BOT); ok(r.j.instructions === 'edited', 'edit not readable back');
    r = await api('/api/bots', 'POST', { name: BOT }); ok(r.status === 409, 'duplicate create gave ' + r.status);
    await api('/api/bots/' + BOT, 'PUT', { name: BOT, emoji: 'Q', model: 'habaneropowder', tools: ['write_file', 'read_file', 'list_dir', 'run_command', 'remember', 'save_artifact'], instructions: 'You are a QA test bot. Use tools when asked. Keep replies to one short sentence.' });
  });
  await check('thread create', async () => { const r = await api('/api/threads', 'POST', { bot: BOT }); ok(r.status === 201, 'status ' + r.status); thread = r.j.id; cleanup.push(() => api('/api/threads/' + thread, 'DELETE')); });
  await check('chat streams deltas + usage, thread saved', async () => {
    const { events, text } = await chat(thread, 'Reply with exactly one word: pong');
    ok(events.filter(e => e.ev === 'delta').length > 0, 'no delta events; got ' + events.map(e => e.ev).join(','));
    ok(events.some(e => e.ev === 'usage'), 'no usage event'); ok(text.trim().length > 0, 'empty reply');
    const t = (await api('/api/threads/' + thread)).j; ok(t.messages.some(m => m.role === 'assistant' && m.content), 'assistant reply not saved'); ok(t.title !== 'New thread', 'title never set');
    return JSON.stringify(text.trim().slice(0, 30));
  });
  await check('thread model switch persists', async () => {
    const r = await api('/api/threads/' + thread, 'PUT', { model: 'habaneropowder' }); ok(r.status === 200 && r.j.model === 'habaneropowder', 'not saved'); await api('/api/threads/' + thread, 'PUT', { model: '' });
  });
  await check('search finds the thread', async () => { const { j } = await api('/api/search?q=pong'); ok(j.some(h => h.thread === thread), 'thread not in ' + j.length + ' hits'); });
  const tmpRel = 'qa-smoke-tmp/qa-' + Date.now() + '.txt'; const tmpAbs = () => path.join(root, tmpRel);
  cleanup.push(() => { try { fs.rmSync(path.join(root, 'qa-smoke-tmp'), { recursive: true }); } catch {} });
  await check('bot writes a file via write_file (approval flow) -> on disk', async () => {
    const token = 'QA' + Math.random().toString(36).slice(2, 8); let sawApproval = false;
    for (let attempt = 0; attempt < 2 && !fs.existsSync(tmpAbs()); attempt++) {
      await chat(thread, `Use the write_file tool now. path: ${tmpRel}  content: ${token}`, { onEvent: async (ev, d) => { if (ev === 'approval_request') sawApproval = true; await approveAll(ev, d); } });
    }
    ok(sawApproval, 'write_file never asked for approval'); ok(fs.existsSync(tmpAbs()), 'file not on disk: ' + tmpAbs());
    ok(fs.readFileSync(tmpAbs(), 'utf8').includes(token), 'file content wrong'); return tmpRel;
  });
  await check('write_file approval REJECT leaves no file', async () => {
    const rel2 = 'qa-smoke-tmp/rejected-' + Date.now() + '.txt'; let asked = false;
    await chat(thread, `Use the write_file tool now. path: ${rel2}  content: nope`, { onEvent: async (ev, d) => { if (ev === 'approval_request') { asked = true; await api('/api/approvals/' + d.id, 'POST', { decision: 'reject' }); } } });
    ok(asked, 'no approval was requested (model may not have called the tool)'); ok(!fs.existsSync(path.join(root, rel2)), 'file written despite reject');
  });
  for (const [label, cmd] of [['git push', 'git push'], ['bypass git -C . push', 'git -C . push origin main'], ['rm -rf', 'rm -rf qa-smoke-tmp']]) {
    await check('denied command: ' + label, async () => {
      const { j } = await api('/api/tools/run_command/run', 'POST', { bot: BOT, arguments: { command: cmd } }); ok(j.denied === true && j.ok === false, 'not denied: ' + JSON.stringify(j).slice(0, 160));
    });
  }
  await check('harmless command is NOT denied by deny list', async () => {
    const { j } = await api('/api/tools/run_command/run', 'POST', { bot: BOT, arguments: { command: 'echo hi' } }); ok(!j.denied, 'wrongly denied: ' + j.error);
  });
  await check('stop mid-run: aborting the stream leaves server healthy + thread saved', async () => {
    const t = (await api('/api/threads', 'POST', { bot: BOT })).j; cleanup.push(() => api('/api/threads/' + t.id, 'DELETE'));
    const r = await chat(t.id, 'Write a 400-word story about a lighthouse.', { abortAfter: (ev) => ev === 'delta' }); ok(r.aborted, 'stream ended before first delta');
    await sleep(500); const h = await api('/api/health'); ok(h.j.ok, 'health after abort'); ok((await api('/api/threads/' + t.id)).status === 200, 'thread unreadable');
  });
  let artId;
  await check('artifact save / update / revert / delete', async () => {
    let r = await api('/api/tools/save_artifact/run', 'POST', { bot: BOT, arguments: { title: 'QA smoke artifact', type: 'markdown', content: '# v1' } }); ok(r.j.ok, 'save: ' + JSON.stringify(r.j)); artId = r.j.id; cleanup.push(() => api('/api/artifacts/' + artId, 'DELETE'));
    r = await api('/api/tools/save_artifact/run', 'POST', { bot: BOT, arguments: { id: artId, title: 'QA smoke artifact', type: 'markdown', content: '# v2' } }); ok(r.j.version === 2, 'update gave version ' + r.j.version);
    r = await api('/api/artifacts/' + artId + '/revert', 'POST', { version: 1 }); ok(r.status === 200 && r.j.version === 3, 'revert -> ' + JSON.stringify(r.j));
    const raw = await (await fetch(`${BASE}/api/artifacts/${artId}/v/3/raw`, { headers: AUTH.headers() })).text(); ok(raw.includes('v1'), 'reverted content wrong: ' + raw);
    const rend = await fetch(`${BASE}/api/artifacts/${artId}/v/3/render`, { headers: AUTH.headers() }); ok(/sandbox/.test(rend.headers.get('content-security-policy') || ''), 'render page missing CSP sandbox');
    r = await api('/api/artifacts/' + artId, 'DELETE'); ok(r.status === 200, 'delete ' + r.status); ok((await api('/api/artifacts/' + artId)).status === 404, 'still exists after delete');
  });
  await check('memory: remember tool saves, survives into a NEW thread, forget works', async () => {
    const fact = 'qa-fact-' + Date.now(); let r = await api('/api/tools/remember/run', 'POST', { bot: BOT, arguments: { fact } }); ok(r.j.ok, 'remember failed');
    memThread = (await api('/api/threads', 'POST', { bot: BOT })).j.id; cleanup.push(() => api('/api/threads/' + memThread, 'DELETE'));
    const mem = (await api('/api/memory/' + BOT)).j; const e = mem.find(x => x.fact === fact); ok(e, 'fact not in /api/memory');
    const { events } = await chat(memThread, 'Say hi in one word.'); ok(events.some(x => x.ev === 'delta'), 'no reply in new thread');
    r = await api(`/api/memory/${BOT}?id=${e.id}`, 'DELETE'); ok(!r.j.some(x => x.fact === fact), 'forget did not remove');
  });
  await check('schedule: create, run now creates a thread, pause, delete', async () => {
    let r = await api('/api/schedule', 'POST', { bot: BOT, prompt: 'Reply with the word ok', everyMinutes: 600, once: true }); ok(r.status === 200, 'create ' + r.status);
    const it = r.j.find(x => x.bot === BOT && x.prompt === 'Reply with the word ok'); ok(it, 'not listed'); cleanup.push(() => api('/api/schedule/' + it.id, 'DELETE'));
    r = await api(`/api/schedule/${it.id}/run`, 'POST'); const run = r.j; ok(run && run.lastRun && run.lastThread, 'run now set no lastRun/lastThread: ' + JSON.stringify(run));
    cleanup.push(() => api('/api/threads/' + run.lastThread, 'DELETE'));
    const th = (await api('/api/threads/' + run.lastThread)).j; ok(th.messages.some(m => m.role === 'assistant'), 'scheduled thread has no assistant reply; roles=' + th.messages.map(m => m.role + (m.content ? '' : '(empty)')).join(',') + ' item=' + JSON.stringify(run));
    r = await api('/api/schedule/' + it.id, 'PUT', { enabled: false }); ok(r.j.find(x => x.id === it.id).enabled === false, 'pause failed');
    r = await api('/api/schedule/' + it.id, 'DELETE'); ok(!r.j.some(x => x.id === it.id), 'delete failed');
  });
  await check('notifications readable + mark-read', async () => {
    let r = await api('/api/notifications'); ok(Array.isArray(r.j), 'not an array'); r = await api('/api/notifications', 'POST'); ok(r.j.every(n => n.read), 'unread remain after mark-read');
  });
  await check('settings GET/PUT round-trip (no-op write)', async () => {
    const s = (await api('/api/settings')).j; const r = await api('/api/settings', 'PUT', { theme: s.theme }); ok(r.status === 200 && r.j.theme === s.theme, 'round-trip failed');
  });
  await check('IDE link: /api/file serves a repo file', async () => {
    const r = await api('/api/file?bot=' + BOT + '&path=' + encodeURIComponent('qa-smoke-tmp/' + path.basename(tmpRel))); ok(r.status === 200 && r.j.content, 'status ' + r.status);
  });

  // ---------- UI ----------
  let browser;
  try {
    browser = await chromium.launch({ headless: !process.env.QA_HEADED });
    for (const [w, h, vp] of [[1440, 900, 'desktop'], [390, 844, 'mobile']]) {
      for (const scheme of ['dark', 'light']) {
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme }); await ctx.route('**/livereload.js', r => r.abort()); // authors touch public/ while QA runs; a reload would flake the test
        const pg = await ctx.newPage();
        await AUTH.login(pg); // open the login link like the user does: sets the HttpOnly studio_k cookie for this browser
        const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => m.type() === 'error' && !/ERR_FAILED/.test(m.text()) && errs.push(m.text()));
        const tag = `UI ${vp}/${scheme}`;
        await check(`${tag}: loads with no JS errors and renders content`, async () => {
          await pg.goto(BASE + '/#runs'); await pg.waitForLoadState('networkidle');
          ok(!errs.length, 'console/page errors: ' + errs.slice(0, 2).join(' | '));
          const bot = await pg.locator('#runhead').innerText(); ok(bot.trim().length > 0, '#runhead is empty (nothing rendered)');
        });
        if (vp === 'desktop' && scheme === 'dark') {
          await check(`${tag}: Stop button hidden while idle`, async () => { ok(!(await pg.locator('#stop').isVisible()), 'Stop is visible when nothing is running'); });
          await check(`${tag}: model picker lists models`, async () => { ok(await pg.locator('#model-pick option').count() > 0, 'model picker empty'); });
          await check(`${tag}: rail views switch (Bots, Schedule, Artifacts, Repos, Settings, Runs)`, async () => {
            for (const v of ['bots', 'schedule', 'artifacts', 'repos', 'settings', 'runs']) {
              await pg.locator(`#rail [data-view=${v}]`).click(); await pg.waitForFunction((x) => document.querySelector('#app').dataset.view === x, v, { timeout: 5000 }).catch(() => { throw new Error('clicking ' + v + ' did not set data-view=' + v); });
              ok(!errs.length, 'JS error after opening ' + v + ': ' + errs[0]);
            }
          });
          await check(`${tag}: Inbox opens and closes with Escape`, async () => { await pg.locator('#btn-inbox').click(); await pg.waitForSelector('#inbox:not([hidden])', { timeout: 3000 }); await pg.keyboard.press('Escape'); await pg.waitForSelector('#inbox[hidden]', { state: 'attached', timeout: 3000 }); });
          await check(`${tag}: keyboard only: Tab reaches the composer and Enter sends`, async () => {
            await pg.goto(BASE + '/#runs'); await pg.waitForLoadState('networkidle'); let got = false;
            // every run in the list is one Tab stop before the composer, so the budget grows with the list (it was a fixed 40)
            const budget = 40 + ((await api('/api/threads')).j || []).length;
            for (let i = 0; i < budget && !got; i++) { await pg.keyboard.press('Tab'); got = await pg.evaluate(() => document.activeElement && document.activeElement.id === 'input'); }
            ok(got, `composer not reachable by Tab in ${budget} presses`); await pg.keyboard.type('Reply with exactly one word: pong'); await pg.keyboard.press('Enter');
            await pg.waitForFunction(() => /pong/i.test(document.querySelector('#stream').innerText.replace(/Reply with exactly one word: pong/i, '')), null, { timeout: 90000 }).catch(() => { throw new Error('no assistant reply appeared in #stream within 90s'); });
            await pg.waitForFunction(() => !document.querySelector('#stop') || document.querySelector('#stop').hidden || !document.querySelector('#stop').offsetParent, null, { timeout: 30000 }).catch(() => { throw new Error('Stop never hid after reply finished'); });
          });
        }
        await ctx.close();
      }
    }
  } catch (e) { results.push(false); console.log('FAIL UI harness - ' + e.message.split('\n')[0]); }
  finally { if (browser) await browser.close(); }

  // ---------- cleanup (only things this script created) ----------
  for (const c of cleanup.reverse()) { try { await c(); } catch {} }
  await sleep(1500); // aborted/finished runs may re-save their thread after delete: sweep every thread of the test bot
  try { for (const t of (await api('/api/threads')).j || []) if (t.bot === BOT) await api('/api/threads/' + t.id, 'DELETE'); } catch {}
  const fails = results.filter(x => !x).length;
  console.log(`\n${results.length - fails}/${results.length} passed, ${fails} failed in ${((Date.now() - t00) / 1000).toFixed(0)}s`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL smoke crashed - ' + e.stack); process.exit(1); });






