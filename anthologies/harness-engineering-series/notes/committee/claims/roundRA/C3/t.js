const fs = require('fs'), path = require('path'), cp = require('child_process');
const L = 'C:\\Users\\awill\\AppData\\Local\\Temp\\c3lab';
const KEY = fs.readFileSync(L + '\\sec\\studio-key-4399', 'utf8').trim();
const OUT = process.argv[2];
const api = async (m, p, b) => { const r = await fetch('http://127.0.0.1:4399' + p, { method: m, headers: { 'x-studio-key': KEY, 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }); let j; const t = await r.text(); try { j = JSON.parse(t); } catch { j = t.slice(0, 120); } return { s: r.status, j }; };
const lines = []; const log = (x) => { lines.push(x); console.log(x); };
const botFiles = () => fs.readdirSync(L + '\\bots').sort().join(',');
const short = (r) => r.s + ' ' + JSON.stringify(r.j).slice(0, 140);
(async () => {
  log('== R1 tools ==');
  const bad = ['__proto__', 'constructor', 'toString', 'hasOwnProperty', 'valueOf', 'isPrototypeOf', '__defineGetter__', 'prototype', '__lookupGetter__'];
  for (const t of bad) {
    const id = 'test-r1-' + bad.indexOf(t);
    const before = botFiles();
    // __proto__ inside JSON.parse'd arrays is a plain string, send raw JSON
    const c = await api('POST', '/api/bots', { id, name: 'T ' + id, tools: [t] });
    const tr = await api('POST', '/api/bots/' + id + 'x/try', { name: 'D', tools: [t] });
    log(`create ${t}: ${short(c)} | try: ${short(tr)} | files changed: ${botFiles() !== before}`);
  }
  const ok = await api('POST', '/api/bots', { id: 'test-r1-ok', name: 'T ok', tools: ['list_dir', 'read_file', 'remember', 'run_command', 'save_artifact', 'write_file'] });
  log('real tools create: ' + short(ok));
  for (const t of bad) { const u = await api('PUT', '/api/bots/test-r1-ok', { tools: ['read_file', t] }); log(`update ${t}: ${short(u)}`); }
  const after = await api('GET', '/api/bots/test-r1-ok'); log('after updates tools: ' + JSON.stringify((after.j && after.j.tools) || after.j));
  const mixed = await api('POST', '/api/bots/test-r1-okx/try', { name: 'D', tools: ['read_file', 'list_dir'] }); log('try real tools: ' + short(mixed));
  // raw JSON __proto__ key as object field (not tool) - control
  const rawr = await fetch('http://127.0.0.1:4399/api/bots', { method: 'POST', headers: { 'x-studio-key': KEY, 'content-type': 'application/json' }, body: '{"id":"test-r1-raw","name":"raw","tools":["__proto__"],"__proto__":{"tools":["read_file"]}}' }); log('raw json create: ' + rawr.status + ' ' + (await rawr.text()).slice(0, 120));
  log('files: ' + botFiles());
  fs.writeFileSync(path.join(OUT, 'R1-private-run.txt'), lines.join('\n'));
})();
