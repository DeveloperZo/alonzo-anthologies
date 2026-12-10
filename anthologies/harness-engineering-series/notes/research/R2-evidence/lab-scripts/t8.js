// T8 wedged recall: Stop during recall (F10); T9 exception after RUNS.set leaves run 'running' forever (F8)
const L = require('./lab'); const fs = require('fs'); const path = require('path'); const { execSync } = require('child_process');
const file = (id) => path.join(__dirname, 'data', 'threads', id + '.json');
const mode = process.argv[2];
(async () => {
  await L.j(L.S + '/api/settings', 'PUT', { memoryUrl: 'http://127.0.0.1:4498' });
  const t = await L.newThread();
  if (mode === 'wedge') {
    const t0 = Date.now(); const c = L.chat(t.id, 'Reply with exactly the word: pong');
    await L.sleep(3000);
    console.log('+3s events', JSON.stringify(L.brief(c.events)), 'list state', (await L.j(L.S + '/api/threads')).find(x => x.id === t.id).state);
    c.abort(); const ta = Date.now(); console.log('USER pressed Stop (client abort) at +', ta - t0, 'ms');
    for (const w of [2000, 8000, 20000]) { await L.sleep(w); console.log(`  stop+${Date.now() - ta}ms list state:`, (await L.j(L.S + '/api/threads')).find(x => x.id === t.id).state); }
  }
  if (mode === 'leak') {
    const c = L.chat(t.id, 'Reply with exactly the word: pong');
    await L.sleep(1500);
    execSync(`attrib +R "${file(t.id)}"`); console.log('thread file made read-only at +1.5s (simulates a failing disk write during recall)');
    await c.done; console.log('client events', JSON.stringify(L.brief(c.events)), JSON.stringify(c.events.filter(e => e.ev === 'error').map(e => e.d)));
    execSync(`attrib -R "${file(t.id)}"`);
    for (const w of [1000, 15000]) { await L.sleep(w); console.log(`+${w}ms list state:`, (await L.j(L.S + '/api/threads')).find(x => x.id === t.id).state, '| thread.state on disk:', (await L.th(t.id)).state); }
    const r = await L.chat(t.id, 'Reply with exactly the word: ping'); await r.done; console.log('second send events', JSON.stringify(L.brief(r.events)), '(RUNS entry still present?)');
  }
  await L.j(L.S + '/api/settings', 'PUT', { memoryUrl: 'http://127.0.0.1:4499' });
})();
