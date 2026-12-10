const L = require('./lab'); const fs = require('fs');
const dir = encodeURIComponent('C:\\Users\\awill\\.kiro\\crew\\scratch\\34c6c5ff\\lab\\work');
const pid = () => require('child_process').execSync('powershell -NoProfile -c "(Get-NetTCPConnection -LocalPort 4392 -State Listen).OwningProcess"').toString().trim();
(async () => {
  const replyAt = Number(process.argv[2] || 0); // ms after kill at which to reply once (0 = only observe)
  const t = await L.newThread(); const c = L.chat(t.id, 'RUN: echo pending3'); await L.sleep(6000);
  const pm0 = await L.j(L.O + '/permission?directory=' + dir); console.log('pending before kill', pm0.map(p => p.id));
  const sp = pid(); require('child_process').execSync('powershell -NoProfile -c "Stop-Process -Id ' + sp + ' -Force"'); const k0 = Date.now(); console.log('killed studio', sp);
  const tl = []; let replied = false;
  for (let i = 0; i < 25; i++) {
    await L.sleep(1000);
    const pm = await L.j(L.O + '/permission?directory=' + dir); const st = await L.ocStatus();
    if (replyAt && !replied && Date.now() - k0 >= replyAt && pm.length) { replied = true; console.log('reply once ->', JSON.stringify(await L.j(`${L.O}/permission/${pm[0].id}/reply?directory=${dir}`, 'POST', { reply: 'once' }))); }
    tl.push({ s: Math.round((Date.now() - k0) / 1000), perms: pm.length, status: Object.values(st).map(x => x.type).join(',') });
  }
  console.log(JSON.stringify(tl));
  const msgs = await L.j(`${L.O}/session/${pm0.length ? pm0[0].sessionID : ''}/message?directory=${dir}`);
  console.log(JSON.stringify(Array.isArray(msgs) ? msgs.flatMap(m => m.parts).filter(p => p.type === 'tool').map(p => ({ status: p.state.status, out: String(p.state.output || p.state.error || '').slice(0, 50) })) : msgs));
  process.exit(0);
})();
