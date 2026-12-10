'use strict';
// Probe 1: scope of 'always' in OpenCode 1.19.6 (private lab, 4492). Usage: node p1.js <phase>
const O = 'http://127.0.0.1:4492', W = process.env.LABW || 'C:\\Users\\awill\\.kiro\\crew\\scratch\\34c6c5ff\\lab\\work';
const W2 = W + '2';
require('fs').mkdirSync(W2, { recursive: true });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const q = (d) => '?directory=' + encodeURIComponent(d);
const j = async (p, d, m = 'GET', b) => { const r = await fetch(O + p + q(d), { method: m, headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }); const t = await r.text(); try { return JSON.parse(t); } catch { return t; } };
const out = [];
const P = (o) => { console.log(JSON.stringify(o)); out.push(o); };
async function newSession(d) { return (await j('/session', d, 'POST', { title: 'p1' })).id; }
// run one command; if asked, reply `reply` ('none' = leave it); returns what happened
async function trial(sid, d, cmd, reply, label) {
  const before = (await j('/permission', d)).length;
  await j(`/session/${sid}/prompt_async`, d, 'POST', { model: { providerID: 'ollama', modelID: 'habaneropowder-64k' }, parts: [{ type: 'text', text: 'RUN: ' + cmd }] });
  let asked = null, status = null, output = null;
  for (let i = 0; i < 40; i++) {
    await sleep(500);
    const perms = (await j('/permission', d)).filter(p => p.sessionID === sid);
    if (perms.length && !asked) {
      asked = perms[0];
      if (reply !== 'none') await j(`/permission/${asked.id}/reply`, d, 'POST', { reply });
      else { P({ label, cmd, ASKED: true, left_pending: true, request: asked }); return { asked: true }; }
    }
    const st = await j('/session/status', d);
    if (!st[sid] || st[sid].type === 'idle') {
      const msgs = await j(`/session/${sid}/message`, d);
      const tp = msgs.flatMap(m => m.parts).filter(p => p.type === 'tool').pop();
      if (tp) { status = tp.state.status; output = String(tp.state.output || tp.state.error || '').slice(0, 80); }
      if (status) break;
    }
  }
  P({ label, cmd, asked: !!asked, replied: asked ? reply : null, toolStatus: status, output, askedPermission: asked && { permission: asked.permission, patterns: asked.patterns, always: asked.always, metadata: asked.metadata } });
  return { asked: !!asked };
}
(async () => {
  const phase = process.argv[2];
  if (phase === 'A') {
    const s1 = await newSession(W);
    await trial(s1, W, 'echo a', 'always', 'A1 echo a -> always');
    await trial(s1, W, 'echo b', 'reject', 'A2 same prefix, same session');
    await trial(s1, W, 'echo a && echo c', 'reject', 'A3 compound with allowed prefix');
    await trial(s1, W, 'echo $(echo d)', 'reject', 'A4 subshell inside echo');
    await trial(s1, W, 'Write-Output e', 'reject', 'A5 different command');
    await trial(s1, W, 'echo f > f.txt', 'reject', 'A6 echo with redirect to a file');
    const s2 = await newSession(W);
    await trial(s2, W, 'echo g', 'reject', 'A7 same prefix, NEW session, same dir');
    await trial(s2, W2, 'echo h', 'reject', 'A8 same prefix, other directory');
  }
  if (phase === 'B') {
    const s1 = await newSession(W);
    await trial(s1, W, 'python -c "print(1)"', 'always', 'B1 python -c print(1) -> always');
    await trial(s1, W, 'python -c "print(2)"', 'reject', 'B2 other python one-liner');
    await trial(s1, W, 'python --version', 'reject', 'B3 python --version');
    await trial(s1, W, 'python -c "import os; print(os.getcwd())"', 'reject', 'B4 python -c with import os');
    await trial(s1, W, 'python -m http.server --help', 'reject', 'B5 python -m module');
  }
  if (phase === 'D') {
    const s1 = await newSession(W);
    await trial(s1, W, 'python -c "open(\'p.txt\',\'w\').write(\'written by python\')"', 'reject', 'D1 python -c writes a file');
    await trial(s1, W, 'echo z; Get-Date', 'reject', 'D2 echo then ; then a second command');
    await trial(s1, W, 'echo x | Out-File g.txt', 'reject', 'D3 echo piped to Out-File');
    await trial(s1, W, 'echo $(Get-Date)', 'reject', 'D4 echo with subexpression running Get-Date');
    await trial(s1, W, 'echo hi | Get-Date', 'reject', 'D5 echo piped to Get-Date');
  }
  if (phase === 'C') { // after restart of OpenCode: is the 'always' persisted?
    const s1 = await newSession(W);
    await trial(s1, W, 'echo b2', 'reject', 'C1 echo after OpenCode restart');
    await trial(s1, W, 'python -c "print(5)"', 'reject', 'C2 python after OpenCode restart');
  }
  require('fs').writeFileSync(`${__dirname}\\ev\\p1-${phase}.json`, JSON.stringify(out, null, 1));
})();

