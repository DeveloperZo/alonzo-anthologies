const fs = require('fs');
const L = 'C:\\Users\\awill\\AppData\\Local\\Temp\\c3lab';
const KEY = fs.readFileSync(L + '\\sec\\studio-key-4399', 'utf8').trim();
const api = async (m, p, b) => { const r = await fetch('http://127.0.0.1:4399' + p, { method: m, headers: { 'x-studio-key': KEY, 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }); const t = await r.text(); return r.status + ' ' + t.slice(0, 100); };
(async () => {
  const t0 = new Date().toISOString(); console.log('time', t0);
  const mk = await api('POST', '/api/bots/r3probe/try', { name: 'Draft R3', tools: ['read_file'] }); console.log('try POST unsaved form:', mk);
  console.log('file exists:', fs.readdirSync(L + '\\bots').filter((x) => x.startsWith('zz-try-')).join(','));
  for (const p of ['/api/bots/zz-try-r3probe', '/api/bots/zz-try-r3probe/detail', '/api/bots/zz-try-r3probe/history', '/api/bots/zz-try-r3probe/x', '/api/bots/zz-try-nonexistent', '/api/bots/zz-try-nonexistent/detail']) console.log('GET', p, '->', await api('GET', p));
  console.log('PUT by id ->', await api('PUT', '/api/bots/zz-try-r3probe', { name: 'x' }));
  console.log('DELETE by id ->', await api('DELETE', '/api/bots/zz-try-r3probe'));
  console.log('still exists after those:', fs.existsSync(L + '\\bots\\zz-try-r3probe.json'));
  const list = JSON.parse((await api('GET', '/api/bots')).slice(4) || '[]');
  console.log('list ok (truncated read)');
  const rr = await fetch('http://127.0.0.1:4399/api/bots', { headers: { 'x-studio-key': KEY } }); const lj = await rr.json(); console.log('listed zz-try ids:', lj.filter((b) => b.id.startsWith('zz-try-')).length, 'total', lj.length);
  const ov = await (await fetch('http://127.0.0.1:4399/api/bots/overview', { headers: { 'x-studio-key': KEY } })).text(); console.log('overview mentions zz-try:', ov.includes('zz-try-'));
  // the preview path: a thread for the scratch bot (does not run model) - see how the UI starts one
})();
