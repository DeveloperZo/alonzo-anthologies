// T2: kill the PRIVATE OpenCode (port 4491 only) mid-run; what state does the thread end in?
const L = require('./lab'); const { execSync } = require('child_process');
const killLabOC = () => { const out = execSync(`powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \\"name='opencode.exe'\\" | ? { $_.CommandLine -match '--port 4491' } | % { Stop-Process -Id $_.ProcessId -Force; $_.ProcessId }"`).toString().trim(); return out; };
(async () => {
  const t = await L.newThread(); console.log('thread', t.id);
  const c = L.chat(t.id, 'Write a story of about 2500 words about a fox who learns to swim. Plain prose, no tools.');
  const t0 = Date.now();
  while (!c.events.some(e => e.ev === 'delta') && Date.now() - t0 < 90000) await L.sleep(200);
  await L.sleep(800);
  console.log('KILL lab OpenCode pid(s):', killLabOC(), 'deltas before kill', c.events.filter(e => e.ev === 'delta').length);
  const tk = Date.now();
  await Promise.race([c.done, L.sleep(60000)]);
  console.log(`client stream ended after ${Date.now() - tk}ms? ${c.events.some(e => e.ev === 'EOF')}`, JSON.stringify(L.brief(c.events)));
  console.log('last events', JSON.stringify(c.events.slice(-3).map(e => ({ ev: e.ev, d: e.d }))));
  const s = await L.snap(t.id); console.log('FINAL', JSON.stringify(s));
  const th = await L.th(t.id); console.log('thread.errors', JSON.stringify(th.errors), 'assistant chars', th.messages.filter(m => m.role === 'assistant').map(m => m.content.length));
})();
