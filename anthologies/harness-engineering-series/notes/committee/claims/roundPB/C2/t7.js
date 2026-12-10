// B7 + B2 probes on the PRIVATE lab (port 4391, own data/bots dirs).
const fs = require('fs'), path = require('path');
const RUN = 'C:\\Users\\awill\\.kiro\\crew\\scratch\\5987e6df\\c2\\run';
const KEY = fs.readFileSync(path.join(RUN, 'secrets', 'studio-key-4391'), 'utf8').trim();
const B = 'http://127.0.0.1:4391';
const call = async (m, p, body) => { const r = await fetch(B + p, { method: m, headers: { 'x-studio-key': KEY, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; } return { s: r.status, j }; };
const rd = (id) => fs.readFileSync(path.join(RUN, 'bots', id + '.json'), 'utf8');
const bdirs = () => fs.existsSync(path.join(RUN, 'data', 'backup')) ? fs.readdirSync(path.join(RUN, 'data', 'backup')).sort() : [];
const logf = () => { try { return fs.readFileSync(path.join(RUN, 'data', 'backup', 'log.jsonl'), 'utf8').trim().split('\n'); } catch { return []; } };
(async () => {
  console.log('time', new Date().toISOString());
  console.log('backup dirs before', JSON.stringify(bdirs()));
  // B7: save scribe (a lab copy of the real file)
  const pre = rd('scribe');
  let r = await call('PUT', '/api/bots/scribe', { purpose: 'lab edit one' });
  console.log('PUT scribe', r.s); let ds = bdirs().filter((x) => x !== 'log.jsonl'); console.log('backup dirs after save', JSON.stringify(ds));
  const lg = logf(); console.log('log', lg.join(' | '));
  const bk1 = path.join(RUN, 'data', 'backup', ds[ds.length - 1], 'scribe.json');
  console.log('B7 save backup == pre-change bytes?', fs.readFileSync(bk1, 'utf8') === pre);
  const mid = rd('scribe');
  r = await call('DELETE', '/api/bots/scribe'); console.log('DELETE scribe', r.s, JSON.stringify(r.j));
  ds = bdirs().filter((x) => x !== 'log.jsonl'); console.log('backup dirs after delete', JSON.stringify(ds));
  const bk2 = path.join(RUN, 'data', 'backup', ds[ds.length - 1], 'scribe.json');
  console.log('B7 delete backup == pre-delete bytes?', fs.readFileSync(bk2, 'utf8') === mid, 'file gone?', !fs.existsSync(path.join(RUN, 'bots', 'scribe.json')));
  console.log('log', logf().join(' | '));
  // invalid save: must not create backup nor change file
  const n0 = bdirs().length; const pre2 = rd('builder'); r = await call('PUT', '/api/bots/builder', { tools: ['bash'] }); console.log('invalid PUT', r.s, 'backup count unchanged', bdirs().length === n0, 'file unchanged', rd('builder') === pre2);
  // break: ids with test-/zz- prefix get NO backup on save or delete
  await call('POST', '/api/bots', { name: 'Test Pilot', instructions: 'real bot a user named so', tools: ['read_file'] });
  const n1 = bdirs().length; r = await call('PUT', '/api/bots/test-pilot', { purpose: 'changed' }); const n2 = bdirs().length; r = await call('DELETE', '/api/bots/test-pilot'); const n3 = bdirs().length;
  console.log('BREAK test-pilot: backup dirs before save/after save/after delete', n1, n2, n3, JSON.stringify(r.j));
  // break: delete of nonexistent => 404 no backup; save to builder identical content still makes backup
  // B7 whole-content check for builder identical save
  const n4 = bdirs().length; r = await call('PUT', '/api/bots/builder', {}); console.log('no-op PUT builder', r.s, 'new backup dirs', bdirs().length - n4);
  // old-route bypass attempts: PATCH, trailing slash, uppercase id, encoded
  for (const [m, p, body] of [['PATCH', '/api/bots/builder', { tools: ['bash'] }], ['PUT', '/api/bots/builder/', { tools: ['bash'] }], ['PUT', '/api/bots/BUILDER', { purpose: 'upper' }], ['DELETE', '/api/bots/builder%2F..%2Fhabanero', null], ['POST', '/api/bots/', { name: 'Slash', tools: ['bash'] }]]) { const nb = bdirs().length; r = await call(m, p, body); console.log('route', m, p, '->', r.s, JSON.stringify(r.j).slice(0, 100), 'newBackups', bdirs().length - nb); }
  // B2
  r = await call('POST', '/api/bots/builder/try', { instructions: 'UNSAVED EDIT MARKER', name: 'Builder' }); console.log('try POST', r.s, JSON.stringify(r.j));
  const list = await call('GET', '/api/bots'); const ov = await call('GET', '/api/bots/overview');
  console.log('B2 /api/bots has zz-try?', list.j.some((b) => b.id.startsWith('zz-try')), ' overview has?', ov.j.some((b) => b.id.startsWith('zz-try')));
  const byid = await call('GET', '/api/bots/zz-try-builder'); console.log('B2 BREAK GET /api/bots/zz-try-builder ->', byid.s, byid.j.id, byid.j.instructions);
  const det = await call('GET', '/api/bots/zz-try-builder/detail'); console.log('detail', det.s);
  console.log('real builder file unchanged by try?', rd('builder') === pre2, ' scratch file has marker?', /UNSAVED EDIT MARKER/.test(rd('zz-try-builder')));
  r = await call('DELETE', '/api/bots/zz-try-builder/try'); console.log('try DELETE', r.s, 'scratch gone', !fs.existsSync(path.join(RUN, 'bots', 'zz-try-builder.json')));
  // try on unknown id and weird ids
  r = await call('POST', '/api/bots/zz-try-evil/try', { name: 'x', tools: ['read_file'] }); console.log('try zz-try-evil', r.s, JSON.stringify(r.j)); await call('DELETE', '/api/bots/zz-try-evil/try');
  console.log('bots dir now', fs.readdirSync(path.join(RUN, 'bots')).join(','));
})();
