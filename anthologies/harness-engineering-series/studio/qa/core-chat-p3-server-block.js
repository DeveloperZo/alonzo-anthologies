// ---------- runs owned by the server (page-independent), the Main conversation, and re-attach after a restart ----------
// A run is started here and keeps going when no page watches it. `res` (optional) is the first page to watch; `resume` re-attaches to an
// OpenCode session a restart cut off.
function startRun(t, bot, message, res, resume = false) {
  const L = { ac: new AbortController(), buf: [], subs: new Set() }; LIVE.set(t.id, L);
  if (res) { L.subs.add(res); res.on('close', () => L.subs.delete(res)); }
  const send = (ev, d) => { const s = `event: ${ev}\ndata: ${JSON.stringify(d)}\n\n`; if (L.buf.length < 5000) L.buf.push(s); for (const r of L.subs) if (!r.writableEnded) r.write(s); };
  L.done = (async () => {
    try { await chat(t, bot, message, send, L.ac.signal, true, resume); } catch (e) { send('error', { message: String(e.message) }); }
    LIVE.delete(t.id); for (const r of L.subs) r.end();
    try { finishMain(t.id); } catch {}
  })();
  return L;
}
function resumeLive() { // boot: a thread file with `live` set was running when Studio stopped
  const dir = path.join(DATA, 'threads');
  for (const f of fs.readdirSync(dir)) {
    const t = readJson(path.join(dir, f)); if (!t || !t.live || LIVE.has(t.id)) continue;
    const bot = getBot(t.bot), engine = bot && pickEngine(bot);
    if (!bot || !engine || engine.name !== 'opencode' || !t.ocSession) { delete t.live; t.state = 'interrupted'; saveThread(t); try { finishMain(t.id); } catch {} continue; }
    startRun(t, bot, null, null, true);
  }
}
// Main: one conversation. Each message is routed to a bot, which runs it in its own thread; Main keeps the pick, the reason and a short result.
const mainFile = () => path.join(DATA, 'main.json');
const getMain = () => readJson(mainFile(), { entries: [] });
const saveMain = (m) => writeJson(mainFile(), m);
// shortcut: keyword rules, not a model. Inkling's decision_maker (shadow mode) logs its own suggestion for each thread beside this pick, so the
// two can be compared; it never chooses. Upgrade: switch the pick to Inkling when its agreement rate is good and the owner says so.
function routeMessage(text) {
  const bots = listBots().filter((b) => !/^(test|qa)-/i.test(b.id)), byId = (id) => bots.find((b) => b.id === id);
  const at = String(text).match(/^@([\w-]+)\s+([\s\S]+)/);
  if (at) { const b = bots.find((x) => x.id === at[1].toLowerCase() || String(x.name).toLowerCase() === at[1].toLowerCase()); if (b) return { bot: b.id, text: at[2], why: `you wrote @${at[1]}`, rule: 'mention' }; }
  const RULES = [
    ['scribe', /\b(write|draft|compose|document|doc|note|notes|page|diagram|checklist|essay|summari[sz]e|summary|artifact|html)\b/i, 'it asks for writing or a page'],
    ['builder', /\b(code|bug|fix|refactor|implement|function|script|create (a |the )?file|edit|rename|compile|commit|unit tests?)\b/i, 'it asks for a change to files or code'],
  ];
  for (const [id, re, why] of RULES) if (byId(id) && re.test(text)) return { bot: id, text, why, rule: id };
  const d = byId('habanero') || bots[0]; return { bot: d.id, text, why: 'a general request, so the default bot', rule: 'default' };
}
const INKLING_LOG = process.env.INKLING_LOG || 'F:\\Programming\\williams-home-library\\mac-studio\\shadow\\inkling-shadow.jsonl';
function inklingFor(threadId) { // the shadow worker's logged suggestion for this thread's first message, if it has run yet (read-only)
  try {
    const st = fs.statSync(INKLING_LOG), n = Math.min(st.size, 600000), fd = fs.openSync(INKLING_LOG, 'r'), b = Buffer.alloc(n); fs.readSync(fd, b, 0, n, st.size - n); fs.closeSync(fd);
    const id = `studio:${threadId}:0`; const ln = b.toString('utf8').split('\n').reverse().find((l) => l.includes(id)); if (!ln) return null;
    const j = JSON.parse(ln); return { bot: j.inkling && j.inkling.bot, reason: j.inkling && j.inkling.reason, agree: j.agree };
  } catch { return null; }
}
function finishMain(threadId) { // a routed run ended: store its short result
  const m = getMain(); let hit = false; const t = getThread(threadId);
  for (const e of m.entries) if (e.thread === threadId && (e.state === 'running' || e.state === 'waiting')) { hit = true; e.state = (t && t.state) || 'finished'; e.result = t ? lastReply(t, 320) : ''; e.changes = t && t.changes ? t.changes.length : 0; e.ended = new Date().toISOString(); }
  if (hit) saveMain(m);
}
