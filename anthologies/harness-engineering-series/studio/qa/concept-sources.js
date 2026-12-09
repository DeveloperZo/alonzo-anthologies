// Concept frame: the Viewport as MODEL SOURCES (supply) fed by CONSUMERS (demand), drawn from today's real numbers.
// Reads Studio's own API on the live 4321 (key from the login link file, never printed), Claude Code's transcripts, and the relay
// config's own price comments. Writes concepts/sources-data.json, concepts/sources.html and a PNG. Static frame: no motion yet.
// Usage: node qa/concept-sources.js <login-url-file> <out-dir>
const fs = require('fs'), path = require('path'), os = require('os');
process.env.PLAYWRIGHT_BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(__dirname, '..', '.browsers');
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
const [loginFile, out] = process.argv.slice(2);
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const login = fs.readFileSync(loginFile, 'utf8').trim(), base = new URL(login).origin, key = new URL(login).searchParams.get('k');
  const get = async (p) => { const r = await fetch(base + p, { headers: { 'x-studio-key': key } }); if (!r.ok) throw new Error(p + ' HTTP ' + r.status); return r.json(); };
  const snap = await get('/api/viewport'), day = await get('/api/viewport/history/day');
  const mid = new Date(); mid.setHours(0, 0, 0, 0); const lo = mid.getTime() / 1000;
  // habanero: every request the recorder saw today (backfill included), by the consumer that sent it
  const kind = (c) => c === 'factory' ? 'Factory' : c === 'studio' ? 'Studio' : 'Other scripts';
  const home = { prompt: 0, gen: 0, requests: 0, by: {} };
  for (const r of day.requests) { if (r.t1 < lo) continue; home.prompt += r.prompt; home.gen += r.gen; home.requests++; const k = kind(r.caller), b = home.by[k] || (home.by[k] = { tokens: 0, requests: 0 }); b.tokens += r.prompt + r.gen; b.requests++; }
  // Claude Code: usage on every assistant message in today's transcripts (prompt side = input + cache read + cache creation, same as habanero's prompt count)
  const claude = { input: 0, cacheRead: 0, cacheCreate: 0, output: 0, messages: 0, models: {} };
  const seen = new Set(), walk = (d, depth) => { let es = []; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch { return; } for (const e of es) { const p = path.join(d, e.name); if (e.isDirectory()) { if (depth < 3) walk(p, depth + 1); } else if (e.name.endsWith('.jsonl')) file(p); } };
  const file = (p) => { let s; try { s = fs.statSync(p); } catch { return; } if (s.mtimeMs < mid.getTime()) return;
    for (const l of fs.readFileSync(p, 'utf8').split('\n')) { if (!l.includes('"usage"')) continue; let j; try { j = JSON.parse(l); } catch { continue; } const u = j.message && j.message.usage; if (!u || !j.timestamp || new Date(j.timestamp) < mid || !j.message.model || j.message.model === '<synthetic>') continue;
      const id = (j.message.id || '') + (j.requestId || ''); if (id && seen.has(id)) continue; seen.add(id);
      claude.input += u.input_tokens || 0; claude.cacheRead += u.cache_read_input_tokens || 0; claude.cacheCreate += u.cache_creation_input_tokens || 0; claude.output += u.output_tokens || 0; claude.messages++; claude.models[j.message.model] = (claude.models[j.message.model] || 0) + 1; } };
  walk(path.join(os.homedir(), '.claude', 'projects'), 0);
  claude.prompt = claude.input + claude.cacheRead + claude.cacheCreate;
  // the user's own price list for the paid route (comments in the relay config): "$4 / $20" for claude-opus
  const cfg = fs.readFileSync('F:/Programming/williams-home-library/Factory/relay/config.yaml', 'utf8'), pm = cfg.match(/model_name: claude-opus\s*#\s*\$(\d+(?:\.\d+)?) \/ \$(\d+(?:\.\d+)?)/);
  const price = pm ? { in: Number(pm[1]), out: Number(pm[2]), from: 'Factory/relay/config.yaml, claude-opus' } : null;
  const homeTok = home.prompt + home.gen, paidTok = claude.prompt + claude.output;
  const data = { at: new Date().toISOString(), server: { api: snap.api, build: snap.build }, tpsNow: snap.tps, slots: snap.slots.map((s) => ({ id: s.id, phase: s.phase })), rtt: snap.link && snap.link.rttMs,
    home: { ...home, tokens: homeTok, coverage: day.coverage && { from: day.coverage.from, backfilled: day.coverage.backfilled } }, claude: { ...claude, tokens: paidTok, lastMin: snap.totals && snap.totals.paid && snap.totals.paid.lastMin },
    price, savedUsdUpperBound: price ? Math.round((home.prompt * price.in + home.gen * price.out) / 1e6 * 100) / 100 : null,
    homeShare: homeTok / (homeTok + paidTok),
    noData: [{ name: 'Anthropic API through the relay', why: 'the relay (LiteLLM on 127.0.0.1:4000) runs without a database, so it logs requests but not tokens', where: 'turn on its spend log or add a usage callback' },
             { name: 'Kiro', why: 'no readable local usage file found', where: "Kiro Crew's own credits page; a local export would feed this" }] };
  fs.writeFileSync(path.join(out, 'sources-data.json'), JSON.stringify(data, null, 1));
  const html = fs.readFileSync(path.join(__dirname, 'concept-sources.html'), 'utf8').replace('/*DATA*/null', JSON.stringify(data));
  fs.writeFileSync(path.join(out, 'sources.html'), html);
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })).newPage();
  await p.goto('file:///' + path.resolve(out, 'sources.html').replace(/\\/g, '/')); await p.waitForTimeout(800); await p.screenshot({ path: path.join(out, 'sources-frame.png') }); await b.close();
  console.log(JSON.stringify({ homeTok, paidTok, share: Math.round(data.homeShare * 1000) / 10, saved: data.savedUsdUpperBound, by: home.by, claudeModels: claude.models }));
})().catch((e) => { console.error('FAILED', e.message); process.exit(1); });
