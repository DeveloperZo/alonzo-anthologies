// usage: node t10.js <studioDir>   -- own independent checks of safeBotRoot / safeStoredDir / steer, all in a temp dir
const fs = require('fs'), os = require('os'), path = require('path');
const ST = process.argv[2];
const tmp = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'c1t10-')));
const B = path.join(tmp, 'base'), O = path.join(tmp, 'outside'), F = path.join(tmp, 'floor'), SEC = path.join(tmp, 'secrets'), DEF = path.join(B, 'default');
for (const d of [B, O, F, SEC, DEF, path.join(B, 'proj'), path.join(B, 'Long Project Name'), path.join(F, 'inner')]) fs.mkdirSync(d, { recursive: true });
const settings = { baseFolders: [B] };
const api = require(path.join(ST, 'bots-api.js'))({ DATA: path.join(tmp, 'data'), BOTS_DIR: path.join(tmp, 'bots'), HERE: tmp, SECRETS: SEC, FLOOR_DIRS: [F, SEC], TOOLS: {}, loadTools: () => {}, loadSettings: () => settings, listBots: () => [], getBot: () => null, botFile: (i) => path.join(tmp, 'bots', i + '.json'), slug: (s) => s, readJson: () => null, writeJson: () => {}, RUNS: new Map(), artifactApi: { list: () => [] } });
const out = []; const L = (s) => { out.push(s); console.log(s); }; let bad = 0;
const t = (name, fn) => { try { const r = fn(); L((r === false ? 'FAIL ' : 'ok   ') + name); if (r === false) bad++; } catch (e) { L('FAIL ' + name + ' :: ' + e.message); bad++; } };
const refused = (fn) => { try { fn(); return false; } catch (e) { return e.code === 'ROOT_REFUSED'; } };
const ln = (target, link) => { try { fs.symlinkSync(target, link, 'junction'); return true; } catch (e) { L('(junction not possible: ' + e.message + ')'); return false; } };
L('priv=' + ln(O, path.join(B, 'j-out')));
ln(F, path.join(B, 'j-floor')); ln(path.join(B, 'proj'), path.join(B, 'j-in'));
t('own root, plain inside base: accepted', () => api.safeBotRoot({ root: path.join(B, 'proj') }, DEF) === fs.realpathSync.native(path.join(B, 'proj')));
t('junction inside base -> inside base: accepted', () => api.safeBotRoot({ root: path.join(B, 'j-in') }, DEF) === fs.realpathSync.native(path.join(B, 'proj')));
t('junction inside base -> outside: refused (own root)', () => refused(() => api.safeBotRoot({ root: path.join(B, 'j-out') }, DEF)));
t('junction -> floor folder: refused', () => refused(() => api.safeBotRoot({ root: path.join(B, 'j-floor') }, DEF)));
t('create/update/try path (clean) refuses junction outside', () => !!api.clean({ name: 'a', tools: [], root: path.join(B, 'j-out') }, null).error);
t('create/update/try path (clean) accepts junction inside', () => !api.clean({ name: 'a', tools: [], root: path.join(B, 'j-in') }, null).error);
t('.. escaping base', () => refused(() => api.safeBotRoot({ root: path.join(B, '..', 'outside') }, DEF)));
t('.. inside then back inside accepted', () => !!api.safeBotRoot({ root: path.join(B, 'proj', '..', 'proj') }, DEF));
t('UNC \\\\localhost\\c$ style refused', () => refused(() => api.safeBotRoot({ root: '\\\\localhost\\' + tmp.replace(':', '$').replace(/^\\/, '') }, DEF)));
t('UNC \\\\?\\ prefix to outside refused', () => refused(() => api.safeBotRoot({ root: '\\\\?\\' + O }, DEF)));
t('\\\\?\\ prefix to inside accepted or refused cleanly (no crash)', () => { try { api.safeBotRoot({ root: '\\\\?\\' + path.join(B, 'proj') }, DEF); return true; } catch (e) { return e.code === 'ROOT_REFUSED'; } });
const short = (() => { try { return require('child_process').execSync(`cmd /c for %I in ("${O}") do @echo %~sI`, { encoding: 'utf8' }).trim(); } catch { return null; } })();
L('8.3 of outside = ' + short);
t('8.3 short name of outside refused', () => !short || short === O || refused(() => api.safeBotRoot({ root: short }, DEF)));
const sb = (() => { try { return require('child_process').execSync(`cmd /c for %I in ("${path.join(B, 'Long Project Name')}") do @echo %~sI`, { encoding: 'utf8' }).trim(); } catch { return null; } })();
L('8.3 of inside = ' + sb); t('8.3 short name of inside accepted (real path)', () => !sb || sb === path.join(B, 'Long Project Name') || api.safeBotRoot({ root: sb }, DEF) === fs.realpathSync.native(path.join(B, 'Long Project Name')));
t('case-changed outside path refused', () => refused(() => api.safeBotRoot({ root: O.toUpperCase() }, DEF)));
t('case-changed inside path accepted', () => !!api.safeBotRoot({ root: path.join(B, 'proj').toUpperCase() }, DEF));
t('trailing dot on outside refused', () => refused(() => api.safeBotRoot({ root: O + '.' }, DEF)));
t('trailing space on outside refused', () => refused(() => api.safeBotRoot({ root: O + ' ' }, DEF)));
t('trailing dot/space on inside: accepted or refused, never resolves outside', () => { for (const sfx of ['.', ' ', '. ']) { try { const r = api.safeBotRoot({ root: path.join(B, 'proj') + sfx }, DEF); if (!r.startsWith(fs.realpathSync.native(B))) return false; } catch (e) { if (e.code !== 'ROOT_REFUSED') return false; } } return true; });
t('nonexistent folder refused', () => refused(() => api.safeBotRoot({ root: path.join(B, 'nope') }, DEF)));
t('root = floor folder refused', () => refused(() => api.safeBotRoot({ root: F }, DEF)));
t('root = base parent (contains floors?) refused as outside', () => refused(() => api.safeBotRoot({ root: tmp }, DEF)));
// default folder
t('bot without root: default folder inside base accepted, real path in base', () => { const r = api.safeBotRoot({ name: 'x' }, DEF); return r === fs.realpathSync.native(DEF); });
t('bot=null: default accepted', () => api.safeBotRoot(null, DEF) === fs.realpathSync.native(DEF));
t('default outside base refused', () => refused(() => api.safeBotRoot({ name: 'x' }, O)));
t('default empty refused', () => refused(() => api.safeBotRoot({ name: 'x' }, '')));
t('default inside floor refused', () => refused(() => api.safeBotRoot({ name: 'x' }, path.join(F, 'inner'))));
t('default that is a junction to outside refused', () => { ln(O, path.join(B, 'defj')); return refused(() => api.safeBotRoot({ name: 'x' }, path.join(B, 'defj'))); });
// swap after save
t('swap after save: folder replaced by junction to outside -> refused at run (safeBotRoot + rootProblem)', () => { const d = path.join(B, 'swap'); fs.mkdirSync(d); const bot = { name: 'sw', root: api.safeBotRoot({ root: d }, DEF) === fs.realpathSync.native(d) ? d : d }; fs.rmdirSync(d); if (!ln(O, d)) return true; return refused(() => api.safeBotRoot(bot, DEF)) && /no longer allowed/.test(api.rootProblem(bot, null, DEF) || ''); });
// steer
const eng = require(path.join(ST, 'engines', 'opencode.js')).make({ settings: () => ({ opencodeUrl: 'http://127.0.0.1:1' }), botRoot: (bot) => api.safeBotRoot(bot, DEF), safeDir: (d) => api.safeStoredDir(d, DEF), ocHeaders: (h) => h || {} });
let sent = 0; global.fetch = async () => { sent++; return { ok: true }; };
const steer = async (thread, bot = { name: 'x', model: 'm' }) => { sent = 0; try { await eng.steer({ thread, bot, message: 'hi' }); return { err: null, sent }; } catch (e) { return { err: e, sent }; } };
(async () => {
  let r = await steer({ ocSession: 's', ocDir: DEF }); t('steer: stored ocDir = bot default, sent=1', () => r.err === null && r.sent === 1);
  r = await steer({ ocSession: 's' }); t('steer: no ocDir, sent=1', () => r.err === null && r.sent === 1);
  r = await steer({ ocSession: 's', ocDir: O }); t('steer: ocDir outside refused, sent=0', () => r.err && r.err.code === 'ROOT_REFUSED' && r.sent === 0);
  const sw = path.join(B, 'tswap'); fs.mkdirSync(sw); const bot2 = { name: 'x', root: sw }; const saved = api.safeBotRoot(bot2, DEF);
  r = await steer({ ocSession: 's', ocDir: saved }, bot2); t('steer pre-swap: stored ocDir is bot own folder, sent=1', () => r.err === null && r.sent === 1);
  fs.rmdirSync(sw); if (ln(O, sw)) { r = await steer({ ocSession: 's', ocDir: sw }, { name: 'y', root: DEF }); t('steer: stored ocDir swapped to junction outside refused, sent=0', () => r.err && r.err.code === 'ROOT_REFUSED' && r.sent === 0);
    r = await steer({ ocSession: 's', ocDir: saved }, bot2); t('steer: bot own root swapped to junction outside refused, sent=0', () => r.err && r.sent === 0);
    r = await steer({ ocSession: 's', ocDir: path.join(sw, 'x') }, { name: 'y', root: DEF }); t('steer: path below swapped junction refused', () => r.err && r.sent === 0); }
  const jf2 = path.join(B, 'tf'); if (ln(F, jf2)) { r = await steer({ ocSession: 's', ocDir: jf2 }); t('steer: ocDir junction to floor refused', () => r.err && r.sent === 0); }
  r = await steer({ ocSession: 's', ocDir: path.join(B, 'proj') }); t('steer: other allowed folder (not bot folder) refused, sent=0', () => r.err && r.sent === 0);
  L(`RESULT bad=${bad}`); fs.writeFileSync(process.argv[3] || path.join(tmp, 'out.txt'), out.join('\n'));
  // cleanup: remove junctions first, then tree
  for (const d of fs.readdirSync(B)) { const p = path.join(B, d); try { if (fs.lstatSync(p).isSymbolicLink()) fs.rmdirSync(p); } catch {} }
  fs.rmSync(tmp, { recursive: true, force: true }); L('tmp removed: ' + !fs.existsSync(tmp));
})();
