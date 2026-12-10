const L = require('./lab');
(async () => {
  const t = await L.newThread(); console.log('thread', t.id);
  const c = L.chat(t.id, 'Write a story of about 400 words about a fox who learns to swim. Plain prose, no tools.', { stopAfterMs: 6000 });
  await c.done;
  console.log('client events', JSON.stringify(L.brief(c.events)), 'last', JSON.stringify(c.events.slice(-2)));
  for (const w of [0, 3000, 15000, 30000]) {
    await L.sleep(w);
    console.log(`+${w}ms after close`, JSON.stringify(await L.snap(t.id)), 'oc status', JSON.stringify(await L.ocStatus()));
  }
  const th = await L.th(t.id); console.log('errors', JSON.stringify(th.errors), 'usage rows', (th.usage||[]).length);
})();
