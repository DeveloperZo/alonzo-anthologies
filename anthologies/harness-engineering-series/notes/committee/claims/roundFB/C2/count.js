const fs = require('fs'), path = require('path');
const F = 'F:\\Programming\\williams-home-library\\Factory';
const lines = (f) => fs.readFileSync(f, 'utf8').split('\n');
const nl = (f) => { let n = 0; for (const c of fs.readFileSync(f)) if (c === 10) n++; return n; };
const out = {};
// F5
for (const id of ['entitlements-relational', 'M-MONO-016-s1']) {
  const f = path.join(F, 'packets', id, 'events.jsonl');
  const ls = lines(f).filter(Boolean); out['events_' + id] = { newlines: nl(f), nonempty: ls.length, mtime: fs.statSync(f).mtime.toISOString() };
  const ev = ls.map((l) => { try { return JSON.parse(l); } catch { return null; } });
  out['events_' + id].bad = ev.filter((e) => !e).length;
  out['events_' + id].last3 = ls.slice(-3);
  const ex = ev.filter((e) => e && /execute/i.test(JSON.stringify(e.step || e.station || e.at || e.s || '')));
  out['events_' + id].keys = [...new Set(ev.filter(Boolean).flatMap((e) => Object.keys(e)))];
  out['events_' + id].execute_lines = ex.length;
  let ti = 0, to = 0; const keyed = [];
  for (const e of ex) { const s = JSON.stringify(e); const m = /Tokens: ([\d.]+k?) sent, ([\d.]+k?) received/.exec(s); if (m) keyed.push(m[1] + '/' + m[2]); }
  out['events_' + id].execute_token_strings = keyed;
}
// F7
const U = path.join(F, 'pipelines', 'runs', 'usage.jsonl');
const ur = lines(U).filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return { _bad: 1 }; } });
const pr = (r) => (r.prompt || 0), co = (r) => (r.completion || 0);
out.usage = { newlines: nl(U), rows: ur.length, bad: ur.filter((r) => r._bad).length, checkTrue: ur.filter((r) => r.check === true).length, checkNotTrue: ur.filter((r) => r.check !== true).length,
  checkValues: [...new Set(ur.map((r) => JSON.stringify(r.check)))], prompt: ur.reduce((a, r) => a + pr(r), 0), completion: ur.reduce((a, r) => a + co(r), 0),
  keys: [...new Set(ur.flatMap((r) => Object.keys(r)))], last_t1: ur[ur.length - 1].t1, mtime: fs.statSync(U).mtime.toISOString() };
out.usage.total = out.usage.prompt + out.usage.completion;
const tk = ur.map((r) => r.tokens).filter((x) => x != null); out.usage.has_tokens_field = tk.length;
// F8
const roots = [path.join(F, 'runs'), path.join(F, 'smoke', 'root', 'runs')], cards = [];
for (const r of roots) { let ds = []; try { ds = fs.readdirSync(r, { withFileTypes: true }).filter((d) => d.isDirectory()); } catch (e) { out['err_' + r] = e.message; }
  for (const d of ds) { const rf = path.join(r, d.name, 'result.json'); if (fs.existsSync(rf)) { let j = null; try { j = JSON.parse(fs.readFileSync(rf, 'utf8')); } catch {} cards.push({ root: r, id: d.name, j }); } else cards.push({ root: r, id: d.name, noresult: true }); } }
out.cards = { roots: roots.map((r) => cards.filter((c) => c.root === r).length), withResult: cards.filter((c) => c.j).length, noresult: cards.filter((c) => c.noresult).map((c) => c.id), bad: cards.filter((c) => !c.noresult && !c.j).length };
const keys = {}; for (const c of cards) if (c.j) for (const k of Object.keys(c.j)) keys[k] = (keys[k] || 0) + 1; out.cards.resultKeys = keys;
fs.writeFileSync(path.join(__dirname, 'cards.json'), JSON.stringify(cards.map((c) => ({ root: c.root, id: c.id, j: c.j })), null, 1));
// F9
let sum = 0, nfiles = 0, rowsN = 0; const perRoot = {};
for (const c of cards) { const jf = path.join(c.root, c.id, 'judge-usage.jsonl'); if (!fs.existsSync(jf)) continue; nfiles++; for (const l of lines(jf).filter(Boolean)) { let e; try { e = JSON.parse(l); } catch { continue; } rowsN++; const t = (e.prompt || 0) + (e.completion || 0) + (e.input || 0) + (e.output || 0) + (e.tokens || 0) + (e.total_tokens || 0); sum += t; perRoot[c.root] = (perRoot[c.root] || 0) + t; if (nfiles === 1 && rowsN === 1) out.judgeSample = l.slice(0, 400); } }
out.judge = { files: nfiles, rows: rowsN, sum, perRoot };
console.log(JSON.stringify(out, null, 1));
