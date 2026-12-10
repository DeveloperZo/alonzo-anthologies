const fs = require('fs'), path = require('path');
const D = 'F:\\Programming\\alonzo-anthologies\\anthologies\\harness-engineering-series\\studio\\data';
const key = fs.readFileSync(process.env.USERPROFILE + '\\.studio\\secrets\\studio-key-4321', 'utf8').trim();
const H = { 'x-studio-key': key };
const th = fs.readdirSync(D + '\\threads').map((f) => JSON.parse(fs.readFileSync(D + '\\threads\\' + f, 'utf8')));
const tags = JSON.parse(fs.readFileSync(D + '\\test-threads.json', 'utf8')).ids;
const isTest = (t) => !!tags[t.id] || /^(qa-|zz-|test-)/i.test(String(t.bot));
console.log('time', new Date().toISOString());
console.log('threads', th.length, 'tag entries', Object.keys(tags).length, 'isTest', th.filter(isTest).length, 'real', th.filter((t) => !isTest(t)).length);
console.log('tag entries pointing at no thread file:', Object.keys(tags).filter((i) => !th.some((t) => t.id === i)).length);
const byWhy = {}; for (const [k, v] of Object.entries(tags)) byWhy[v.why] = (byWhy[v.why] || 0) + 1; console.log(byWhy);
// thread ids referenced in runs.jsonl vs files
const runs = fs.readFileSync(D + '\\runs.jsonl', 'utf8').trim().split('\n').map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
const ids = new Set(th.map((t) => t.id)); const refd = [...new Set(runs.map((r) => r.thread || r.threadId).filter(Boolean))];
console.log('runs.jsonl lines', runs.length, 'sample keys', Object.keys(runs[0] || {}).join(','), 'distinct thread refs', refd.length, 'missing files', refd.filter((i) => !ids.has(i)).length, refd.filter((i) => !ids.has(i)).slice(0, 10));
// B5: Builder
const now = Date.now(), wk = now - 7 * 86400000;
const dayKey = (ts) => { const d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') };
(async () => {
  const ov = await (await fetch('http://127.0.0.1:4321/api/bots/overview', { headers: H })).json();
  const ovAll = await (await fetch('http://127.0.0.1:4321/api/bots/overview?tests=1', { headers: H })).json();
  for (const o of [ov, ovAll]) console.log(o === ov ? 'overview(default)' : 'overview(tests=1)', o.map((b) => `${b.id}:thr=${b.threads},runs=${b.runs},fail7=${b.week7.failed},fin7=${b.week7.finished},stp7=${b.week7.stopped},todayTok=${b.today.tokens},week=${b.week.map((x) => x.tokens).join('/')}`));
  for (const id of ['builder', 'habanero', 'scribe', 'opencode-builder', 'qa-smoke-mlaa3']) {
    const mine = th.filter((t) => t.bot === id), real = mine.filter((t) => !isTest(t));
    const sum = (arr) => arr.reduce((s, t) => s + (t.usage || []).reduce((a, u) => a + (u.prompt || 0) + (u.output || 0), 0), 0);
    const w = real.filter((t) => Date.parse(t.updated) >= wk);
    console.log(id, 'files all', mine.length, 'nontest', real.length, 'tokens(all time,nontest)', sum(real), 'failed7', w.filter((t) => t.state === 'failed').length, 'states', JSON.stringify(real.reduce((a, t) => (a[t.state] = (a[t.state] || 0) + 1, a), {})), 'tokens by day', JSON.stringify(Object.fromEntries(Object.entries(real.flatMap((t) => (t.usage || []).map((u) => [dayKey(u.ts), (u.prompt || 0) + (u.output || 0)])).reduce((a, [d, n]) => (a[d] = (a[d] || 0) + n, a), {})))));
  }
})();
