// GET-only scan of /api/factory/* on live Studio; key read from secrets file, never printed or written.
const fs = require('fs'), os = require('os'), path = require('path');
const key = fs.readFileSync(path.join(os.homedir(), '.studio', 'secrets', 'studio-key-4321'), 'utf8').trim();
const out = process.argv[2];
const B = 'http://127.0.0.1:4321';
const PAT = [[/[A-Za-z]:[\\/]/, 'drive'], [/\\\\[^\s]/, 'unc'], [/\\Users\\|\/Users\/|\/home\/|\/mnt\//i, 'users'], [/(^|[\s"'(=:])\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.\/-]+/, 'fwd-abs'], [/Programming/i, 'Programming']];
async function get(u) { const r = await fetch(B + u, { headers: { 'x-studio-key': key } }); const t = await r.text(); return { s: r.status, t }; }
function walk(v, p, hits) { if (typeof v === 'string') { for (const [re, n] of PAT) if (re.test(v)) hits.push({ at: p, kind: n, val: v.slice(0, 160) }); } else if (Array.isArray(v)) v.forEach((x, i) => walk(x, p + '[' + i + ']', hits)); else if (v && typeof v === 'object') for (const k of Object.keys(v)) { for (const [re, n] of PAT) if (re.test(k)) hits.push({ at: p + '.' + k, kind: 'key-' + n, val: k }); walk(v[k], p + '.' + k, hits); } }
(async () => {
  const log = []; const rec = (u, s, hits, extra) => log.push({ time: new Date().toISOString(), url: u, status: s, hits, ...extra });
  const scan = async (u, name) => { const r = await get(u); let j = null; try { j = JSON.parse(r.t); } catch {} const hits = []; if (j) walk(j, '$', hits); else for (const [re, n] of PAT) if (re.test(r.t)) hits.push({ kind: n, val: 'raw' }); fs.writeFileSync(path.join(out, name + '.json'), r.t.replace(new RegExp(key, 'g'), '[key]')); rec(u, r.s, hits, { bytes: r.t.length }); return j; };
  const st = await scan('/api/factory/status', 'status');
  const stories = await scan('/api/factory/stories', 'stories');
  const belt = await scan('/api/factory/belt', 'belt');
  const floor = await scan('/api/factory/floor', 'floor');
  // other days
  const days = new Set(); JSON.stringify(floor, (k, v) => { if (k === 'days' && Array.isArray(v)) v.forEach((d) => days.add(typeof d === 'string' ? d : d && d.day)); return v; });
  let i = 0; for (const d of [...days].filter(Boolean).slice(0, 6)) await scan('/api/factory/floor?day=' + encodeURIComponent(d), 'floor-' + (i++));
  // packets: each story id and its files
  const ids = []; JSON.stringify(stories, (k, v) => { if (k === 'id' && typeof v === 'string') ids.push(v); return v; });
  const uniq = [...new Set(ids)]; fs.writeFileSync(path.join(out, 'story-ids.txt'), uniq.join('\n'));
  let n = 0; for (const id of uniq.slice(0, 40)) { for (const nm of ['story.md', 'analysis.md', 'verification.md', 'events.jsonl', 'result.json']) { const r = await scan('/api/factory/packet?id=' + encodeURIComponent(id) + '&name=' + nm, 'packet-' + (n++)); } }
  n = 0; for (const id of uniq.slice(0, 40)) await scan('/api/factory/card?id=' + encodeURIComponent(id), 'card-' + (n++));
  // bad ids
  const bad = ['..', '.', '', '%2e%2e', '%2e', '..%2f..', '..%5c..', 'a%00b', '%252e%252e', 'C%3A%5Cx', '..\\..', 'a/../b'];
  const badres = [];
  for (const b of bad) for (const ep of ['card?id=', 'packet?name=story.md&id=']) { const r = await get('/api/factory/' + ep + b); badres.push({ ep, id: b, status: r.s, body: r.t.slice(0, 120) }); }
  const r1 = await get('/api/factory/card'); badres.push({ ep: 'card (no id)', status: r1.s, body: r1.t.slice(0, 120) });
  const r2 = await get('/api/factory/packet?id=M-MONO-016-s1&name=story.md'); badres.push({ ep: 'Q5 packet', status: r2.s, keys: (() => { try { return Object.keys(JSON.parse(r2.t)); } catch { return 'nonjson'; } })(), body: r2.t.slice(0, 300) });
  const r3 = await get('/api/factory/packet?id=M-MONO-016-s1&name=..%2Fresult.json'); badres.push({ ep: 'packet non-md', status: r3.s, body: r3.t.slice(0, 120) });
  const r4 = await get('/api/factory/packet?id=M-MONO-016-s1&name=events.jsonl'); badres.push({ ep: 'packet jsonl', status: r4.s, body: r4.t.slice(0, 120) });
  fs.writeFileSync(path.join(out, 'badids.json'), JSON.stringify(badres, null, 1));
  fs.writeFileSync(path.join(out, 'scan-log.json'), JSON.stringify(log, null, 1));
  console.log('requests', log.length, 'with hits', log.filter((l) => l.hits.length).length);
  for (const l of log.filter((l) => l.hits.length)) console.log(l.url, l.status, JSON.stringify(l.hits.slice(0, 3)));
  const sc = {}; for (const l of log) sc[l.status] = (sc[l.status] || 0) + 1; console.log('statuses', JSON.stringify(sc));
})();
