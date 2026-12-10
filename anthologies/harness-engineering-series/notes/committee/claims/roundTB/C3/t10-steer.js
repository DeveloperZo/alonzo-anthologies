// T10 module-level checks on the 3dbbab5 copy in F:\Programming\_c3lab10 (no server, nothing live):
// (1) engines/opencode.js steer() with the REAL bots-api safeBotRoot/safeStoredDir and a recording fake fetch;
// (2) 8.3 short names through checkRoot (read-only on C:).
const fs = require('fs'), path = require('path');
const LAB = 'F:\\Programming\\_c3lab10', ST = path.join(LAB, 'anthologies', 'harness-engineering-series', 'studio');
const BASE = path.join(LAB, 'base'), OUT = path.join(LAB, 'outside'), SEC = path.join(LAB, 'sec');
const log = [], L = (...a) => { const s = a.join(' '); log.push(s); console.log(s); };
let S = { baseFolders: [BASE], opencodeUrl: 'http://127.0.0.1:9' };
let FLOOR = [ST, path.join(ST, '..', 'harness'), path.join(ST, '..', 'memory'), SEC];
const mkApi = () => require(path.join(ST, 'bots-api.js'))({ DATA: path.join(LAB, 'data'), BOTS_DIR: path.join(LAB, 'bots'), HERE: ST, SECRETS: SEC, FLOOR_DIRS: FLOOR, TOOLS: {}, loadTools: () => {}, loadSettings: () => S,
  listBots: () => [], getBot: () => null, botFile: (id) => path.join(LAB, 'bots', id + '.json'), slug: (x) => x, readJson: () => null, writeJson: () => {}, RUNS: new Map(), artifactApi: {} });
let api = mkApi();
const P = path.join(BASE, 'proj'), P2 = path.join(BASE, 'proj2'), SD = path.join(BASE, 'steer-swap'), DEF = path.join(BASE, 'defroot');
fs.mkdirSync(SD, { recursive: true });
const calls = []; global.fetch = async (u, o) => { calls.push(u); return { ok: true, status: 200, json: async () => ({}) }; };
const host = { settings: () => S, botRoot: (b) => api.safeBotRoot(b, DEF), safeDir: (d) => api.safeStoredDir(d, DEF), ocHeaders: (h) => h || {} };
const eng = require(path.join(ST, 'engines', 'opencode.js')).make(host);
const steer = async (label, bot, thread) => { const n = calls.length; let err = null; try { await eng.steer({ thread, bot, message: 'x' }); } catch (e) { err = e.message; } L(`${label}: ${err ? 'REFUSED (' + err.slice(0, 120) + ')' : 'sent'}; fetch calls made: ${calls.length - n}${calls.length > n ? ' -> ' + decodeURIComponent(calls[calls.length - 1]).slice(0, 140) : ''}`); return { err, sent: calls.length - n }; };
(async () => {
  const r = [];
  r.push(await steer('A ocDir = bot root (inside)', { id: 'b', root: P }, { ocSession: 's1', ocDir: fs.realpathSync.native(P) }));
  r.push(await steer('B no ocDir stored', { id: 'b', root: P }, { ocSession: 's1' }));
  r.push(await steer('C ocDir = another inside folder', { id: 'b', root: P }, { ocSession: 's1', ocDir: P2 }));
  r.push(await steer('D ocDir = outside', { id: 'b', root: P }, { ocSession: 's1', ocDir: OUT }));
  r.push(await steer('E ocDir = \\\\?\\ outside', { id: 'b', root: P }, { ocSession: 's1', ocDir: '\\\\?\\' + OUT }));
  // F: bot root = SD; thread saved with ocDir = SD; then SD swapped for a junction to outside
  r.push(await steer('F0 ocDir = bot root SD before swap', { id: 'b', root: SD }, { ocSession: 's1', ocDir: SD }));
  fs.rmdirSync(SD); fs.symlinkSync(OUT, SD, 'junction');
  r.push(await steer('F1 same thread after SD swapped to junction-out', { id: 'b', root: SD }, { ocSession: 's1', ocDir: SD }));
  r.push(await steer('G default-folder bot, ocDir = default', { id: 'p' }, { ocSession: 's1', ocDir: DEF }));
  r.push(await steer('H default-folder bot, ocDir = junction-out', { id: 'p' }, { ocSession: 's1', ocDir: path.join(BASE, 'j-out') }));
  fs.unlinkSync(SD); L('junction SD removed:', !fs.existsSync(SD));
  const exp = [1, 1, 0, 0, 0, 1, 0, 1, 0]; const ok = r.every((x, i) => x.sent === exp[i]); L('steer expectation (sent only for A,B,F0,G):', ok);
  // 8.3 short names (C: has them; F: does not). Read-only.
  S = { baseFolders: ['C:\\Program Files'] }; FLOOR = ['C:\\Program Files\\Common Files']; api = mkApi();
  const cr = (x) => { const c = api.checkRoot(x, S); return c.error ? 'refused: ' + c.error.slice(0, 70) : 'accepted -> ' + c.real; };
  L('8.3 C:\\PROGRA~1\\WINDOW~1 (inside base, short form):', cr('C:\\PROGRA~1\\WINDOW~1'));
  L('8.3 C:\\PROGRA~1\\COMMON~1 (floor, short form):', cr('C:\\PROGRA~1\\COMMON~1'));
  L('8.3 C:\\PROGRA~2 (outside base, short form of Program Files (x86)):', cr('C:\\PROGRA~2'));
  L('control long form floor C:\\Program Files\\Common Files:', cr('C:\\Program Files\\Common Files'));
  fs.writeFileSync(path.join(__dirname, 'T10-steer-output.txt'), log.join('\n'));
})();
