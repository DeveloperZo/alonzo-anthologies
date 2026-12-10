const fs = require('fs'), path = require('path');
const D = 'F:\\Programming\\alonzo-anthologies\\anthologies\\harness-engineering-series\\studio\\data';
const ov = JSON.parse(fs.readFileSync('C:\\Users\\awill\\.kiro\\crew\\scratch\\5987e6df\\c2\\live-overview.json', 'utf8').replace(/^\uFEFF/, ''));
const tt = JSON.parse(fs.readFileSync(path.join(D, 'test-threads.json'), 'utf8')).ids;
const rows = fs.readdirSync(path.join(D, 'threads')).map((f) => { try { return JSON.parse(fs.readFileSync(path.join(D, 'threads', f), 'utf8')); } catch { return null; } }).filter(Boolean);
const isT = (t) => !!tt[t.id] || /^(qa-|zz-|test-)/i.test(String(t.bot));
const dk = (ts) => { const d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const days = Array.from({ length: 7 }, (_, i) => dk(Date.now() - (6 - i) * 864e5));
console.log('window days', days.join(','), 'now', new Date().toISOString());
for (const o of ov) {
  const mine = rows.filter((t) => t.bot === o.id && !isT(t));
  let tokWin = 0, tokAll = 0, tokRoll = 0; for (const t of mine) for (const u of t.usage || []) { const k = (u.prompt || 0) + (u.output || 0); tokAll += k; if (days.includes(dk(u.ts))) tokWin += k; if (Date.parse(u.ts) >= Date.now() - 7 * 864e5) tokRoll += k; }
  const w = mine.filter((t) => Date.parse(t.updated) >= Date.now() - 7 * 864e5);
  const weekApi = o.week.reduce((s, x) => s + x.tokens, 0);
  console.log(o.id, JSON.stringify({ threadsMine: mine.length, apiThreads: o.threads, tokCalendarWindow: tokWin, tokRolling7d: tokRoll, tokAllTime: tokAll, apiWeekTokens: weekApi, failed7: w.filter((t) => t.state === 'failed').length, apiFailed7: o.week7.failed, finished7: w.filter((t) => t.state === 'finished').length, apiFinished7: o.week7.finished, runsMine: mine.reduce((s, t) => s + (t.runs || 0), 0), apiRuns: o.runs }));
}
// usage-row sanity: any thread with usage rows whose ts is outside thread lifetime or duplicates?
let dup = 0, noTs = 0; for (const t of rows) { const seen = new Set(); for (const u of t.usage || []) { if (!u.ts) noTs++; const k = u.ts + '|' + u.run + '|' + u.prompt + '|' + u.output; if (seen.has(k)) dup++; seen.add(k); } }
console.log('dupUsageRows', dup, 'noTs', noTs);
console.log('test threads now', rows.filter(isT).length, 'of', rows.length, ' tagged ids', Object.keys(tt).length);
// repo-summariser orphan threads
console.log('threads of bots that no longer exist:', JSON.stringify(rows.filter((t) => !ov.find((o) => o.id === t.bot)).reduce((a, t) => ((a[t.bot] = (a[t.bot] || 0) + 1), a), {})));
