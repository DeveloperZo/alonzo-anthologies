// Phase 3 patch, step B: Main conversation (router + routes), startRun, resume after restart. Exact-text edits; each anchor must match once.
const fs = require('fs');
const rd = (f) => { let t = fs.readFileSync(f, 'utf8'); const crlf = t.includes('\r\n'); return { t: crlf ? t.replace(/\r\n/g, '\n') : t, crlf }; };
const wr = (f, o) => fs.writeFileSync(f, o.crlf ? o.t.replace(/\n/g, '\r\n') : o.t);
const once = (o, a, b) => { const n = o.t.split(a).length - 1; if (n !== 1) { console.error('NOT UNIQUE (' + n + '): ' + a.slice(0, 100)); process.exit(1); } o.t = o.t.replace(a, () => b); };

// ---------------- server.js ----------------
const S = rd('server.js');
if (S.t.includes('function startRun(')) { console.log('server.js already patched'); } else {
  // 1. /chat route uses startRun
  const r0 = S.t.indexOf("      const L = { ac: new AbortController(), buf: [], subs: new Set() }; LIVE.set(t.id, L);");
  const endMark = "      return;\n    }\n    if ((m = p.match(/^\\/api\\/threads\\/([^/]+)\\/attach$/)) && req.method === 'GET') {";
  const r1 = S.t.indexOf(endMark);
  if (r0 < 0 || r1 < 0) { console.error('chat route markers missing'); process.exit(1); }
  S.t = S.t.slice(0, r0) + "      const L = startRun(t, bot, b.message, res); await L.done;\n" + S.t.slice(r1);

  // 2. startRun + Main store + router + resume, placed before the projects section
  const BLOCK = fs.readFileSync('qa/core-chat-p3-server-block.js', 'utf8');
  once(S, '// ---------- projects (favourites + git repos found under baseFolders) ----------', BLOCK + '\n// ---------- projects (favourites + git repos found under baseFolders) ----------');

  // 3. Main routes, before the attach route
  const ROUTES = fs.readFileSync('qa/core-chat-p3-routes-block.js', 'utf8');
  once(S, "    if ((m = p.match(/^\\/api\\/threads\\/([^/]+)\\/attach$/)) && req.method === 'GET') {", ROUTES + "    if ((m = p.match(/^\\/api\\/threads\\/([^/]+)\\/attach$/)) && req.method === 'GET') {");

  // 4. chat(): resume mode and the live marker
  once(S, 'async function chat(thread, bot, userText, send, signal, interactive = true) {', 'async function chat(thread, bot, userText, send, signal, interactive = true, resume = false) {');
  once(S, 'thread.runs = (thread.runs || 0) + 1; const run = thread.runs;', 'if (!resume) thread.runs = (thread.runs || 0) + 1; const run = resume ? (thread.live && thread.live.run) || thread.runs : thread.runs; // resume: the run a restart cut off');
  once(S, "thread.messages.push({ role: 'user', content: userText, ts: now(), run });", "if (!resume) thread.messages.push({ role: 'user', content: userText, ts: now(), run });");
  once(S, "if (thread.title === 'New thread') thread.title = userText.slice(0, 48);", "if (!resume && thread.title === 'New thread') thread.title = userText.slice(0, 48);");
  once(S, "re.state('running');", "re.state('running'); thread.live = { run, started: now() }; // cleared when the run ends; a restart that finds it re-attaches to the OpenCode session");
  once(S, "  if (mh.ok) {\n    runBot._memStore = 'cognee';", "  if (mh.ok && !resume) {\n    runBot._memStore = 'cognee';");
  once(S, "  } else {\n    runBot._memStore = 'flat';", "  } else if (!resume) {\n    runBot._memStore = 'flat';");
  once(S, "if (mh.ok && !(thread.recalled && thread.recalled.error)) re.send('memory'", "if (mh.ok && !resume && !(thread.recalled && thread.recalled.error)) re.send('memory'");
  once(S, 'await engine.turn({ thread, bot: runBot, send: re.send, signal, interactive })', 'await engine.turn({ thread, bot: runBot, send: re.send, signal, interactive, resume })');
  once(S, 'const final = signal.aborted', 'delete thread.live; const final = signal.aborted');
  // 5. boot: resume runs a restart cut off
  once(S, 'http.createServer(handler).listen(port, host, () => {', 'http.createServer(handler).listen(port, host, () => {\n  setTimeout(() => { try { resumeLive(); } catch (e) { console.error(\'resume failed\', e.message); } }, 2500);');
  wr('server.js', S); console.log('patched server.js');
}

// ---------------- engines/opencode.js ----------------
const O = rd('engines/opencode.js');
if (O.t.includes('const reconcile')) { console.log('opencode.js already patched'); } else {
  once(O, 'async turn({ thread, bot, send, signal, interactive }) {', 'async turn({ thread, bot, send, signal, interactive, resume }) {');
  once(O, "      if (!thread.ocSession || thread.ocDir !== dir) {", "      if (resume && (!thread.ocSession || thread.ocDir !== dir)) { send('error', { message: 'Cannot re-attach after the restart: the OpenCode session is gone.' }); return; }\n      if (!thread.ocSession || thread.ocDir !== dir) {");
  once(O, "      await jf(`/session/${sid}/prompt_async`, 'POST', {", "      if (!resume) await jf(`/session/${sid}/prompt_async`, 'POST', {");
  once(O, "let buf = '', idle = false, round = 0, lastText = '';", `let buf = '', idle = false, round = 0, lastText = '', primed = false;
      const toolRes = (st) => { const md = st.metadata || {}; return st.status === 'completed' ? { ok: true, output: String(st.output || '').slice(0, 4000), ...(md.diff ? { diff: md.diff } : {}), ...(md.filepath ? { path: md.filepath } : {}), ...(st.input && typeof st.input.content === 'string' ? { bytes: Buffer.byteLength(st.input.content) } : {}), ...(md.exists === false ? { created: true } : {}) } : { ok: false, error: String(st.error || 'tool failed') }; };
      // after a Studio restart the thread file only has what was recorded before it; OpenCode's own record of the run is complete, so rebuild this run from it
      const reconcile = async () => {
        const msgs = await jf(\`/session/\${sid}/message\`); if (!Array.isArray(msgs)) return;
        let k = -1; for (let i = msgs.length - 1; i >= 0; i--) if (msgs[i].info && msgs[i].info.role === 'user') { k = i; break; }
        let u = -1; for (let i = thread.messages.length - 1; i >= 0; i--) if (thread.messages[i].role === 'user' && !thread.messages[i].steer) { u = i; break; }
        if (k < 0 || u < 0) return;
        thread.messages.length = u + 1;
        for (const m of msgs.slice(k + 1)) for (const part of m.parts || []) {
          if (part.type === 'text' && String(part.text || '').trim()) thread.messages.push({ role: 'assistant', content: part.text, ts: now(), model, engine: 'opencode' });
          else if (part.type === 'tool' && part.state && (part.state.status === 'completed' || part.state.status === 'error')) {
            thread.messages.push({ role: 'assistant', content: '', tool_calls: [{ function: { name: part.tool, arguments: part.state.input || {} } }], ts: now(), engine: 'opencode' });
            thread.messages.push({ role: 'tool', tool_name: part.tool, content: JSON.stringify(toolRes(part.state)), ts: now() });
          }
        }
      };
      if (resume) { // is the session still working, and is a permission still waiting? (OpenCode keeps both across a Studio restart)
        send('engine', { name: 'opencode', version: ocVersion, session: sid, url: B, resumed: true });
        try { const stt = await jf('/session/status'); const me = stt && stt[sid]; if (!me || me.type === 'idle') idle = true; } catch {}
        try { const pend = await jf('/permission'); for (const x of (Array.isArray(pend) ? pend : [])) if (x && x.sessionID === sid) { buf += 'data: ' + JSON.stringify({ type: 'permission.asked', properties: x }) + '\\n\\n'; primed = true; idle = false; } } catch {}
      }`);
  once(O, "        const { value, done } = await rd.read(); if (done) break;\n        buf += dec.decode(value, { stream: true });", "        const { value, done } = primed ? { value: undefined, done: false } : await rd.read(); if (done) break; primed = false;\n        if (value) buf += dec.decode(value, { stream: true });");
  once(O, "      for (const [pid, t] of Object.entries(texts)) if (String(t).trim()) thread.messages.push({ role: 'assistant', content: t, ts: now(), model, engine: 'opencode' });", "      if (resume) { try { await reconcile(); } catch (e) { send('error', { message: 'Could not rebuild the run after the restart: ' + e.message }); } }\n      else for (const [pid, t] of Object.entries(texts)) if (String(t).trim()) thread.messages.push({ role: 'assistant', content: t, ts: now(), model, engine: 'opencode' });");
  wr('engines/opencode.js', O); console.log('patched engines/opencode.js');
}
