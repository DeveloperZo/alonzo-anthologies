// node tests/runmodel.test.js : the RunModel reducer against recorded real runs (direct and OpenCode engines).
const assert = require('assert'), fs = require('fs'), path = require('path');
const { deriveRun, describe } = require('../public/runmodel.js');
const T = (id) => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', id + '.json'), 'utf8')).messages;
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

const direct = deriveRun(T('run-direct-write'));            // builder, direct engine
ok(direct.steps.length === 1 && direct.steps[0].d.verb === 'Created' && direct.steps[0].d.target === 'hello.txt', 'direct write sentence');
ok(direct.steps[0].d.out === '17 B', 'bytes outcome, no hash');
ok(direct.changes.length === 1 && direct.changes[0].path === 'hello.txt', 'change list');
ok(direct.state === 'finished' && direct.turns.length === 2, 'state + turns');

const oc = deriveRun(T('run-opencode-write'));               // OC Builder, OpenCode engine
ok(oc.steps[0].d.kind === 'write' && oc.steps[0].d.target === 'oc.txt', 'opencode write uses filePath');
ok(oc.models[0] === 'habaneropowder-64k', 'model recorded');

const art = deriveRun(T('run-direct-artifact'));
ok(art.steps[0].d.artifact && art.steps[0].d.artifact.id === 'hello-card-98e6' && art.steps[0].d.out === 'v1', 'artifact step');

ok(describe('run_command', { command: 'npm test' }, { ok: true, exit: 0, output: 'Tests: 12 passed, 0 failed' }).out === '12 passed, 0 failed', 'test counts');
ok(describe('run_command', { command: 'rm -rf x' }, { ok: false, denied: true, error: 'blocked' }).out === 'rejected', 'denied');
const reads = deriveRun([{ role: 'user', content: 'x' }, { role: 'assistant', content: '', tool_calls: ['a', 'b', 'c'].map((p) => ({ function: { name: 'read_file', arguments: { path: p } } })) },
  ...['a', 'b', 'c'].map(() => ({ role: 'tool', tool_name: 'read_file', content: '{"ok":true,"content":"1\\n2"}' })), { role: 'assistant', content: 'ok' }]);
ok(reads.turns[1].blocks[0].items.length === 1 && reads.turns[1].blocks[0].items[0].items.length === 3, 'Read 3 files group');
ok(deriveRun([]).state === 'new' && !('plan' in deriveRun([])), 'no plan invented');
console.log(`runmodel: ${n} passed`);
