// Phase 3 patch, step C: Main in the client. Exact-text edits; each anchor must match once.
const fs = require('fs');
let t = fs.readFileSync('public/app.js', 'utf8'); const crlf = t.includes('\r\n'); if (crlf) t = t.replace(/\r\n/g, '\n');
if (t.includes('function renderMain(')) { console.log('already patched'); process.exit(0); }
const once = (a, b) => { const n = t.split(a).length - 1; if (n !== 1) { console.error('NOT UNIQUE (' + n + '): ' + a.slice(0, 100)); process.exit(1); } t = t.replace(a, () => b); };
once('// a thread the server is still running (this page was reloaded or opened elsewhere): join its stream', fs.readFileSync('qa/core-chat-p3-client-block.js', 'utf8') + '// a thread the server is still running (this page was reloaded or opened elsewhere): join its stream');
once('function renderRun() {', 'function renderRun() {\n  if (S.inMain) return renderMain(true);');
once('function setComposer() {\n  const running = !!S.live, c = $(\'#composer\');', 'function setComposer() {\n  const running = !!S.live && !S.inMain, c = $(\'#composer\'); $(\'#cbot\').hidden = !!S.inMain; $(\'#model-pick\').hidden = !!S.inMain;');
once("$('#input').placeholder = running ?", "$('#input').placeholder = S.inMain ? 'Ask anything. Studio picks the bot, or @mention one.' : running ?");
once("if (!t || S.live) return; $('#input').value = ''; grow(); send(t);", "if (!t || (S.live && !S.inMain)) return; $('#input').value = ''; grow(); if (S.inMain) sendMain(t); else send(t);");
once('async function openRun(id) {', 'async function openRun(id) {\n  S.inMain = false; clearInterval(S.mainTimer);');
once('function newRun(botId) {', 'function newRun(botId) {\n  S.inMain = false; clearInterval(S.mainTimer);');
once('B.innerHTML = shown.length ? GROUPS.map(', 'B.innerHTML = mainRowHTML() + (shown.length ? GROUPS.map(');
once("'No threads yet. Press <b>New chat</b> or <kbd>N</kbd>.'}</div>`;", "'No threads yet. Press <b>New chat</b> or <kbd>N</kbd>.'}</div>`);");
once("$$('#lbody [data-run]').forEach((e) => e.onclick = () => openRun(e.dataset.run));", "$$('#lbody [data-run]').forEach((e) => e.onclick = () => openRun(e.dataset.run));\n  $$('#lbody [data-main]').forEach((e) => e.onclick = openMain);");
// landing: Main unless this tab was on a thread, or a thread that is not a Main thread needs you
once("const t = S.threads.find((x) => x.id === last) || S.threads.find((x) => x.state === 'waiting' || x.state === 'running') || null; // a fresh tab lands on the chat that needs you, else a new chat",
  "try { S.main = await api('/api/main'); } catch { S.main = { entries: [] }; }\n  const mainIds = new Set(mainEntries().map((e) => e.thread));\n  const t = last === 'main' ? null : S.threads.find((x) => x.id === last) || S.threads.find((x) => (x.state === 'waiting' || x.state === 'running') && !mainIds.has(x.id)) || null; // Main is home; a fresh tab goes straight to a non-Main chat that needs you\n  S.inMain = !t; if (S.inMain) { clearInterval(S.mainTimer); S.mainTimer = setInterval(() => refreshMain(), 2000); }");
once("await loadModels(); maybeAttach();", "await loadModels(); maybeAttach(); setInterval(() => { if (!S.inMain && !S.live) maybeAttach(); }, 4000);");
fs.writeFileSync('public/app.js', crlf ? t.replace(/\n/g, '\r\n') : t); console.log('patched public/app.js');
