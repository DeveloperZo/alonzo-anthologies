'use strict';
// chaos helpers against the PRIVATE lab (Studio 4392, OpenCode 4492). Never touches 4321/4400/4477.
const S = 'http://127.0.0.1:4392', O = 'http://127.0.0.1:4492';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const j = async (u, m = 'GET', b) => { const r = await fetch(u, { method: m, headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }); const t = await r.text(); try { return JSON.parse(t); } catch { return { _status: r.status, _text: t.slice(0, 200) }; } };
const newThread = () => j(S + '/api/threads', 'POST', { bot: 'lab' });
// start a chat; returns {abort(), events[], done:Promise}; events carry {t, ev, d}
function chat(tid, message, { stopAfterMs, stopAfterEvents } = {}) {
  const ac = new AbortController(); const events = []; const t0 = Date.now(); let closed = false;
  const done = (async () => {
    try {
      const r = await fetch(`${S}/api/threads/${tid}/chat`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message }), signal: ac.signal });
      if (!r.ok) { events.push({ t: Date.now() - t0, ev: 'http', d: r.status + ' ' + (await r.text()).slice(0, 150) }); return; }
      const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '';
      for (;;) {
        const { value, done } = await rd.read(); if (done) { events.push({ t: Date.now() - t0, ev: 'EOF' }); break; }
        buf += dec.decode(value, { stream: true }); let i;
        while ((i = buf.indexOf('\n\n')) >= 0) {
          const c = buf.slice(0, i); buf = buf.slice(i + 2);
          const ev = (c.match(/^event: (.*)$/m) || [])[1], d = (c.match(/^data: (.*)$/m) || [])[1];
          let dj; try { dj = JSON.parse(d); } catch { dj = d; }
          events.push({ t: Date.now() - t0, ev, d: dj });
          if (stopAfterEvents && events.length >= stopAfterEvents && !closed) { closed = true; ac.abort(); }
        }
      }
    } catch (e) { events.push({ t: Date.now() - t0, ev: 'client-' + e.name, d: String(e.message).slice(0, 100) }); }
  })();
  if (stopAfterMs) setTimeout(() => { closed = true; events.push({ t: Date.now() - t0, ev: 'CLIENT-CLOSE' }); ac.abort(); }, stopAfterMs);
  return { events, done, abort: () => ac.abort() };
}
const brief = (evs) => { const c = {}; evs.forEach(e => c[e.ev] = (c[e.ev] || 0) + 1); return c; };
const th = (tid) => j(`${S}/api/threads/${tid}`);
const ocStatus = () => j(O + '/session/status');
const snap = async (tid) => { const t = await th(tid); const l = (await j(S + '/api/threads')).find(x => x.id === tid);
  return { thread_state: t.state, list_state: l && l.state, runs: t.runs, msgs: t.messages.map(m => m.role + ':' + String(m.content || m.tool_name || '').slice(0, 40)), ocSession: t.ocSession }; };
module.exports = { S, O, sleep, j, newThread, chat, brief, th, ocStatus, snap };

