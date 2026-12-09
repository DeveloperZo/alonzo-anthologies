// One-off patch for the Chat phase (exact-text replacements, each must match exactly once). Run from the studio folder: node qa/core-chat-patch2.js
const fs = require('fs');
function patch(file, edits) {
  let t = fs.readFileSync(file, 'utf8'); const crlf = t.includes('\r\n'); if (crlf) t = t.replace(/\r\n/g, '\n');
  for (const [a, b] of edits) { const n = t.split(a).length - 1; if (n !== 1) { console.error('NOT UNIQUE (' + n + '): ' + a.slice(0, 80)); process.exit(1); } t = t.replace(a, () => b); }
  fs.writeFileSync(file, crlf ? t.replace(/\n/g, '\r\n') : t); console.log('patched', file, edits.length);
}
if (!fs.readFileSync('public/index.html', 'utf8').includes('aria-label="Chat"')) patch('public/index.html', [['aria-label="Runs"><i data-icon="runs"></i><span>Runs</span>', 'aria-label="Chat"><i data-icon="runs"></i><span>Chat</span>']]);
if (!fs.readFileSync('public/runmodel.js', 'utf8').includes("res.created ? 'Created' : 'Updated'")) patch('public/runmodel.js', [["d.verb = !res ? 'Writing' : c && c.r ? 'Updated' : 'Created';", "d.verb = !res ? 'Writing' : res.created ? 'Created' : 'Updated';"]]);
const NEWLIST = `    const f = S.filter || 'all'; const counts = {};
    const isTest = (t) => /^\\s*\\[test\\]/i.test(t.title || '');
    $$('[data-fc]').forEach((e) => { e.textContent = e.dataset.fc === 'test' ? (S.threads.filter(isTest).length || '') : ''; });
    const shown = S.threads.filter((t) => f === 'test' || !isTest(t)); // [test] threads are hidden unless the chip asks for them
    const GROUPS = [['waiting', 'Waiting on you'], ['running', 'Running'], ['idle', 'Idle']];
    const gOf = (t) => { const s = st(t); return s === 'waiting' || s === 'running' ? s : 'idle'; };
    const one = (t) => { const s = st(t), line = s === 'waiting' ? 'Needs your answer' : s === 'running' ? 'Working...' : (t.last || STATE_WORD[s] || s);
      return \`<button class="li" data-run="\${esc(t.id)}" data-bot="\${esc(t.bot)}" \${S.run && S.run.id === t.id ? 'aria-current="true"' : ''}>
        <span class="dot \${STATE_DOT[s] || ''}" aria-hidden="true"></span><span><span class="t">\${esc(cleanTitle(t.title))}</span>
        <span class="s one">\${esc(line)}</span><span class="s">\${esc(botOf(t.bot).name)} \\u00b7 \${ago(t.updated)}</span></span></button>\`; };
    B.innerHTML = shown.length ? GROUPS.map(([g, w]) => { const ts = shown.filter((t) => gOf(t) === g); return ts.length ? \`<div class="lgroup">\${w} <b>\${ts.length}</b></div>\` + ts.map(one).join('') : ''; }).join('')
      : \`<div class="lempty">\${S.threads.length ? 'Only [test] threads so far. Turn on "Include [test]" to see them.' : 'No threads yet. Press <b>New chat</b> or <kbd>N</kbd>.'}</div>\`;`;
let app = fs.readFileSync('public/app.js', 'utf8'); const crlf = app.includes('\r\n'); if (crlf) app = app.replace(/\r\n/g, '\n');
const i0 = app.indexOf("    const f = S.filter || 'all'; const counts = {};"), endMark = "No runs yet. Press <b>New run</b> or <kbd>N</kbd>.</div>';", i1 = app.indexOf(endMark);
if (i0 >= 0 && i1 >= 0) { app = app.slice(0, i0) + NEWLIST + app.slice(i1 + endMark.length); fs.writeFileSync('public/app.js', crlf ? app.replace(/\n/g, '\r\n') : app); } else if (!app.includes('const GROUPS = [')) { console.error('list block markers not found'); process.exit(1); }
patch('public/app.js', [
  ["listShell('Runs', ", "listShell('Threads', "],
  ['title="New run (N)">${ic(\'plus\')}New run</button>', 'title="New chat (N)">${ic(\'plus\')}New chat</button>'],
  ['<span class="sr">Search runs</span><input id="q" type="search" placeholder="Search runs', '<span class="sr">Search threads</span><input id="q" type="search" placeholder="Search threads'],
  ["const FILTERS = [['all', 'All'], ['waiting', 'Needs you'], ['running', 'Running'], ['failed', 'Failed']];", "const FILTERS = [['all', 'Chats'], ['test', 'Include [test]']];"],
  ["'<div class=\"lempty\">No runs match.</div>'", "'<div class=\"lempty\">No threads match.</div>'"],
  ["idle: 'Idle', new: 'New run' }", "idle: 'Idle', new: 'New chat' }"],
  ["if (!r) return 'New run';", "if (!r) return 'New chat';"],
  ["S.run ? 'Continue this run", "S.run ? `Message ${S.bot ? S.bot.name : 'the bot'}, or @mention another bot` + '"],
  ["`Tell ${S.bot ? S.bot.name : 'the bot'} what to do", "`Ask anything. @mention a bot, or ${S.bot ? S.bot.name : 'the bot'} takes it"],
  ["'Bot for this run. Change it from New run.'", "'Bot for this chat. @mention another bot to switch, or press New chat.'"],
  ["const recent = [...rest.filter((t) => t.bot === S.run.bot), ...rest.filter((t) => t.bot !== S.run.bot)].slice(0, 6);", "const recent = []; // no 'Resume a recent run' cards: they repeat the thread list (plan v7)"],
  ["Other runs ${urgent.some", "Other chats ${urgent.some"],
  ["const recent = S.threads.slice(0, 4);", "const recent = [];"],
  ["<h2>Start a run</h2><p>Pick a bot, then tell it what to do below. It works in the repo shown with its name.</p>", "<h2>What do you want done?</h2><p>Type below. Start with @name to pick a bot, or choose one here. It works in the repo shown with its name.</p>"],
  ["await setView(VIEWS.includes(h) ? h : 'viewport')", "await setView(VIEWS.includes(h) ? h : 'runs')"],
  ["const t = S.threads.find((x) => x.id === last) || S.threads[0];", "const t = S.threads.find((x) => x.id === last) || null;"],
  ["else S.bot = S.bots[0] || null;", "else S.bot = (S.threads[0] && botOf(S.threads[0].bot)) || S.bots[0] || null;"],
  ["function stepsHTML(items) { return `<div class=\"steps\" data-job=\"J1\">${items.map(stepHTML).join('')}</div>`; }",
   "function stepsHTML(items) { // steps fold into one \"N steps\" row; a step still running or waiting keeps it open\n  const n = items.reduce((a, s) => a + (s.group ? s.items.length : 1), 0), live = items.some((s) => !s.group && s.d && s.d.live);\n  return `<details class=\"stepsfold\" ${live || S.expand ? 'open' : ''}><summary>${n} step${n === 1 ? '' : 's'}</summary><div class=\"steps\" data-job=\"J1\">${items.map(stepHTML).join('')}</div></details>`; }"],
  ["if (!steps) { steps = document.createElement('div'); steps.className = 'steps'; steps.dataset.job = 'J1'; flow.append(steps); }",
   "if (!steps) { steps = document.createElement('div'); steps.className = 'steps'; steps.dataset.job = 'J1'; const fd = document.createElement('details'); fd.className = 'stepsfold'; fd.innerHTML = '<summary></summary>'; fd.append(steps); flow.append(fd); }"],
  ["steps.append(node); open.push({ s, node });", "steps.append(node); open.push({ s, node }); { const sm = steps.parentElement.firstElementChild, k = steps.children.length; sm.textContent = k + (k === 1 ? ' step, running' : ' steps, running'); }"],
  ['${r ? `<div class="ihead" data-job="J7">RUN FACTS</div><dl class="kv">', '${r ? `<details class="detail-t" data-job="J7"><summary class="ihead">DETAILS</summary><dl class="kv">'],
  ["${memUsed(r.recalled)}</dd></dl>` : ''}", "${memUsed(r.recalled)}</dd></dl></details>` : ''}"],
]);

