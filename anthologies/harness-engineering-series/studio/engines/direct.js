// Engine 'direct': Studio's own tool loop over Ollama's native /api/chat.
// Engine interface (every engine exports make(host) -> { turn(args) }):
//   turn({ thread, bot, send, signal, interactive })
//     - the user message is already in thread.messages
//     - append assistant/tool messages to thread.messages and host.saveThread(thread)
//     - stream UI events through send(event, data): delta | tool_call | tool_result | approval_request | usage | artifact | error
//     - run tools with host.execTool(...) so deny list + approvals apply
'use strict';
const fs = require('fs'), path = require('path');
exports.make = (host) => ({
  name: 'direct',
  async turn({ thread, bot, send, signal, interactive }) {
    const s = host.settings();
    const now = () => new Date().toISOString();
    const model = thread.model || bot.model || s.model;
    for (let round = 0; round < s.maxToolRounds; round++) {
      const msgs = [{ role: 'system', content: host.systemPrompt(bot) }].concat(thread.messages.map(m => {
        const o = { role: m.role, content: m.content || '' };
        if (m.tool_calls) o.tool_calls = m.tool_calls;
        if (m.tool_name) o.tool_name = m.tool_name;
        return o;
      }));
      const body = { model, messages: msgs, stream: true, think: !!s.think, options: bot.options || {} };
      const tools = host.toolSpecs(bot); if (tools.length) body.tools = tools;
      let content = '', calls = [], final = null, r;
      try {
        r = await fetch(s.baseUrl.replace(/\/$/, '') + '/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal });
      } catch (e) { if (signal.aborted) break; send('error', { message: 'cannot reach model at ' + s.baseUrl + ': ' + e.message }); break; }
      if (!r.ok) { send('error', { message: `model server ${r.status}: ${(await r.text()).slice(0, 300)}` }); break; }
      try {
        const dec = new TextDecoder(); let buf = '';
        for await (const chunk of r.body) {
          buf += dec.decode(chunk, { stream: true });
          let i;
          while ((i = buf.indexOf('\n')) >= 0) {
            const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
            if (!line) continue;
            const j = JSON.parse(line);
            if (j.error) { send('error', { message: j.error }); throw new Error(j.error); }
            const m = j.message || {};
            if (m.content) { content += m.content; send('delta', { text: m.content }); }
            if (m.tool_calls) calls.push(...m.tool_calls);
            if (j.done) final = j;
          }
        }
      } catch (e) { if (signal.aborted) break; }
      if (final) await host.recordUsage(thread, round, 'chat', final, send);
      const am = { role: 'assistant', content, ts: now(), model: final && final.model, engine: 'direct' };
      if (calls.length) am.tool_calls = calls.map(c => ({ function: { name: c.function.name, arguments: c.function.arguments } }));
      if (content || calls.length) thread.messages.push(am);
      thread.updated = now(); host.saveThread(thread);
      if (!calls.length || signal.aborted) break;
      for (const c of am.tool_calls) {
        const { name, arguments: args } = c.function;
        send('tool_call', { name, arguments: args });
        const res = await host.execTool(name, args, bot, thread.id, { send, interactive, signal });
        send('tool_result', { name, result: res });
        thread.messages.push({ role: 'tool', tool_name: name, content: JSON.stringify(res), ts: now() });
        if (name === 'save_artifact' && res.ok) send('artifact', { id: res.id, version: res.version });
      }
      host.saveThread(thread);
    }
  },
});
