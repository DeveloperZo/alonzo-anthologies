// T10 approval pending, then kill Studio: does the approval survive? (F9)
const L = require('./lab'); const { execSync } = require('child_process'); const path = require('path');
const pidOnPort = () => execSync(`powershell -NoProfile -Command "(Get-NetTCPConnection -LocalPort 4391 -State Listen).OwningProcess"`).toString().trim();
(async () => {
  await L.j(L.S + '/api/settings', 'PUT', { memoryUrl: 'http://127.0.0.1:4499', opencodeUrl: 'http://127.0.0.1:4491' });
  for (let attempt = 1; attempt <= 3; attempt++) {
    const t = await L.newThread();
    const c = L.chat(t.id, 'Use your write tool to create a file named hello.txt in the current directory containing the text hi. Do it now, then say done.');
    const t0 = Date.now(); let ap = [];
    while (Date.now() - t0 < 60000) { ap = await L.j(L.S + '/api/approvals'); if (ap.length) break; if (c.events.some(e => e.ev === 'done')) break; await L.sleep(500); }
    console.log(`attempt ${attempt}: Studio /api/approvals =`, JSON.stringify(ap.map(a => ({ id: a.id, tool: a.tool, run: a.run }))), 'events', JSON.stringify(L.brief(c.events)));
    if (!ap.length) { await c.done; continue; }
    const ocp = await L.j(L.O + '/permission'); console.log('OpenCode /permission =', JSON.stringify(ocp.map(p => ({ id: p.id, permission: p.permission, session: p.sessionID }))));
    console.log('list state', (await L.j(L.S + '/api/threads')).find(x => x.id === t.id).state);
    const pid = pidOnPort(); execSync(`powershell -NoProfile -Command "Stop-Process -Id ${pid} -Force"`); console.log('KILLED Studio', pid, 'thread', t.id);
    await c.done; await L.sleep(8000);
    console.log('OC /permission 8s after Studio died =', JSON.stringify((await L.j(L.O + '/permission')).map(p => p.id)), ' OC status', JSON.stringify(await L.ocStatus()));
    console.log('RESTART_AND_CHECK', t.id);
    return;
  }
  console.log('model never asked for a permission in 3 attempts');
})();
