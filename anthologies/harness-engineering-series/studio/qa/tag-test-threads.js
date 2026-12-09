// Tags threads that test scripts made, so the Bots tab can count real runs only. Writes data/test-threads.json; changes no thread, deletes nothing.
// A thread is tagged only when we can be sure:
//   1. its bot is a test bot (id starts qa-, zz- or test-), or
//   2. its first message is, word for word, a prompt written in a test script (qa/*.js, verify.ps1), or
//   3. it was made tonight by qa/bots-tasks.js T1 (bot repo-summariser, first message "Summarise this repo in five lines.").
// Usage: node qa/tag-test-threads.js [--dry]
const fs = require('fs'), path = require('path');
const HERE = path.join(__dirname, '..'), TD = path.join(HERE, 'data', 'threads'), OUT = path.join(HERE, 'data', 'test-threads.json');
const SD = path.join(HERE, 'scripts'), TESTS = ['evidence.js', 'wiring.js', 'floor-probe.js', '../design-passes/probe.js']; // test-run scripts outside qa\ (they print evidence)
const src = [...fs.readdirSync(__dirname).filter((f) => /\.(js|ps1)$/.test(f) && f !== 'tag-test-threads.js').map((f) => path.join(__dirname, f)), path.join(HERE, 'verify.ps1'), ...TESTS.map((f) => path.join(SD, f))]
  .filter((f) => fs.existsSync(f)).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
// every quoted prompt in those scripts, cut at its first ${...}: a thread whose first message starts with one came from that script
const lits = [/`([^`]{18,600})`/g, /'([^'\n]{18,600})'/g, /"([^"\n]{18,600})"/g].flatMap((re) => [...src.matchAll(re)].map((m) => m[1]));
const prefixes = lits.map((p) => p.split('${')[0].split('$(')[0]).filter((p) => p.length >= 18 && /\s/.test(p));
const cur = (() => { try { return JSON.parse(fs.readFileSync(OUT, 'utf8')); } catch { return { ids: {} }; } })();
const tagged = { ...(cur.ids || {}) }; let added = 0;
for (const f of fs.readdirSync(TD)) {
  let t; try { t = JSON.parse(fs.readFileSync(path.join(TD, f), 'utf8')); } catch { continue; }
  if (!t || !t.id || tagged[t.id]) continue;
  const first = String(((t.messages || []).find((m) => m.role === 'user') || {}).content || '').trim();
  let why = '';
  if (/^(qa-|zz-|test-)/i.test(String(t.bot))) why = 'test bot ' + t.bot;
  else if (first.length >= 12 && (src.includes(first) || prefixes.some((p) => first.startsWith(p)))) why = 'first message is a prompt in a test script';
  else if (t.bot === 'repo-summariser' && first === 'Summarise this repo in five lines.' && String(t.created) >= '2026-12-09') why = 'qa/bots-tasks.js T1';
  if (why) { tagged[t.id] = { why, bot: t.bot, title: t.title, tagged: new Date().toISOString() }; added++; }
}
console.log(JSON.stringify({ added, total: Object.keys(tagged).length, byBot: Object.values(tagged).reduce((a, x) => ((a[x.bot] = (a[x.bot] || 0) + 1), a), {}) }, null, 1));
if (!process.argv.includes('--dry')) fs.writeFileSync(OUT, JSON.stringify({ note: 'Threads made by test scripts. The Bots tab hides them from counts unless you show test runs. Nothing here is deleted.', ids: tagged }, null, 1));
