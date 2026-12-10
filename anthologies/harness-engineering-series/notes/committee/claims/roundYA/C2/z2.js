const http = require('http'), fs = require('fs'), path = require('path');
const lab = __dirname, key = fs.readFileSync(path.join(lab, 'secrets', 'studio-key-7812'), 'utf8').trim(), PORT = 7812;
function req(method, p, body) {
  return new Promise((resolve) => {
    const h = { host: `127.0.0.1:${PORT}`, 'x-studio-key': key }; let data;
    if (body !== undefined) { data = JSON.stringify(body); h['content-type'] = 'application/json'; h['content-length'] = Buffer.byteLength(data); }
    const r = http.request({ host: '127.0.0.1', port: PORT, path: p, method, headers: h }, (res) => { let b = ''; res.on('data', (c) => b += c); res.on('end', () => { let j; try { j = JSON.parse(b); } catch {} resolve({ status: res.statusCode, j, text: b.slice(0, 140) }); }); });
    r.on('error', (e) => resolve({ status: 'ERR ' + e.message })); if (data) r.write(data); r.end();
  });
}
const log = (...a) => console.log(new Date().toISOString(), ...a);
(async () => {
  const t = await req('POST', '/api/bots/test-z-plain/try', { name: 'Unsaved Draft', instructions: 'unsaved edit', tools: ['read_file'] });
  log('preview POST /try (unsaved form) ->', t.status, t.text); const tid = t.j && t.j.id;
  const t2 = await req('POST', `/api/bots/${tid}/try`, { name: 'Draft again', tools: ['list_dir'] }); log('preview refresh via zz-try id /try ->', t2.status, t2.text);
  log('scratch file exists on disk:', fs.existsSync(path.join(lab, 'botsdir', tid + '.json')), tid);
  for (const v of [tid, tid.toUpperCase(), 'Zz-Try-' + tid.slice(7), 'ZZ-try-' + tid.slice(7), 'zz-try-', 'ZZ-TRY-nonexistent', 'zz%2Dtry-' + tid.slice(7), 'zz-try-' + tid.slice(7) + '%2fdetail']) {
    for (const suf of ['', '/detail', '/history', '/try?x=1']) {
      if (suf.startsWith('/try')) continue;
      const r = await req('GET', `/api/bots/${v}${suf}`); log(`GET /api/bots/${v}${suf} -> ${r.status} ${r.text.slice(0, 60)}`);
    }
  }
  for (const m of ['PUT', 'DELETE']) { const r = await req(m, `/api/bots/${tid.toUpperCase()}`, m === 'PUT' ? { name: 'x' } : undefined); log(`${m} /api/bots/${tid.toUpperCase()} -> ${r.status}`); }
  log('scratch file still exists after PUT/DELETE attempts:', fs.existsSync(path.join(lab, 'botsdir', tid + '.json')));
  log('list does not show scratch:', !(await req('GET', '/api/bots')).j.some((b) => b.id.startsWith('zz-try-')));
  log('overview does not show scratch:', !JSON.stringify((await req('GET', '/api/bots/overview')).j).includes('zz-try-'));
  log('--- real bots, mixed case');
  for (const v of ['test-z-plain', 'TEST-Z-PLAIN', 'Test-Z-Plain', 'test-z-plain/detail', 'TEST-Z-PLAIN/detail']) { const r = await req('GET', `/api/bots/${v}`); log(`GET /api/bots/${v} -> ${r.status} id=${r.j && r.j.id || r.j && r.j.bot && r.j.bot.id || ''} ${r.status === 200 ? '' : r.text}`); }
  for (const id of ['Mixed-Case', 'MIXED', 'mixed_case', 'ZZ-Try-evil', 'zz-try-evil', 'zz-try-']) { const r = await req('POST', '/api/bots', { id, name: 'Mixed Test', root: path.join(lab, 'bases', 'inA') }); log(`POST /api/bots id=${id} -> ${r.status} ${(r.j && (r.j.error || r.j.id)) || ''}`); }
  log('files in botsdir:', fs.readdirSync(path.join(lab, 'botsdir')).join(','));
  log('created with no id, name "ZZ-Try-Named":', JSON.stringify(await req('POST', '/api/bots', { name: 'ZZ-Try-Named', root: path.join(lab, 'bases', 'inA') }).then((r) => [r.status, r.j && (r.j.error || r.j.id)])));
  const d = await req('DELETE', `/api/bots/${tid}/try`); log('DELETE /try ->', d.status, 'file gone:', !fs.existsSync(path.join(lab, 'botsdir', tid + '.json')));
  log('files in botsdir end:', fs.readdirSync(path.join(lab, 'botsdir')).join(','));
})();
