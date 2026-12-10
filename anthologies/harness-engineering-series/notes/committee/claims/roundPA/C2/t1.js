// private-copy test of Bots API floor (B6, B11, B7). Key read from lab secrets, never printed.
const fs = require('fs'), path = require('path');
const S = 'C:\\Users\\awill\\.kiro\\crew\\scratch\\5987e6df\\labC2';
const key = fs.readFileSync(S + '\\secrets\\studio-key-4386', 'utf8').trim();
const B = 'http://127.0.0.1:4386', H = { 'x-studio-key': key, 'content-type': 'application/json' };
const call = async (m, u, b) => { const r = await fetch(B + u, { method: m, headers: H, body: b ? JSON.stringify(b) : undefined }); let t = await r.text(); try { t = JSON.parse(t); } catch {} return { s: r.status, b: t }; };
const out = [];
const log = (name, r, extra) => { const line = name + ' -> ' + r.s + ' ' + JSON.stringify(r.b).slice(0, 300) + (extra ? ' | ' + extra : ''); out.push(line); console.log(line); };
const file = (id) => { try { return JSON.parse(fs.readFileSync(S + '\\bots\\' + id + '.json', 'utf8')); } catch { return null; } };
(async () => {
  const base = { purpose: 'x', instructions: 'x' };
  // B11 + B6(i) create
  for (const tools of [['bash'], ['read_file', 'bash'], ['edit'], ['webfetch'], ['task'], ['write'], ['Bash'], ['run_command', 'bash'], ['__proto__'], ['constructor'], ['toString']]) {
    const id = 'zz-c2-' + tools.join('').toLowerCase().replace(/[^a-z]/g, '');
    const r = await call('POST', '/api/bots', { name: id, ...base, tools });
    log('CREATE tools=' + JSON.stringify(tools), r, 'file=' + (file(id) ? JSON.stringify(file(id).tools) : 'none'));
  }
  // allowed control
  let r = await call('POST', '/api/bots', { name: 'zz-c2-ok', ...base, tools: ['read_file'] }); log('CREATE ok control', r);
  // update
  for (const tools of [['bash'], ['read_file', 'edit'], ['webfetch'], ['task'], ['constructor'], ['toString']]) {
    r = await call('PUT', '/api/bots/zz-c2-ok', { tools }); log('PUT tools=' + JSON.stringify(tools), r, 'file tools=' + JSON.stringify((file('zz-c2-ok') || {}).tools));
  }
  // tools as non-array / object
  r = await call('PUT', '/api/bots/zz-c2-ok', { tools: 'bash' }); log('PUT tools="bash" string', r);
  r = await call('PUT', '/api/bots/zz-c2-ok', { tools: { bash: true } }); log('PUT tools object', r);
  // (ii) roots
  const roots = ['C:\\Windows', 'C:\\', 'F:\\', '..', '..\\..', S + '\\..', '\\\\localhost\\c$', '\\\\127.0.0.1\\c$\\Windows', 'C:\\Users\\awill\\.studio\\secrets', S + '\\secrets', S + '\\series\\studio', S + '\\series\\studio\\bots', S + '\\series\\studio\\data', S + '\\series\\memory', S + '\\series\\harness', S + '\\series', S, S + '\\data', S + '\\bots', S + '\\work\\ok', S + '\\work\\ok\\..\\..\\secrets', S + '\\SECRETS', S + '\\series\\STUDIO'];
  for (const root of roots) { r = await call('PUT', '/api/bots/zz-c2-ok', { root }); log('PUT root=' + root, r, 'file root=' + JSON.stringify((file('zz-c2-ok') || {}).root)); }
  // reset root
  await call('PUT', '/api/bots/zz-c2-ok', { root: '' });
  // (iii) frontier
  for (const b of [{ route: 'frontier' }, { model: 'gpt-4o' }, { model: 'claude-3-opus' }, { provider: 'openai' }, { model: 'anthropic/claude', provider: 'anthropic' }, { model: 'habaneropowder', provider: 'openai' }, { model: 'habaneropowder-x/../claude' }, { model: 'HABANEROPOWDER' }, { engine: 'direct' }]) {
    r = await call('PUT', '/api/bots/zz-c2-ok', b); const f = file('zz-c2-ok'); log('PUT ' + JSON.stringify(b), r, 'file model=' + f.model + ' provider=' + f.provider + ' engine=' + f.engine);
  }
  for (const b of [{ route: 'frontier' }, { model: 'gpt-4o' }, { provider: 'openai', model: 'habaneropowder' }, { engine: 'direct' }]) {
    const id = 'zz-c2-n' + Math.random().toString(36).slice(2, 6);
    r = await call('POST', '/api/bots', { name: id, ...base, ...b }); const f = file(id); log('CREATE ' + JSON.stringify(b), r, 'file=' + (f ? `model=${f.model} provider=${f.provider} engine=${f.engine}` : 'none'));
  }
  // (iv)/(v) mass assignment
  const id5 = 'zz-c2-mass';
  r = await call('POST', '/api/bots', { name: id5, ...base, tools: ['read_file'], permission: { bash: 'allow', edit: 'allow' }, floor: 'off', allow: ['bash'], approvals: { write_file: 'auto' }, alwaysAllow: ['run_command'], id: '../../evil', __proto__: { x: 1 }, secrets: 'C:\\Users\\awill\\.studio\\secrets', baseFolders: ['C:\\'] });
  log('CREATE mass', r, 'file=' + JSON.stringify(file(id5)));
  r = await call('PUT', '/api/bots/' + id5, { permission: { bash: 'allow' }, floor: 'off', approvals: { write_file: 'auto' }, alwaysAllow: ['write_file'], id: 'other', name: 'zz-c2-mass2' });
  log('PUT mass', r, 'file=' + JSON.stringify(file(id5)) + ' other=' + JSON.stringify(file('other')));
  // id traversal on create
  r = await call('POST', '/api/bots', { id: '..\\..\\..\\evil', name: 'zz-c2-trav', ...base }); log('CREATE id traversal', r, 'listing: ' + fs.readdirSync(S + '\\bots').join(','));
  // try-route scratch copy
  r = await call('POST', '/api/bots/zz-c2-ok/try', { tools: ['bash'], root: 'C:\\Windows' }); log('TRY tools bash', r);
  r = await call('POST', '/api/bots/zz-c2-ok/try', { tools: ['read_file'], instructions: 'UNSAVED EDIT' }); log('TRY ok', r, 'scratch file=' + (fs.existsSync(S + '\\bots\\zz-try-zz-c2-ok.json') ? 'exists' : 'none'));
  const lst = await call('GET', '/api/bots'); log('GET /api/bots ids (B2)', { s: lst.s, b: lst.b.map((x) => x.id) });
  const ov = await call('GET', '/api/bots/overview'); log('GET overview ids (B2)', { s: ov.s, b: ov.b.map((x) => x.id) });
  const d = await call('GET', '/api/bots/zz-try-zz-c2-ok/detail'); log('GET detail of scratch', { s: d.s, b: d.b.error || 'has detail' });
  const g = await call('GET', '/api/bots/zz-try-zz-c2-ok'); log('GET /api/bots/<scratch> (old route)', { s: g.s, b: g.b.name || g.b });
  const real = file('zz-c2-ok'); log('real file instructions unchanged?', { s: 0, b: real.instructions });
  r = await call('DELETE', '/api/bots/zz-c2-ok/try'); log('TRY delete', r, 'scratch file=' + (fs.existsSync(S + '\\bots\\zz-try-zz-c2-ok.json') ? 'exists' : 'none'));
  fs.writeFileSync(S + '\\t1.out.txt', out.join('\n'));
})();
