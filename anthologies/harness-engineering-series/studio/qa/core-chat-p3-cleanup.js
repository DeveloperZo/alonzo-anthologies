// One-time cleanup of Main's test exchanges. Dry run by default; --apply does it. Targets are named by exact id; it refuses if they differ.
// 1 back up main.json, the 6 thread files, their undo folders and the 2 test artifacts; 2 move the exchanges into one [test] thread;
// 3 prefix the 6 thread titles with "[test] " so the default list hides them; 4 empty Main; 5 move the 2 test artifacts into the backup.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const DATA = path.join(__dirname, '..', 'data'), apply = process.argv.includes('--apply');
const MAIN_IDS = ['11d76a7d', '7e0f209d', 'c38d4328', 'f3cb5b5c', 'be78965a', 'a84ed5a6'];
const THREADS = ['4ed798c5bf', 'bb6c68274f', '048405bbf3', '044cc8e886', '2cab729ac7', '44cf729967'];
const ARTS = ['seat-belts-84ea', 'why-backups-matter-a2aa'];
const rj = (f) => JSON.parse(fs.readFileSync(f, 'utf8')), mainF = path.join(DATA, 'main.json'), main = rj(mainF);
const ids = main.entries.map((e) => e.id);
if (ids.length !== MAIN_IDS.length || MAIN_IDS.some((i) => !ids.includes(i))) { console.error('REFUSED: Main holds', ids.join(), 'not the expected', MAIN_IDS.join()); process.exit(1); }
for (const e of main.entries) if (!THREADS.includes(e.thread)) { console.error('REFUSED: unexpected thread', e.thread); process.exit(1); }
const stamp = new Date().toISOString().replace(/[:.]/g, '-'), BK = path.join(DATA, 'backup', 'main-test-cleanup-' + stamp);
console.log((apply ? 'APPLY' : 'DRY RUN') + '\nmain entries:', ids.join(), '\nthreads:', THREADS.join(), '\nartifacts to move:', ARTS.join(), '\nbackup folder:', BK);
const cp = (src, dst) => fs.cpSync(src, dst, { recursive: true });
if (!apply) process.exit(0);
fs.mkdirSync(BK, { recursive: true });
cp(mainF, path.join(BK, 'main.json'));
for (const t of THREADS) { cp(path.join(DATA, 'threads', t + '.json'), path.join(BK, 'threads', t + '.json')); const u = path.join(DATA, 'undo', t); if (fs.existsSync(u)) cp(u, path.join(BK, 'undo', t)); }
for (const a of ARTS) cp(path.join(DATA, 'artifacts', a), path.join(BK, 'artifacts-copy', a));
const now = new Date().toISOString(), aid = crypto.randomBytes(5).toString('hex'), msgs = [];
for (const e of main.entries) {
  msgs.push({ role: 'user', content: e.text, ts: e.ts });
  msgs.push({ role: 'assistant', content: 'Routed to ' + (e.botName || e.bot) + ' (' + e.why + '). Result: ' + (e.result || '(none)') + '\n\nFull work: thread ' + e.thread, ts: e.ended || e.ts, engine: 'archive' });
}
fs.writeFileSync(path.join(DATA, 'threads', aid + '.json'), JSON.stringify({ id: aid, bot: 'habanero', title: '[test] Main test exchanges (moved out of Main ' + now.slice(0, 10) + ')', created: main.entries[0].ts, updated: now, messages: msgs, state: 'finished', runs: 0 }, null, 2));
for (const t of THREADS) { const f = path.join(DATA, 'threads', t + '.json'), j = rj(f); if (!/^\[test\]/i.test(j.title)) { j.title = '[test] ' + j.title; fs.writeFileSync(f, JSON.stringify(j, null, 2)); } }
fs.writeFileSync(mainF, JSON.stringify({ ...main, entries: [] }, null, 2));
for (const a of ARTS) fs.renameSync(path.join(DATA, 'artifacts', a), path.join(BK, 'artifacts-moved-' + a));
fs.writeFileSync(path.join(BK, 'README.txt'), 'Main test cleanup ' + now + '\narchive thread ' + aid + '\nthreads retitled with [test]: ' + THREADS.join() + '\nartifacts moved out of data/artifacts (also copied to artifacts-copy): ' + ARTS.join() + '\n');
console.log('archive thread:', aid, '\nbackup:', BK);
