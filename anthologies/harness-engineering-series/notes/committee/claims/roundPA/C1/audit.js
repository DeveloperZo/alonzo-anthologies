// read-only audit of data/threads vs Builder claims (B3, B5). No key printed.
const fs = require('fs'), path = require('path');
const S = 'F:/Programming/alonzo-anthologies/anthologies/harness-engineering-series/studio';
const tdir = path.join(S, 'data/threads');
const tags = JSON.parse(fs.readFileSync(path.join(S, 'data/test-threads.json'), 'utf8')).ids || {};
const files = fs.readdirSync(tdir).filter((f) => f.endsWith('.json'));
const th = files.map((f) => JSON.parse(fs.readFileSync(path.join(tdir, f), 'utf8')));
console.log('now', new Date().toISOString(), 'threads', th.length, 'tagged', Object.keys(tags).length, 'tagged with file', th.filter((t) => tags[t.id]).length);
console.log('keys', Object.keys(th[0]).join(','));
const b = th.filter((t) => t.bot === 'builder');
console.log('builder threads', b.length);
const cut = Date.now() - 7 * 864e5;
const sum = (t) => { let n = 0; const u = t.usage || (t.messages || []).map((m) => m.usage).filter(Boolean); for (const x of [].concat(u)) n += (x.total_tokens || x.total || ((x.prompt_tokens || x.input || 0) + (x.completion_tokens || x.output || 0)) || 0); return n; };
for (const t of b) console.log(t.id, t.updated || t.created, t.state || t.status, sum(t), JSON.stringify(t.usage || '').slice(0, 120), tags[t.id] ? 'TEST' : '');
const w = b.filter((t) => new Date(t.updated || t.created || 0).getTime() >= cut);
console.log('builder last7', w.length, 'failed', w.filter((t) => /fail|error/.test(JSON.stringify(t.state || t.status || t.last || ''))).length, 'tokens', w.reduce((a, t) => a + sum(t), 0), 'all tokens', b.reduce((a, t) => a + sum(t), 0));
console.log('builder untagged', b.filter((t) => !tags[t.id]).length);

// B5 recompute with the real usage row fields (prompt + output)
const tok = (t) => (Array.isArray(t.usage) ? t.usage : []).reduce((a, r) => a + (r.prompt || 0) + (r.output || 0), 0);
const real = b.filter((t) => !tags[t.id]);
console.log('B5 untagged builder', real.length, 'failed', real.filter((t) => t.state === 'failed').length, 'tokens', real.reduce((a, t) => a + tok(t), 0), 'with-usage-fields', JSON.stringify(real.find((t) => t.usage && t.usage[0]).usage[0]));
console.log('B5 all builder tokens', b.reduce((a, t) => a + tok(t), 0));
console.log('B3 now: tagged', Object.keys(tags).length, 'of', th.length, 'untagged', th.length - th.filter((t) => tags[t.id]).length);
const byBot = {}; for (const t of th) { byBot[t.bot] = byBot[t.bot] || { n: 0, test: 0 }; byBot[t.bot].n++; if (tags[t.id]) byBot[t.bot].test++; } console.log(JSON.stringify(byBot));
console.log('threads created after 2026-12-09T02:00-06 (08:00Z)', th.filter((t) => t.created >= '2026-12-09T08:00').length, 'before 2026-12-09T07:57Z', th.filter((t) => t.created < '2026-12-09T07:57').length);

const per = {}; for (const t of th) if (!tags[t.id]) per[t.bot] = (per[t.bot] || 0) + tok(t); console.log('B10 untagged tokens per bot (all dates)', JSON.stringify(per));
const per7 = {}; for (const t of th) if (!tags[t.id] && new Date(t.updated || t.created).getTime() >= cut) per7[t.bot] = (per7[t.bot] || 0) + tok(t); console.log('B10 untagged tokens 7d', JSON.stringify(per7));
const perAll = {}; for (const t of th) perAll[t.bot] = (perAll[t.bot] || 0) + tok(t); console.log('B10 incl tests', JSON.stringify(perAll));
console.log('B3 orphan', th.filter((t) => !tags[t.id]).map((t) => t.bot + ':' + t.created.slice(0, 16)).join(' '));
