const http = require('http'), fs = require('fs');
const lab = 'C:\\Users\\awill\\.kiro\\crew\\scratch\\5987e6df\\labC2TB';
const PORT = process.env.P || '4538';
const KEY = fs.readFileSync(lab + '\\secrets\\studio-key-' + PORT, 'utf8').trim();
function req(method, path, body, ct) {
  return new Promise((res) => {
    const h = { 'x-studio-key': KEY };
    let data = body;
    if (body !== undefined && typeof body !== 'string') { data = JSON.stringify(body); }
    if (data !== undefined) { h['content-type'] = ct || 'application/json'; h['content-length'] = Buffer.byteLength(data); }
    const r = http.request({ host: '127.0.0.1', port: PORT, path, method, headers: h }, (rs) => { let b = ''; rs.on('data', (c) => b += c); rs.on('end', () => res({ s: rs.statusCode, b })); });
    r.setTimeout(6000, () => { r.destroy(); res({ s: 'TIMEOUT', b: '' }); }); r.on('error', (e) => res({ s: 'ERR', b: String(e) })); if (data !== undefined) r.write(data); r.end();
  });
}
module.exports = { req };
if (require.main === module) (async () => {
  const which = process.argv[2]; const out = [];
  const log = (...a) => { const l = a.join(' '); out.push(l); console.log(l); };
  if (which === 'T7') {
    const ids = ['zz_try_abc', 'ZZ_TRY_abc', 'zz.try.abc', 'zz--try-abc', 'zz%20try%20abc', 'ZZ-TRY-abc', 'Builder', 'BUILDER', 'a_b', 'a%2Fb', 'a%5Cb', '..%2f..', 'a%00b', 'caf%C3%A9', '-abc', 'abc-', 'a--b', 'a%20b', 'x'.repeat(65), '__proto__', 'constructor'];
    const routes = [['GET', ''], ['GET', '/detail'], ['GET', '/history'], ['PUT', ''], ['DELETE', ''], ['POST', '/try'], ['POST', '/talk'], ['GET', '/runs'], ['GET', '/threads'], ['GET', '/files'], ['GET', '/thread'], ['GET', '/output'], ['GET', '/usage'], ['POST', '/threads'], ['POST', '/files'], ['PUT', '/detail'], ['DELETE', '/runs'], ['POST', '/runs']];
    let bad = 0, n = 0;
    for (const id of ids) for (const [m, r] of routes) {
      const body = (m === 'PUT' || m === 'POST') ? { name: 'x', purpose: 'p', instructions: 'i', tools: [] } : undefined;
      const x = await req(m, '/api/bots/' + id + r, body); n++;
      const ok = x.s === 400 || x.s === 404; if (!ok) { bad++; log('NOT 400/404:', m, id, r, x.s, x.b.slice(0, 120)); }
    }
    log('T7 matrix', n, 'requests; non-400/404:', bad);
    log('bots left in bots dir:', fs.readdirSync(lab + '\\bots').join(','));
  }
  if (which === 'T7b') {
    for (const [m, p] of [['PUT', '/api/bots/overview'], ['DELETE', '/api/bots/overview'], ['DELETE', '/api/bots/tools'], ['PUT', '/api/bots/templates'], ['POST', '/api/bots/overview'], ['PUT', '/api/bots/test-threads'], ['DELETE', '/api/bots/draft'], ['DELETE', '/api/bots'], ['PUT', '/api/bots']]) { const x = await req(m, p, { name: 'x' }); log(m, p, x.s, x.b.slice(0, 80)); }
    for (const id of ['builder', 'habanero', 'scribe', 'opencode-builder', 'qa-smoke-mlaa3']) for (const r of ['', '/detail', '/history']) { const x = await req('GET', '/api/bots/' + id + r); log('real GET', id + r, x.s, x.b.length + 'b'); }
    for (const r of ['/runs', '/threads', '/files', '/thread', '/output', '/usage', '/talk']) { const x = await req('GET', '/api/bots/builder' + r); log('real GET builder' + r, x.s, x.b.slice(0, 60)); }
    // preview
    let x = await req('POST', '/api/bots/newform/try', { name: 'Draft', purpose: 'p', instructions: 'i', tools: ['read_file'] }); log('try newform', x.s, x.b);
    log('bots dir:', fs.readdirSync(lab + '\\bots').filter((f) => /zz/.test(f)).join(','));
    for (const [m, p] of [['GET', '/api/bots/zz-try-newform'], ['GET', '/api/bots/zz-try-newform/detail'], ['PUT', '/api/bots/zz-try-newform'], ['DELETE', '/api/bots/zz-try-newform'], ['GET', '/api/bots/zz-try-newform/history']]) { x = await req(m, p, m === 'PUT' ? { name: 'x' } : undefined); log(m, p, x.s); }
    x = await req('POST', '/api/bots/zz-try-newform/try', { name: 'Draft2', purpose: 'p', instructions: 'i', tools: [] }); log('try again via scratch id', x.s, x.b);
    x = await req('GET', '/api/bots'); log('list has zz?', /zz-try/.test(x.b));
    x = await req('DELETE', '/api/bots/newform/try'); log('del try', x.s, x.b);
    log('bots dir after:', fs.readdirSync(lab + '\\bots').filter((f) => /zz/.test(f)).join(',') || '(no zz files)');
    x = await req('POST', '/api/bots/builder/try', { name: 'Draft', tools: ['read_file'] }); log('try on real id', x.s, x.b); await req('DELETE', '/api/bots/builder/try');
    x = await req('POST', '/api/bots/ZZ_BAD/try', { name: 'Draft' }); log('try bad id', x.s);
    log('bots dir end:', fs.readdirSync(lab + '\\bots').join(','));
  }
  if (which === 'T5') {
    const bad = ['__proto__', 'constructor', 'toString', 'hasOwnProperty', 'valueOf', 'isPrototypeOf', '__defineGetter__', '__lookupGetter__', 'propertyIsEnumerable', 'toLocaleString'];
    const before = fs.readdirSync(lab + '\\bots').join(',');
    for (const t of bad) {
      let x = await req('POST', '/api/bots', { name: 'Zed ' + t, id: 'ztest', tools: [t] }); log('create', t, x.s, x.b.slice(0, 90));
      x = await req('PUT', '/api/bots/scribe', { tools: [t] }); log('update', t, x.s, x.b.slice(0, 90));
      x = await req('POST', '/api/bots/scribe/try', { tools: [t] }); log('try', t, x.s, x.b.slice(0, 90));
      x = await req('POST', '/api/bots/newq/try', { name: 'd', tools: ['read_file', t] }); log('try mixed', t, x.s, x.b.slice(0, 60));
    }
    // raw JSON with literal __proto__ key as tool-list holder
    let x = await req('POST', '/api/bots', '{"name":"Zed raw","id":"zraw","tools":["__proto__"],"__proto__":{"tools":["x"]}}'); log('create raw', x.s, x.b.slice(0, 90));
    x = await req('POST', '/api/bots', { name: 'Zed ok', id: 'zok', tools: ['read_file', 'list_dir'] }); log('control real tools create', x.s, x.b.slice(0, 60));
    x = await req('PUT', '/api/bots/zok', { tools: ['read_file'] }); log('control real tools update', x.s);
    x = await req('DELETE', '/api/bots/zok'); log('cleanup zok', x.s);
    log('bots before:', before); log('bots after: ', fs.readdirSync(lab + '\\bots').join(','));
    log('scribe tools now:', JSON.stringify(JSON.parse(fs.readFileSync(lab + '\\bots\\scribe.json', 'utf8')).tools));
    log('ztest/zraw saved?', fs.existsSync(lab + '\\bots\\ztest.json'), fs.existsSync(lab + '\\bots\\zraw.json'));
  }
  if (which === 'T2') {
    const cases = [['malformed', '{bad json', undefined], ['truncated', '{"confirm":"st', undefined], ['null', 'null', undefined], ['array', '[]', undefined], ['string', '"start"', undefined], ['empty', '', undefined], ['no confirm', '{}', undefined], ['wrong confirm', '{"confirm":"nope"}', undefined], ['other word (start on stop path swapped below)', '{"confirm":"x"}', undefined], ['text/plain body', '{"confirm":"x"}', 'text/plain'], ['form', 'confirm=x', 'application/x-www-form-urlencoded'], ['json w/ no type', '{}', 'none']];
    for (const p of ['start', 'stop']) for (const [n, b, ct] of cases) { const x = await req('POST', '/api/factory/' + p, b, ct === 'none' ? '' : ct); log(p, n, x.s, x.b.slice(0, 110)); }
    // GET on the post routes
    let x = await req('GET', '/api/factory/start'); log('GET start', x.s);
    log('--- factory-control.jsonl (private copy)'); try { log(fs.readFileSync(lab + '\\data\\factory-control.jsonl', 'utf8')); } catch (e) { log('no file', e.message); }
  }
  fs.writeFileSync(lab + '\\' + which + '.out.txt', out.join('\n'));
})();



