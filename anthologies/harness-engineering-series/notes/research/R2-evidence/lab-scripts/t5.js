// T5 two sends on one thread; T6 PUT during a run (lost update); T7 DELETE during a run (zombie)
const L = require('./lab'); const fs = require('fs'); const path = require('path');
const file = (id) => path.join(__dirname, 'data', 'threads', id + '.json');
const waitDelta = async (c) => { const t0 = Date.now(); while (!c.events.some(e => e.ev === 'delta') && Date.now() - t0 < 90000) await L.sleep(200); };
const LONG = 'Write a story of about 1500 words about a fox. Plain prose, no tools.';
(async () => {
  console.log('=== T5 two sends on one thread');
  let t = await L.newThread();
  const a = L.chat(t.id, LONG); await waitDelta(a);
  const b = L.chat(t.id, 'Reply with exactly the word: pong');
  await L.sleep(1500);
  console.log('B http/events so far', JSON.stringify(b.events.slice(0, 4).map(e => ({ ev: e.ev, d: e.d && (e.d.state || e.d.message || e.d.run) }))));
  console.log('list state', JSON.stringify((await L.j(L.S + '/api/threads')).filter(x => x.id === t.id).map(x => ({ state: x.state, runs: x.runs }))));
  await Promise.all([a.done, b.done]);
  let th = await L.th(t.id);
  console.log('A events', JSON.stringify(L.brief(a.events)), '| B events', JSON.stringify(L.brief(b.events)));
  console.log('runs counter', th.runs, 'user msgs run numbers', JSON.stringify(th.messages.filter(m => m.role === 'user').map(m => m.run)), 'roles in order', th.messages.map(m => m.role + (m.run ? '#' + m.run : '')).join(' '));
  console.log('assistant texts', JSON.stringify(th.messages.filter(m => m.role === 'assistant').map(m => m.content.slice(0, 30) + '...(' + m.content.length + ')')));
  console.log('final state', th.state, 'errors', JSON.stringify(th.errors));
  const ms = await L.j(`${L.O}/session/${th.ocSession}/message?directory=${encodeURIComponent(path.join(__dirname, 'work'))}`);
  console.log('OpenCode record order', ms.map(m => m.info.role + (m.info.time && m.info.time.completed ? '(done)' : '(open)')).join(' '));

  console.log('=== T6 PUT {model} during a run (edit race)');
  t = await L.newThread();
  const c = L.chat(t.id, LONG); await waitDelta(c);
  const put = await L.j(`${L.S}/api/threads/${t.id}`, 'PUT', { model: 'edited-during-run' });
  console.log('PUT returned model', put.model, ', on disk right now:', JSON.parse(fs.readFileSync(file(t.id), 'utf8')).model);
  await c.done; th = await L.th(t.id);
  console.log('after run finished: model =', th.model, '(expected edited-during-run), msgs', th.messages.map(m => m.role).join(','));

  console.log('=== T7 DELETE during a run');
  t = await L.newThread();
  const d = L.chat(t.id, LONG); await waitDelta(d);
  const del = await L.j(`${L.S}/api/threads/${t.id}`, 'DELETE'); console.log('DELETE ->', JSON.stringify(del), 'file exists now?', fs.existsSync(file(t.id)));
  await Promise.race([d.done, L.sleep(60000)]);
  console.log('run events', JSON.stringify(L.brief(d.events)), 'run kept going after delete? deltas:', d.events.filter(e => e.ev === 'delta').length);
  await L.sleep(1500);
  console.log('after run: file exists (zombie)?', fs.existsSync(file(t.id)), 'GET ->', JSON.stringify((await L.th(t.id)).id || 'gone'));
  const sess = await L.j(`${L.O}/session?directory=${encodeURIComponent(path.join(__dirname, 'work'))}`); console.log('OpenCode sessions in lab (never deleted by Studio):', sess.length);
})();
