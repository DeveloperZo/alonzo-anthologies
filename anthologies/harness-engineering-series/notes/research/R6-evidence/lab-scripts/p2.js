const L = require('./lab'); const fs = require('fs');
const O = L.O; const out = {};
const oc = (p, m, b) => L.j(O + p, m, b);
const studioPid = () => require('child_process').execSync('powershell -NoProfile -c "(Get-NetTCPConnection -LocalPort 4392 -State Listen).OwningProcess"').toString().trim();
(async () => {
  const mode = process.argv[2];
  const dir = encodeURIComponent('C:\\Users\\awill\\.kiro\\crew\\scratch\\34c6c5ff\\lab\\work');
  const perm = () => oc('/permission?directory=' + dir);
  if (mode === 'restart1') { // pending approval, then kill Studio; restart is done by the caller
    const t = await L.newThread(); const c = L.chat(t.id, 'RUN: echo pending1');
    await L.sleep(6000);
    console.log(JSON.stringify({ tid: t.id, studioApprovals: await L.j(L.S + '/api/approvals'), ocPermission: await perm(), ocStatus: await L.ocStatus(), studioPid: studioPid(), clientEvents: L.brief(c.events) }));
    fs.writeFileSync('ev/p2-tid.txt', t.id);
  }
  if (mode === 'restart2') { // after Studio restarted
    const tid = fs.readFileSync('ev/p2-tid.txt', 'utf8');
    const ap = await L.j(L.S + '/api/approvals'); const pm = await perm();
    console.log(JSON.stringify({ afterRestart: { studioApprovals: ap, thread: await L.snap(tid), ocPermission: pm.map(p => ({ id: p.id, sessionID: p.sessionID, permission: p.permission, patterns: p.patterns })), ocStatus: await L.ocStatus() } }));
    if (pm.length) {
      const r = await oc(`/permission/${pm[0].id}/reply?directory=${dir}`, 'POST', { reply: 'once' });
      console.log('direct reply once ->', JSON.stringify(r));
      await L.sleep(4000);
      const sid = (await L.th(tid)).ocSession; const msgs = await oc(`/session/${sid}/message?directory=${dir}`);
      const tp = msgs.flatMap(m => m.parts).filter(p => p.type === 'tool').map(p => ({ tool: p.tool, status: p.state.status, out: String(p.state.output || '').slice(0, 40) }));
      console.log(JSON.stringify({ afterDirectReply: { tools: tp, ocStatus: await L.ocStatus(), ocPermission: await perm(), studioThread: await L.snap(tid) } }));
    }
    console.log('studio approve route for stale id ->', JSON.stringify(await L.j(L.S + '/api/approvals/' + (pm[0] ? pm[0].id : 'x'), 'POST', { decision: 'once' })));
  }
  if (mode === 'interrupt') { // client closes the stream while an approval is open
    const t = await L.newThread(); const c = L.chat(t.id, 'RUN: echo pending2');
    await L.sleep(6000);
    const before = { studioApprovals: (await L.j(L.S + '/api/approvals')).length, ocPermission: (await perm()).map(p => p.id), ocStatus: await L.ocStatus() };
    c.abort(); await c.done;
    const after = [];
    for (const w of [1000, 4000, 10000]) { await L.sleep(w); after.push({ plus: w, studioApprovals: (await L.j(L.S + '/api/approvals')).length, ocPermission: (await perm()).map(p => p.id), ocStatus: await L.ocStatus(), thread: (await L.snap(t.id)).thread_state }); }
    console.log(JSON.stringify({ before, afterClientClose: after, clientEvents: c.events.map(e => e.ev) }));
    // native abort of the OC session: what does /permission say after?
    const sid = (await L.th(t.id)).ocSession; const pm = await perm();
    console.log('OC abort ->', JSON.stringify(await oc(`/session/${sid}/abort?directory=${dir}`, 'POST')));
    await L.sleep(2500);
    console.log(JSON.stringify({ afterOcAbort: { ocPermission: (await perm()).map(p => p.id), ocStatus: await L.ocStatus() } }));
    if (pm.length) console.log('reply to aborted request ->', JSON.stringify(await oc(`/permission/${pm[0].id}/reply?directory=${dir}`, 'POST', { reply: 'once' })));
  }
  if (mode === 'task') { // nested subagent asks for permission
    const t = await L.newThread(); const c = L.chat(t.id, 'TASK: echo fromchild');
    for (const w of [5000, 8000, 15000]) {
      await L.sleep(w);
      const pm = await perm();
      console.log(JSON.stringify({ plus: w, studioApprovals: (await L.j(L.S + '/api/approvals')).map(a => ({ id: a.id, tool: a.tool })), ocPermission: pm.map(p => ({ id: p.id, sessionID: p.sessionID, permission: p.permission, tool: p.tool, patterns: p.patterns })), ocStatus: await L.ocStatus(), events: L.brief(c.events), thread: (await L.snap(t.id)).thread_state }));
    }
    const sid = (await L.th(t.id)).ocSession; console.log('root session', sid);
    const kids = await oc(`/session/${sid}/children?directory=${dir}`); console.log('children', JSON.stringify(kids.map(k => ({ id: k.id, parentID: k.parentID }))));
    fs.writeFileSync('ev/p2-task-events.json', JSON.stringify(c.events, null, 1));
    c.abort();
  }
  process.exit(0);
})();
