// GET-only helper: node get.js <path> [outfile]. Reads the Studio key from the secrets file, never prints it.
const fs = require('fs'), os = require('os'), path = require('path');
const key = fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', 'studio-key-4321'), 'utf8').trim();
(async () => {
  const p = process.argv[2];
  const r = await fetch('http://127.0.0.1:4321' + p, { method: 'GET', headers: { cookie: 'studio_k=' + key } });
  const t = await r.text();
  if (process.argv[3]) fs.writeFileSync(process.argv[3], t);
  console.log(new Date().toISOString(), r.status, p, 'bytes=' + t.length, process.argv[3] ? '' : t.slice(0, 300));
})().catch((e) => console.log('ERR', e.message));
