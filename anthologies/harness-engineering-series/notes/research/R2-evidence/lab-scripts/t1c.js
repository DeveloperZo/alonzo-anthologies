const L = require('./lab');
(async () => {
  const t = await L.newThread(); console.log('thread', t.id);
  const c = L.chat(t.id, 'Write a story of about 2500 words about a fox who learns to swim. Plain prose, no tools.');
  const t0 = Date.now();
  while (!c.events.some(e => e.ev === 'delta') && Date.now() - t0 < 90000) await L.sleep(200);
  await L.sleep(1000);
  const deltas = c.events.filter(e => e.ev === 'delta').length; const text = c.events.filter(e => e.ev === 'delta').map(e => e.d.text).join('');
  console.log(`CLOSE at +${Date.now() - t0}ms, deltas so far ${deltas}, chars ${text.length}`); c.abort(); await c.done;
  console.log('client saw', JSON.stringify(L.brief(c.events)));
  for (const w of [0, 3000, 20000, 40000]) {
    await L.sleep(w);
    const s = await L.snap(t.id); console.log(`+${w}ms`, JSON.stringify(s), 'oc', JSON.stringify(await L.ocStatus()));
  }
  const full = await L.th(t.id); console.log('assistant msgs in thread:', full.messages.filter(m => m.role === 'assistant').map(m => m.content.length));
  console.log('OC own record of the session:'); const ms = await L.j(`${L.O}/session/${full.ocSession}/message?directory=${encodeURIComponent(require('path').resolve(__dirname, 'work'))}`);
  console.log(JSON.stringify((Array.isArray(ms) ? ms : []).map(m => ({ role: m.info.role, done: m.info.time && m.info.time.completed ? 'completed' : 'NOT completed', err: m.info.error && m.info.error.name, parts: m.parts.map(p => p.type + (p.text ? ':' + p.text.length : '')) }))));
})();

