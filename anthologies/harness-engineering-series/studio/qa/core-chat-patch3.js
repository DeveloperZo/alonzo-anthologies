// Phase 3 patch, step A (exact-text edits, each must match once): short status line, failed/stopped marker, test-bot hiding, phone strip.
const fs = require('fs');
function patch(file, edits) {
  let t = fs.readFileSync(file, 'utf8'); const crlf = t.includes('\r\n'); if (crlf) t = t.replace(/\r\n/g, '\n');
  for (const [a, b] of edits) { const n = t.split(a).length - 1; if (n !== 1) { console.error('NOT UNIQUE (' + n + '): ' + a.slice(0, 90)); process.exit(1); } t = t.replace(a, () => b); }
  fs.writeFileSync(file, crlf ? t.replace(/\n/g, '\r\n') : t); console.log('patched', file, edits.length);
}
// summaryHTML -> one muted status line (no box, no file list: the diff card and the folded steps row already say it)
let app = fs.readFileSync('public/app.js', 'utf8'); const crlf = app.includes('\r\n'); if (crlf) app = app.replace(/\r\n/g, '\n');
const a0 = app.indexOf('function summaryHTML('), a1 = app.indexOf('function startState()');
if (a0 < 0 || a1 < 0) { if (!app.includes('class="statusline"')) { console.error('summaryHTML markers missing'); process.exit(1); } }
else {
  const NEW = `function summaryHTML(M, state, started, ended) { // one muted line, not a box
  const fails = M.steps.filter((s) => s.d.bad).length;
  const word = state === 'finished' ? 'Finished' : state === 'failed' ? 'Failed' : 'Stopped';
  return \`<div class="statusline \${state}" aria-label="Run status">\${word}\${started && ended ? ' in ' + dur(new Date(ended) - new Date(started)) : ''}\${fails ? ' \\u00b7 ' + fails + ' step' + (fails === 1 ? '' : 's') + ' failed' : ''}</div>\`;
}
`;
  app = app.slice(0, a0) + NEW + app.slice(a1); fs.writeFileSync('public/app.js', crlf ? app.replace(/\n/g, '\r\n') : app);
}
patch('public/app.js', [
  ["const isTest = (t) => /^\\s*\\[test\\]/i.test(t.title || '');", "const isTest = (t) => /^\\s*\\[test\\]/i.test(t.title || '') || /^(test|qa)-/i.test(t.bot || ''); // [test] titles and test-* / qa-* bots"],
  ['<span class="s">${esc(botOf(t.bot).name)} \\u00b7 ${ago(t.updated)}</span></span></button>`; };', '<span class="s">${s === \'failed\' || s === \'stopped\' || s === \'interrupted\' ? `<span class="mk ${s}">${STATE_WORD[s]}</span> ` : \'\'}${esc(botOf(t.bot).name)} \\u00b7 ${ago(t.updated)}</span></span></button>`; };'],
  ['<span class="${fill == null ? \'wide\' : \'\'}">Context', '<span class="${fill == null ? \'wide\' : \'\'} nophone">Context'],
]);
