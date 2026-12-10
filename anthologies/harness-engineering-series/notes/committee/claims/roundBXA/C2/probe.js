const path = require('path'), os = require('os'), fs = require('fs');
const S = path.join(__dirname, 'anthologies', 'harness-engineering-series', 'studio');
const sf = require(path.join(S, 'tools', '_safe'));
const rc = require(path.join(S, 'tools', 'run_command'));
// real default root (read-only use), but floors computed as the lab copy's server would: HERE=real studio dir
const ROOT = 'F:\\Programming\\alonzo-anthologies';
const SER = path.join(ROOT, 'anthologies', 'harness-engineering-series');
const HERE = path.join(SER, 'studio');
const SEC = path.join(os.homedir(), '.studio', 'secrets');
const FL = [HERE, path.join(SER, 'harness'), path.join(SER, 'memory'), SEC];
console.log('floors', FL);
console.log('control: before setFloors'); try { sf.safe(ROOT, 'README.md'); console.log('  UNEXPECTED allowed'); } catch (e) { console.log('  refused:', e.message.slice(0, 60)); }
sf.setFloors(FL);
const T = (p) => { try { const r = sf.safe(ROOT, p); console.log('ALLOWED ', JSON.stringify(p), '->', r); } catch (e) { console.log('REFUSED ', JSON.stringify(p), '-', e.message.slice(0, 70)); } };
const SP = 'anthologies/harness-engineering-series/studio';
[SP + '/package.json', SP + '/settings.json', SP + '/data/x', SP + '/data', SP, SP + '/../studio/package.json', SP + '/./package.json',
 SP.toUpperCase() + '/package.json', SP.replace(/\//g, '\\') + '\\package.json', SP + '/package.json.', SP + '/package.json::$DATA', SP + '/PACKAGE~1.JSON', 'ANTHOL~1/HARNES~1/studio/package.json', 'ANTHOL~1/HARNES~1/STUDIO~1/package.json',
 'anthologies/harness-engineering-series/harness/x', 'anthologies/harness-engineering-series/memory/x', '../.studio/secrets/studio-key-4321', '.studio/secrets/x',
 'anthologies/harness-engineering-series/notes/committee/claims/x', 'README.md', 'anthologies/harness-engineering-series/package.json', 'anthologies/harness-engineering-series/studio-notes', 'anthologies/harness-engineering-series/studiox/a'
].forEach(T);
// run_command bypasses
console.log('--- run_command.check (root=default)');
for (const c of ['Get-Content anthologies/harness-engineering-series/studio/package.json', 'Get-Content anthologies\\harness-engineering-series\\STUDIO\\package.json',
  'Get-Content (Join-Path anthologies/harness-engineering-series "stu"+"dio/package.json")', 'gc anthologies/harness-engineering-series/stud*/package.json', 'gc anthologies/harness-engineering-series/stud?o/package.json',
  'cd anthologies/harness-engineering-series; gc ./stu*/settings.json', 'Get-ChildItem -Recurse -Filter package.json anthologies/harness-engineering-series | gc', 'Get-Content README.md'])
  console.log(rc.check(c, ROOT) ? 'DENIED  ' : 'ALLOWED ', c, '|', rc.check(c, ROOT) || '');
