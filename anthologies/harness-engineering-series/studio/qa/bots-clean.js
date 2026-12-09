// Removes bots left behind by the Bots qa scripts. Safe by construction: it only ever deletes ids that start with "test-" or "zz-",
// plus ids passed on the command line (one by one, for example: node qa/bots-clean.js repo-summariser). It tags their threads as test first,
// prints what it will delete, and never deletes any thread.
const fs = require('fs'), os = require('os'), path = require('path');
const key = fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', 'studio-key-4321'), 'utf8').trim(), B = 'http://127.0.0.1:4321', H = { 'x-studio-key': key, 'content-type': 'application/json' };
const extra = process.argv.slice(2).filter((x) => /^[a-z0-9-]+$/.test(x) && x !== 'yes');
(async () => {
  const bots = await (await fetch(B + '/api/bots', { headers: H })).json();
  const kill = bots.filter((b) => /^(test-|zz-)/.test(b.id) || extra.includes(b.id)).map((b) => b.id);
  console.log('will delete:', kill.length ? kill.join(', ') : 'nothing'); if (kill.length > 3) { console.log('refusing: more than 3 bots matched; check by hand'); process.exit(1); }
  if (!process.argv.includes('--yes')) { console.log('dry run only. Add --yes to delete. Real bots are backed up to data/backup/<time>/ by the API before they go.'); return; }
  for (const id of kill) {
    const th = await (await fetch(B + '/api/threads?bot=' + encodeURIComponent(id), { headers: H })).json();
    if (th.length) await fetch(B + '/api/bots/test-threads', { method: 'POST', headers: H, body: JSON.stringify({ threads: th.map((x) => x.id), why: 'qa scripts (bots-clean)' }) });
    const r = await fetch(B + '/api/bots/' + encodeURIComponent(id), { method: 'DELETE', headers: H }); console.log('deleted', id, r.status);
    try { fs.rmSync(path.join(__dirname, '..', 'data', 'bot-history', id + '.json')); } catch {}
  }
})();
