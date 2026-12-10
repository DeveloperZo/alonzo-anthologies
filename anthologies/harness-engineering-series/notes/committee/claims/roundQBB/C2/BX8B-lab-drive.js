const fs = require('fs'); const L = 'C:/Users/awill/AppData/Local/Temp/c2lab';
const key = fs.readFileSync(L + '/sec/studio-key-4871', 'utf8').trim(); const B = 'http://127.0.0.1:4871';
const H = { 'x-studio-key': key, 'content-type': 'application/json', 'sec-fetch-site': 'same-origin' };
const j = async (p, m = 'GET', b) => { const r = await fetch(B + p, { method: m, headers: H, body: b ? JSON.stringify(b) : undefined }); return { s: r.status, j: await r.json().catch(() => null) }; };
const sleep = (ms) => new Promise(r => setTimeout(r, ms)); const log = []; const T = () => new Date().toISOString();
const note = (x) => { log.push(T() + ' ' + x); console.log(T() + ' ' + x); };
(async () => {
  const t = (await j('/api/threads', 'POST', { bot: 'labbot' })).j; note('thread ' + t.id);
  const ev = []; const ac = new AbortController();
  const r = await fetch(B + `/api/threads/${t.id}/chat`, { method: 'POST', headers: H, body: JSON.stringify({ message: 'run echo committee-test' }), signal: ac.signal });
  (async () => { const rd = r.body.getReader(); const dec = new TextDecoder(); let buf = ''; try { for (;;) { const { value, done } = await rd.read(); if (done) break; buf += dec.decode(value); let i; while ((i = buf.indexOf('\n\n')) >= 0) { const c = buf.slice(0, i); buf = buf.slice(i + 2); ev.push({ t: T(), c: c.replace(/\n/g, ' | ') }); } } } catch {} })();
  await sleep(2500);
  note('events so far: ' + ev.map(e => e.c.slice(0, 120)).join(' ## '));
  const ap = (await j('/api/approvals')).j; note('open approvals: ' + JSON.stringify(ap));
  const th = (await j('/api/threads/' + t.id)).j; note('tool-result messages before approval: ' + th.messages.filter(m => m.role === 'tool').length);
  const hasToolResult = ev.some(e => /event: tool_result/.test(e.c)); note('tool_result event before approval: ' + hasToolResult);
  // replay attempt with a changed command: the approval route takes only a decision
  const id = ap[0] && ap[0].id;
  const rp = await j('/api/approvals/' + id, 'POST', { decision: 'bogus', command: 'echo other' }); note('replay/changed body with bad decision -> ' + rp.s + ' ' + JSON.stringify(rp.j));
  await sleep(500); note('still open after bad decision: ' + (await j('/api/approvals')).j.length);
  const ok = await j('/api/approvals/' + id, 'POST', { decision: 'once', command: 'echo changed-command' }); note('approve once (body also carries a different command) -> ' + ok.s);
  await sleep(2500);
  const th2 = (await j('/api/threads/' + t.id)).j; note('tool messages after approval: ' + JSON.stringify(th2.messages.filter(m => m.role === 'tool').map(m => m.content)));
  const re = await j('/api/approvals/' + id, 'POST', { decision: 'once' }); note('second use of same approval id -> ' + re.s + ' ' + JSON.stringify(re.j));
  note('settings.alwaysAllow now: ' + JSON.stringify((await j('/api/settings')).j.alwaysAllow));
  fs.writeFileSync(L + '/lab-events.txt', ev.map(e => e.t + ' ' + e.c).join('\n') + '\n\n' + log.join('\n')); ac.abort(); process.exit(0);
})();
