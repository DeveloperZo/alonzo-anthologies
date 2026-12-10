const fs = require('fs'), path = require('path');
const F = 'F:\\Programming\\williams-home-library\\Factory';
const cards = JSON.parse(fs.readFileSync(path.join(__dirname, 'cards.json'), 'utf8')).filter((c) => c.j);
const o = {};
const split = {}; for (const c of cards) { const k = String(c.j.outcome); split[k] = (split[k] || 0) + 1; } o.outcomes = split;
const sp2 = {}; for (const c of cards) { const k = c.j.outcome + '|' + (c.j.commit ? 'commit' : 'nocommit') + '|' + (c.j.hidden_passed != null ? 'hp' + c.j.hidden_passed : ''); sp2[k] = (sp2[k] || 0) + 1; } o.outcomes_detail = sp2;
o.byRoot = {}; for (const c of cards) { const k = c.root.split('Factory')[1] + ':' + c.j.outcome; o.byRoot[k] = (o.byRoot[k] || 0) + 1; }
// F9
let sum = 0, pin = 0, pout = 0, rows = 0, files = 0; const routes = {}, perRun = [];
for (const c of cards) { const jf = path.join(c.root, c.id, 'judge-usage.jsonl'); if (!fs.existsSync(jf)) continue; files++; let s = 0;
  for (const l of fs.readFileSync(jf, 'utf8').split('\n').filter(Boolean)) { const e = JSON.parse(l); rows++; pin += e.prompt_tokens || 0; pout += e.completion_tokens || 0; s += (e.prompt_tokens || 0) + (e.completion_tokens || 0); routes[e.route] = (routes[e.route] || 0) + 1; }
  sum += s; perRun.push(c.id + ':' + s); }
o.judge = { files, rows, pin, pout, sum, routes };
// all dirs incl. those w/o result.json
let all = 0, allFiles = 0; for (const r of [path.join(F, 'runs'), path.join(F, 'smoke', 'root', 'runs')]) for (const d of fs.readdirSync(r, { withFileTypes: true }).filter((x) => x.isDirectory())) { const jf = path.join(r, d.name, 'judge-usage.jsonl'); if (fs.existsSync(jf)) { allFiles++; for (const l of fs.readFileSync(jf, 'utf8').split('\n').filter(Boolean)) { const e = JSON.parse(l); all += (e.prompt_tokens || 0) + (e.completion_tokens || 0); } } }
o.judge_all_dirs = { files: allFiles, sum: all };
// F6
const ev = (id) => fs.readFileSync(path.join(F, 'packets', id, 'events.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
for (const id of ['M-MONO-016-s1', 'entitlements-relational']) { const e = ev(id); const ex = e.filter((x) => x.step === 'execute');
  o['exec_' + id] = { lines: ex.length, in: ex.reduce((a, x) => a + (x.tokens_in || 0), 0), out: ex.reduce((a, x) => a + (x.tokens_out || 0), 0), withTok: ex.filter((x) => x.tokens_in != null).length,
    allsteps_in: e.reduce((a, x) => a + (x.tokens_in || 0), 0), allsteps_out: e.reduce((a, x) => a + (x.tokens_out || 0), 0),
    byStep: e.reduce((m, x) => { m[x.step] = (m[x.step] || 0) + 1; return m; }, {}), results: e.reduce((m, x) => { m[x.step + ':' + x.result] = (m[x.step + ':' + x.result] || 0) + 1; return m; }, {}) };
  o['exec_' + id].keysWithTok = [...new Set(ex.filter((x) => x.tokens_in != null).map((x) => x.route))]; }
console.log(JSON.stringify(o, null, 1));
