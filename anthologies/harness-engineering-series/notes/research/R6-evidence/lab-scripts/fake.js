// fake OpenAI-compatible model for the R6 lab (port 4493). Deterministic: no model quality involved.
// last user text "RUN: <cmd>"  -> one bash tool call with that command; after the tool result -> "done".
// "SLOW"  -> streams 60 words, 500 ms apart; "HANG" -> accepts the request and never answers; else "done".
const http = require('http'); const fs = require('fs');
const log = (o) => fs.appendFileSync(__dirname + '/ev/fake.jsonl', JSON.stringify({ ts: new Date().toISOString(), ...o }) + '\n');
let n = 0;
http.createServer((req, res) => {
  if (req.method !== 'POST') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end('{"data":[]}'); }
  let b = ''; req.on('data', c => b += c); req.on('end', () => {
    let j; try { j = JSON.parse(b); } catch { j = {}; }
    const ms = j.messages || []; const last = ms[ms.length - 1] || {};
    const txt = (m) => typeof m.content === 'string' ? m.content : (m.content || []).map(p => p.text || '').join('');
    const lastUser = [...ms].reverse().find(m => m.role === 'user'); const ut = lastUser ? txt(lastUser) : '';
    const id = 'cmpl-' + (++n); const hasTools = !!(j.tools && j.tools.length);
    log({ n, hasTools, lastRole: last.role, ut: ut.slice(0, 120) });
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' });
    const send = (delta, fin) => res.write('data: ' + JSON.stringify({ id, object: 'chat.completion.chunk', created: 1, model: j.model, choices: [{ index: 0, delta, finish_reason: fin || null }] }) + '\n\n');
    const end = () => { res.write('data: ' + JSON.stringify({ id, object: 'chat.completion.chunk', created: 1, model: j.model, choices: [], usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 } }) + '\n\ndata: [DONE]\n\n'); res.end(); };
    const m = ut.match(/RUN: (.*)/);
    const tk = ut.match(/^TASK: (.*)/m);
    if (hasTools && last.role !== 'tool' && tk && !m) {
      send({ role: 'assistant', content: null, tool_calls: [{ index: 0, id: 'call_' + n, type: 'function', function: { name: 'task', arguments: '' } }] });
      send({ tool_calls: [{ index: 0, function: { arguments: JSON.stringify({ description: 'lab sub', prompt: 'RUN: ' + tk[1].trim(), subagent_type: 'general' }) } }] });
      send({}, 'tool_calls'); return end();
    }
    if (/HANG/.test(ut) && hasTools && last.role !== 'tool') return; // never answer
    if (hasTools && last.role !== 'tool' && m) {
      send({ role: 'assistant', content: null, tool_calls: [{ index: 0, id: 'call_' + n, type: 'function', function: { name: 'bash', arguments: '' } }] });
      send({ tool_calls: [{ index: 0, function: { arguments: JSON.stringify({ command: m[1].trim(), description: 'lab probe' }) } }] });
      send({}, 'tool_calls'); return end();
    }
    if (hasTools && /SLOW/.test(ut) && last.role !== 'tool') {
      send({ role: 'assistant', content: '' }); let i = 0;
      const t = setInterval(() => { if (res.writableEnded) return clearInterval(t); if (i++ >= 60) { clearInterval(t); send({}, 'stop'); return end(); } send({ content: 'word' + i + ' ' }); }, 500);
      res.on('close', () => clearInterval(t)); return;
    }
    send({ role: 'assistant', content: hasTools ? 'done' : 'Lab title' }); send({}, 'stop'); end();
  });
}).listen(4493, '127.0.0.1');

