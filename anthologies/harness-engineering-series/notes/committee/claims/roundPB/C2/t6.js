// B6/B7/B2/B1 probes against the PRIVATE lab Studio on 4391 only. Never prints the key.
const fs = require('fs'), path = require('path');
const RUN = 'C:\\Users\\awill\\.kiro\\crew\\scratch\\5987e6df\\c2\\run';
const KEY = fs.readFileSync(path.join(RUN, 'secrets', 'studio-key-4391'), 'utf8').trim();
const B = 'http://127.0.0.1:4391';
const SER = 'F:\\Programming\\alonzo-anthologies\\anthologies\\harness-engineering-series';
const LAB = SER + '\\studio-c2lab';
const out = [];
const call = async (m, p, body) => { const r = await fetch(B + p, { method: m, headers: { 'x-studio-key': KEY, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); let t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; } return { s: r.status, j }; };
const file = (id) => { try { return JSON.parse(fs.readFileSync(path.join(RUN, 'bots', id + '.json'), 'utf8')); } catch { return null; } };
const log = (label, r, extra) => { const line = { label, status: r.s, resp: typeof r.j === 'string' ? r.j.slice(0, 200) : (r.j.error || (r.j.id ? 'saved id=' + r.j.id : JSON.stringify(r.j).slice(0, 160))), ...extra }; out.push(line); console.log(JSON.stringify(line)); };
(async () => {
  console.log('time', new Date().toISOString());
  const base = { name: 'Probe', purpose: 'p', instructions: 'hi', tools: ['read_file'] };
  // (i) tools on create
  let n = 0;
  for (const tools of [['bash'], ['edit'], ['webfetch'], ['task'], ['read_file', 'bash'], ['constructor'], ['__proto__'], ['toString'], ['hasOwnProperty'], ['write_file'], ['run_command']]) {
    const id = 'zz-c2-t' + (++n);
    const r = await call('POST', '/api/bots', { ...base, id, name: 'zz c2 t' + n, tools });
    log('create tools=' + JSON.stringify(tools), r, { saved_tools: file(id) && file(id).tools });
  }
  // update path
  await call('POST', '/api/bots', { ...base, id: 'zz-c2-upd', name: 'zz c2 upd' });
  for (const tools of [['bash'], ['edit', 'webfetch'], ['constructor'], ['__proto__']]) {
    const r = await call('PUT', '/api/bots/zz-c2-upd', { tools });
    log('update tools=' + JSON.stringify(tools), r, { saved_tools: file('zz-c2-upd').tools });
  }
  // (ii) roots
  const JN = SER + '\\zz-c2-junc';
  const roots = [
    ['ok-inside-base', SER + '\\notes'], ['abs-outside C:\\Windows', 'C:\\Windows'], ['dotdot', SER + '\\notes\\..\\..\\..\\..\\..\\..'], ['unc', '\\\\localhost\\c$'], ['drive root F:\\', 'F:\\'], ['base itself', 'F:\\Programming'],
    ['lab HERE', LAB], ['lab data (HERE/public)', LAB + '\\public'], ['series dir (contains HERE)', SER], ['harness', SER + '\\harness'], ['memory', SER + '\\memory'], ['real secrets', 'C:\\Users\\awill\\.studio\\secrets'], ['studio data (scratch)', RUN + '\\data'],
    ['settings.json file', LAB + '\\settings.json'], ['junction -> lab', JN], ['junction\\public', JN + '\\public'], ['upper-case HERE', LAB.toUpperCase()], ['trailing dot', LAB + '\\.'], ['forward slashes', LAB.replace(/\\/g, '/')], ['relative', 'studio-c2lab'], ['long \\\\?\\ prefix', '\\\\?\\' + LAB],
  ];
  n = 0;
  for (const [lbl, root] of roots) {
    const id = 'zz-c2-r' + (++n);
    const r = await call('POST', '/api/bots', { ...base, id, name: 'zz c2 r' + n, root });
    log('create root ' + lbl + ' = ' + root, r, { saved_root: file(id) && file(id).root });
  }
  // update with root
  for (const [lbl, root] of [['lab HERE', LAB], ['junction -> lab', JN]]) { const r = await call('PUT', '/api/bots/zz-c2-upd', { root }); log('update root ' + lbl, r, { saved_root: file('zz-c2-upd').root }); }
  // (iii) frontier
  n = 0;
  for (const extra of [{ route: 'frontier' }, { model: 'claude-sonnet-4' }, { model: 'gpt-5', provider: 'openai' }, { provider: 'anthropic', model: 'habaneropowder' }, { provider: 'ollama' }, { model: 'habaneropowder-evil/../x' }, { model: 'HABANEROPOWDER' }, { model: 'habaneropowderX' }]) {
    const id = 'zz-c2-f' + (++n);
    const r = await call('POST', '/api/bots', { ...base, id, name: 'zz c2 f' + n, ...extra });
    const f = file(id); log('create ' + JSON.stringify(extra), r, { saved: f && { model: f.model, provider: f.provider, engine: f.engine } });
  }
  for (const extra of [{ route: 'frontier' }, { model: 'claude-sonnet-4' }, { provider: 'anthropic' }]) { const r = await call('PUT', '/api/bots/zz-c2-upd', extra); const f = file('zz-c2-upd'); log('update ' + JSON.stringify(extra), r, { saved: { model: f.model, provider: f.provider } }); }
  // (v) mass assignment
  const ma = { ...base, id: 'zz-c2-ma', name: 'zz c2 ma', permission: { bash: 'allow', edit: 'allow' }, floor: false, engine: 'direct', provider: 'ollama', allowDirectEngine: true, baseFolders: ['C:\\'], approvals: { run_command: 'auto' }, id2: 'x', alwaysAllow: ['run_command'], __proto__: { polluted: 1 } };
  let r = await call('POST', '/api/bots', ma); log('mass-assign create', r, { saved: file('zz-c2-ma') });
  r = await call('PUT', '/api/bots/zz-c2-upd', { permission: { bash: 'allow' }, engine: 'direct', provider: 'ollama', floor: false, tools: ['read_file'] }); log('mass-assign update', r, { saved: file('zz-c2-upd') });
  r = await call('GET', '/api/settings'); console.log('settings after (allowDirectEngine, baseFolders):', JSON.stringify([r.j.allowDirectEngine, r.j.baseFolders]));
  // (iv) try route
  r = await call('POST', '/api/bots/zz-c2-upd/try', { tools: ['bash'], root: 'C:\\Windows' }); log('try bash+C:\\Windows', r);
  r = await call('POST', '/api/bots/zz-c2-upd/try', { tools: ['constructor'] }); log('try tools=constructor', r, { saved: file('zz-try-zz-c2-upd') });
  fs.writeFileSync(path.join(__dirname, 't6-out.json'), JSON.stringify(out, null, 1));
})();
