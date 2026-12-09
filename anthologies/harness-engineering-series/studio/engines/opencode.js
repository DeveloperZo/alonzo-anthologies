// Engine 'opencode': runs a turn on an `opencode serve` instance (scripts\opencode-serve.ps1) and maps its event stream
// to Studio events. OpenCode uses habaneropowder through the same Ollama endpoint; its own tools (read/write/edit/bash) do the work,
// and its permission requests become Studio approval cards.
// shortcut: Studio's own tools (remember, save_artifact) are not exposed to OpenCode yet; add an MCP server to bridge them.
'use strict';
const pick = (s, thread, bot) => bot.provider ? { provider: bot.provider, model: bot.model }
  : { provider: s.opencodeProvider || 'ollama', model: thread.model || bot.model || s.model };
exports.make = (host) => ({
  name: 'opencode',
  // POST /api/threads/<id>/steer: OpenCode queues a prompt sent to a busy session
  async steer({ thread, bot, message }) {
    const s = host.settings(); const B = (s.opencodeUrl || 'http://127.0.0.1:4400').replace(/\/$/, '');
    if (!thread.ocSession) throw new Error('OpenCode session not started yet');
    // never trust the stored folder: re-check it, and it must still be the bot's own safe folder
    const cur = host.botRoot(bot); const dir = thread.ocDir ? host.safeDir(thread.ocDir) : cur;
    if (dir !== cur) throw new Error('This thread was started in another folder (' + thread.ocDir + '). Start a new thread.');
    const q = '?directory=' + encodeURIComponent(dir);
    const r = await fetch(`${B}/session/${thread.ocSession}/prompt_async${q}`, { method: 'POST', headers: host.ocHeaders({ 'content-type': 'application/json' }),
      body: JSON.stringify({ model: (({ provider, model }) => ({ providerID: provider, modelID: model }))(pick(s, thread, bot)), parts: [{ type: 'text', text: message }] }) });
    if (!r.ok) throw new Error('opencode steer -> ' + r.status);
  },
  async turn({ thread, bot, send, signal, interactive, resume }) {
    const s = host.settings(); const B = (s.opencodeUrl || 'http://127.0.0.1:4400').replace(/\/$/, '');
    const dir = host.botRoot(bot); const q = '?directory=' + encodeURIComponent(dir);
    const now = () => new Date().toISOString();
    const jf = async (p, method = 'GET', body) => { const r = await fetch(B + p + q, { method, headers: host.ocHeaders({ 'content-type': 'application/json' }), body: body ? JSON.stringify(body) : undefined, signal }); if (!r.ok) throw new Error(`opencode ${method} ${p} -> ${r.status} ${(await r.text()).slice(0, 200)}`); return r.status === 204 ? null : r.json(); };
    let ocVersion = '';
    try { ocVersion = (await (await fetch(B + '/global/health', { headers: host.ocHeaders(), signal: AbortSignal.timeout(3000) })).json()).version; }
    catch { send('error', { message: `OpenCode is down at ${B}, so this run did not start (Studio has no silent fallback). Start it with start.ps1 or scripts\\opencode-serve.ps1.` }); return; }
    const floorMiss = await host.liveFloor();
    if (floorMiss.length) { send('error', { message: 'OpenCode is running without the security floor, so this run did not start: ' + floorMiss.join('; ') + '. Restart it with start.ps1.' }); return; }
    const user = thread.messages[thread.messages.length - 1].content;
    try {
      if (resume && (!thread.ocSession || thread.ocDir !== dir)) { send('error', { message: 'Cannot re-attach after the restart: the OpenCode session is gone.' }); return; }
      if (!thread.ocSession || thread.ocDir !== dir) { thread.ocSession = (await jf('/session', 'POST', { title: thread.title })).id; thread.ocDir = dir; host.saveThread(thread); }
      const sid = thread.ocSession;
      const ev = await fetch(B + '/event' + q, { headers: host.ocHeaders(), signal }); const rd = ev.body.getReader(); const dec = new TextDecoder();
      // settings.opencodeProvider: 'habanero' (llama-server on the Mac Studio) or 'ollama' (lemonpepper, the fallback).
      // A bot with its own "provider" is pinned: that provider and the bot's model, whatever the settings or the thread say.
      const { provider, model } = pick(s, thread, bot);
      // context window as OpenCode itself sees it (its provider config), not Ollama's
      let ctx = 0, pr = null; try { const pv = await jf('/config/providers'); pr = (pv.providers || []).find(x => x.id === provider); ctx = pr && pr.models && pr.models[model] && pr.models[model].limit ? pr.models[model].limit.context : 0; } catch {}
      // a pinned bot runs only where it is pinned: the provider must exist and, for habanero, go through Studio's meter URL
      if (bot.provider && (!pr || (bot.provider === 'habanero' && String((pr.options || {}).baseURL || '').replace(/\/$/, '') !== String(s.habaneroUrl || '').replace(/\/$/, '')))) {
        send('error', { message: `${bot.name} runs only on ${bot.provider} through ${s.habaneroUrl || 'the meter'}, and OpenCode's ${bot.provider} provider is ${pr ? 'at ' + (pr.options || {}).baseURL : 'missing'}. Nothing was sent. Restart OpenCode so it reads Studio's settings.` }); return; }
      const t0 = Date.now();
      // each bot reaches only its own Studio and Cognee MCP tools: turn the other bots' ones off for this prompt
      // OpenCode names MCP tools <server>_<tool> (scripts\opencode-config.js registers studio_<bot> and cognee_<bot>).
      // cognee_<bot>_memory_remember also runs cognify inline (30-90 s), so remembering goes through the
      // non-blocking studio_<bot>_remember instead; the bot keeps its own cognee search, list and forget.
      const tools0 = {};
      for (const b of host.listBots().map(x => x.id)) {
        const own = b === bot.id;
        // a bot pinned to one provider gets no memory tools: Cognee calls its own model (Ollama on lemonpepper)
        for (const t of ['remember', 'save_artifact']) if (!own || (bot.provider && t === 'remember')) tools0[`studio_${b}_${t}`] = false;
        for (const t of ['memory_remember', 'memory_search', 'memory_list', 'memory_forget']) if (!own || t === 'memory_remember' || bot.provider) tools0[`cognee_${b}_${t}`] = false;
      }
      const evlog = require('path').join(host.DATA, 'opencode-events.jsonl');
      const log = (o) => require('fs').appendFileSync(evlog, JSON.stringify({ ts: now(), thread: thread.id, session: sid, ...o }) + '\n');
      send('engine', { name: 'opencode', version: ocVersion, session: sid, url: B });
      log({ type: 'studio.prompt', model, system: host.systemPrompt(bot), tools_off: Object.keys(tools0) });
      if (!resume) await jf(`/session/${sid}/prompt_async`, 'POST', { model: { providerID: provider, modelID: model }, system: host.systemPrompt(bot), tools: tools0, parts: [{ type: 'text', text: user }] });
      const roles = {}, ptype = {}, texts = {}, tools = {}, asked = new Set(); let buf = '', idle = false, round = 0, lastText = '', primed = false;
      const toolRes = (st) => { const md = st.metadata || {}; return st.status === 'completed' ? { ok: true, output: String(st.output || '').slice(0, 4000), ...(md.diff ? { diff: md.diff } : {}), ...(md.filepath ? { path: md.filepath } : {}), ...(st.input && typeof st.input.content === 'string' ? { bytes: Buffer.byteLength(st.input.content) } : {}), ...(md.exists === false ? { created: true } : {}) } : { ok: false, error: String(st.error || 'tool failed') }; };
      // after a Studio restart the thread file only has what was recorded before it; OpenCode's own record of the run is complete, so rebuild this run from it
      const reconcile = async () => {
        const msgs = await jf(`/session/${sid}/message`); if (!Array.isArray(msgs)) return;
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
        try { const pend = await jf('/permission'); for (const x of (Array.isArray(pend) ? pend : [])) if (x && x.sessionID === sid) { buf += 'data: ' + JSON.stringify({ type: 'permission.asked', properties: x }) + '\n\n'; primed = true; idle = false; } } catch {}
      }
      const flushText = () => { for (const [pid, t] of Object.entries(texts)) if (t.trim() && !t.done) { thread.messages.push({ role: 'assistant', content: t, ts: now(), model, engine: 'opencode' }); texts[pid] = ''; } };
      while (!idle) {
        const { value, done } = primed ? { value: undefined, done: false } : await rd.read(); if (done) break; primed = false;
        if (value) buf += dec.decode(value, { stream: true });
        let i; while ((i = buf.indexOf('\n\n')) >= 0) {
          const c = buf.slice(0, i); buf = buf.slice(i + 2);
          const l = c.split('\n').find(x => x.startsWith('data:')); if (!l) continue;
          let j; try { j = JSON.parse(l.slice(5)); } catch { continue; }
          const p = j.properties || {}; if (p.sessionID && p.sessionID !== sid) continue;
          if (j.type !== 'message.part.delta' && p.sessionID) log({ type: j.type, id: j.id, part: p.part ? { type: p.part.type, tool: p.part.tool, status: p.part.state && p.part.state.status, error: p.part.state && p.part.state.error ? String(p.part.state.error).slice(0, 300) : undefined } : undefined });
          switch (j.type) {
            case 'message.updated': if (p.info) roles[p.info.id] = p.info.role; break;
            case 'message.part.updated': {
              const part = p.part; if (!part) break; ptype[part.id] = part.type;
              if (part.type === 'tool') {
                const st = part.state || {}; const t = tools[part.id] || (tools[part.id] = { started: false, finished: false });
                if (!t.started && (st.input && Object.keys(st.input).length || st.status === 'running' || st.status === 'completed')) {
                  t.started = true; flushText();
                  send('tool_call', { name: part.tool, arguments: st.input || {} });
                  thread.messages.push({ role: 'assistant', content: '', tool_calls: [{ function: { name: part.tool, arguments: st.input || {} } }], ts: now(), engine: 'opencode' });
                }
                if (!t.finished && (st.status === 'completed' || st.status === 'error')) {
                  t.finished = true;
                  const md = st.metadata || {};
                  const res = st.status === 'completed' ? { ok: true, output: String(st.output || '').slice(0, 4000), ...(md.diff ? { diff: md.diff } : {}), ...(md.filepath ? { path: md.filepath } : {}), ...(st.input && typeof st.input.content === 'string' ? { bytes: Buffer.byteLength(st.input.content) } : {}), ...(md.exists === false ? { created: true } : {}) } : { ok: false, error: String(st.error || 'tool failed') };
                  send('tool_result', { name: part.tool, result: res });
                  thread.messages.push({ role: 'tool', tool_name: part.tool, content: JSON.stringify(res), ts: now() });
                  host.saveThread(thread);
                }
              } else if (part.type === 'step-finish' && part.tokens) {
                await host.recordUsage(thread, round++, 'chat', { model, prompt_eval_count: part.tokens.input, eval_count: part.tokens.output, total_duration: (Date.now() - t0) * 1e6, done_reason: part.reason, _engine: 'opencode', _ctx: ctx }, send);
              }
              break;
            }
            case 'message.part.delta':
              if (p.field === 'text' && ptype[p.partID] === 'text' && roles[p.messageID] === 'assistant') {
                texts[p.partID] = (texts[p.partID] || '') + p.delta; send('delta', { text: p.delta });
              }
              break;
            case 'permission.asked': case 'permission.updated': {
              const rid = p.id; if (!rid || asked.has(rid)) break; asked.add(rid);
              if (!interactive) { await fetch(`${B}/permission/${rid}/reply${q}`, { method: 'POST', headers: host.ocHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ reply: 'reject' }) }); break; }
              // OpenCode's own permission request goes through Studio's approvals registry (GET /api/approvals)
              const decision = await host.ask({ id: rid, thread: thread.id, bot: bot.id, tool: p.permission || p.type || 'tool', args: p.metadata || { patterns: p.patterns || p.pattern },
                send, signal, notifyText: `${bot.name} (OpenCode) wants permission: ${p.permission || p.type}` });
              await fetch(`${B}/permission/${rid}/reply${q}`, { method: 'POST', headers: host.ocHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ reply: decision }) });
              break;
            }
            case 'todo.updated': // OpenCode's todo list (todowrite tool) is the run's plan
              if (Array.isArray(p.todos)) { thread.plan = p.todos.map(t => ({ text: t.content, state: t.status })); send('plan.update', { items: thread.plan }); }
              break;
            case 'session.error': send('error', { message: 'OpenCode: ' + JSON.stringify(p.error || p).slice(0, 300) }); idle = true; break;
            case 'session.idle': idle = true; break;
            case 'session.status': if (p.status && p.status.type === 'idle') idle = true; break;
          }
        }
      }
      if (resume) { try { await reconcile(); } catch (e) { send('error', { message: 'Could not rebuild the run after the restart: ' + e.message }); } }
      else for (const [pid, t] of Object.entries(texts)) if (String(t).trim()) thread.messages.push({ role: 'assistant', content: t, ts: now(), model, engine: 'opencode' });
      host.saveThread(thread);
      rd.cancel().catch(() => {});
    } catch (e) {
      if (signal.aborted) { try { await fetch(`${B}/session/${thread.ocSession}/abort${q}`, { method: 'POST', headers: host.ocHeaders() }); } catch {} } else send('error', { message: String(e.message) });
    }
  },
});
