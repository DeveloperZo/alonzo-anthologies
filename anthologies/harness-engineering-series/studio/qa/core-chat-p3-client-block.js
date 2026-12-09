// ---------- Main: one conversation; each message is routed to a bot that works in its own thread ----------
const mainEntries = () => (S.main && S.main.entries) || [];
function mainRowHTML() {
  const es = mainEntries(), last = es[es.length - 1], w = es.some((e) => e.state === 'waiting');
  const line = !last ? 'Just type. Studio picks the bot.' : last.state === 'waiting' ? 'Needs your answer' : last.state === 'running' ? 'Working...' : (last.result || last.text);
  return `<button class="li main" data-main="1" ${S.inMain ? 'aria-current="true"' : ''}><span class="dot ${w ? 'ask' : last && last.state === 'running' ? 'run' : 'ok'}" aria-hidden="true"></span><span><span class="t">Main</span><span class="s one">${esc(line)}</span></span></button>`;
}
function mainEntryHTML(e) {
  const b = botOf(e.bot), pend = S.approvals.filter((a) => a.run === e.thread);
  const ink = e.inkling && e.inkling.bot ? ` \u00b7 Inkling (logged, not used) suggests ${esc(e.inkling.bot)}` : '';
  const bad = e.state === 'failed' ? '<div class="statusline failed">Failed</div>' : e.state === 'stopped' || e.state === 'interrupted' ? '<div class="statusline stopped">Stopped</div>' : '';
  const body = pend.length ? pend.map((a) => `<div class="approval" role="alert">${apprBody(b, a)}${apprButtons(a.id)}</div>`).join('')
    : e.state === 'running' ? '<div class="thinking" role="status"><i></i><i></i><i></i><span>Working\u2026</span></div>'
    : `<div class="prose">${renderMarkdown(e.result || (e.state === 'finished' ? 'Done.' : ''))}</div>${bad}`;
  return `<article class="turn you"><span class="av you" aria-hidden="true">${ic('you')}</span><div><div class="who"><b>You</b><time>${clock(e.ts)}</time></div><div class="prose">${esc(e.text)}</div></div></article>
  <article class="turn bot" data-mentry="${esc(e.id)}">${av(b)}<div><div class="who"><b>${esc(e.botName || (b && b.name) || e.bot)}</b></div>
    <div class="routeline" title="Rule-based router. Inkling's own pick is only logged.">${e.rule === 'mention' ? 'You picked' : 'Picked'} ${esc(e.botName || e.bot)}: ${esc(e.why)}${ink}</div>
    <div class="flow">${body}</div>
    <div class="mact"><button class="btn sm" data-openthread="${esc(e.thread)}">Open thread</button>${e.changes ? `<span class="dim">${e.changes} file${e.changes === 1 ? '' : 's'} changed</span>` : ''}</div></div></article>`;
}
let _mainSig = '';
function renderMain(force) {
  if (!S.inMain) return;
  const es = mainEntries(), sig = JSON.stringify(es.map((e) => [e.id, e.state, e.result, e.inkling && e.inkling.bot])) + S.approvals.map((a) => a.id).join();
  $('#runhead').innerHTML = `<button class="btn ghost iconbtn mobonly" id="btn-list" aria-label="Show threads">${ic('menu')}</button><span class="av" aria-hidden="true">${ic('runs')}</span>
    <div class="ttl"><h1>Main</h1><div class="meta"><span>Type anything. Studio picks the bot, or write @name to choose one.</span></div></div>
    <button class="btn ghost iconbtn mid" id="btn-insp" aria-label="Show inspector" style="display:none">${ic('panel')}</button>`;
  $('#around').innerHTML = ''; setComposer(); renderInsp(null);
  if (!force && sig === _mainSig && $('#flow .col')) return; _mainSig = sig;
  const st = $('#stream'), atEnd = st.scrollHeight - st.scrollTop - st.clientHeight < 160 || !$('#flow .col');
  $('#flow').innerHTML = `<div class="col">${es.length ? es.map(mainEntryHTML).join('') : '<div class="start"><div><h2>What do you want done?</h2><p>Type below. Studio picks the bot and shows why. Each bot works in its own thread; Main shows the short result and a link to the full work.</p></div></div>'}</div>`;
  wireAppr($('#flow')); $$('#flow [data-openthread]').forEach((e) => e.onclick = () => openRun(e.dataset.openthread));
  if (atEnd) st.scrollTop = st.scrollHeight;
  drawRuns();
}
async function refreshMain(force) { try { S.main = await api('/api/main'); } catch { return; } if (S.inMain) renderMain(force); }
async function openMain() {
  S.inMain = true; S.run = null; sessionStorage.setItem('studio.run', 'main'); history.replaceState(null, '', location.pathname + location.search + '#runs');
  clearInterval(S.mainTimer); S.mainTimer = setInterval(() => refreshMain(), 2000);
  if (S.view !== 'runs') await setView('runs');
  await refreshMain(true); drawRuns(); $('#input').focus();
}
async function sendMain(text) {
  try { const e = await api('/api/main/send', 'POST', { message: text }); S.main = S.main || { entries: [] }; S.main.entries.push(e); renderMain(true); const st = $('#stream'); st.scrollTop = st.scrollHeight; }
  catch (x) { toast('Could not send: ' + x.message); $('#input').value = text; }
}
