// T3 (mode from argv): end-events = graceful close of OpenCode's event stream mid-run; silent-events = stream stays open but goes quiet
const L = require('./lab'); const mode = process.argv[2];
(async () => {
  await L.j(L.S + '/api/settings', 'PUT', { opencodeUrl: 'http://127.0.0.1:4492' });
  await L.j('http://127.0.0.1:4492/__ctl?mode=pass');
  const t = await L.newThread(); console.log('thread', t.id, 'mode', mode);
  const c = L.chat(t.id, 'Write a story of about 2500 words about a fox who learns to swim. Plain prose, no tools.');
  const t0 = Date.now();
  while (!c.events.some(e => e.ev === 'delta') && Date.now() - t0 < 90000) await L.sleep(200);
  await L.sleep(800);
  console.log('INJECT', mode, JSON.stringify(await L.j(`http://127.0.0.1:4492/__ctl?mode=${mode}`)), 'deltas before', c.events.filter(e => e.ev === 'delta').length);
  const tk = Date.now();
  const ended = await Promise.race([c.done.then(() => true), L.sleep(mode === 'silent-events' ? 90000 : 30000).then(() => false)]);
  console.log(`client stream ended=${ended} after ${Date.now() - tk}ms`, JSON.stringify(L.brief(c.events)));
  const oc = await L.ocStatus(); console.log('OC status (is generation still running in OpenCode?)', JSON.stringify(oc));
  console.log('Studio view NOW', JSON.stringify(await L.snap(t.id)));
  if (!ended) { console.log('(client abort to clean up)'); c.abort(); await L.sleep(2000); console.log('after abort', JSON.stringify(await L.snap(t.id))); }
  const th = await L.th(t.id); console.log('thread.errors', JSON.stringify(th.errors), 'assistant chars', th.messages.filter(m => m.role === 'assistant').map(m => m.content.length));
  const ms = await L.j(`${L.O}/session/${th.ocSession}/message?directory=${encodeURIComponent(require('path').resolve(__dirname, 'work'))}`);
  console.log('OpenCode own record', JSON.stringify((Array.isArray(ms) ? ms : []).map(m => ({ role: m.info.role, completed: !!(m.info.time && m.info.time.completed), parts: m.parts.map(p => p.type + (p.text ? ':' + p.text.length : '')) }))));
  await L.j(L.S + '/api/settings', 'PUT', { opencodeUrl: 'http://127.0.0.1:4491' });
})();
