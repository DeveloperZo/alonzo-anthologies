'use strict';
// Studio IHE client. The run is the centre (DESIGN.md section 1). Reads only real routes; anything the backend
// does not have yet says "not available yet" and is requested in UI-NEEDS.md.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const api = async (url, method = 'GET', body) => {
  const r = await fetch(url, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'HTTP ' + r.status); return j;
};
const NA = '<span class="nb" title="The backend does not supply this yet (UI-NEEDS.md)">not available yet</span>';

// ---------- icons (inline SVG, 24 grid, stroke) ----------
const ICON = {
  runs: '<path d="M4 6h16M4 12h10M4 18h7"/><circle cx="18" cy="16" r="3"/>',
  bot: '<rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 3v4M9 12h.01M15 12h.01M9 16h6"/>',
  system: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="8" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M8.3 6.7l7.2 1M7.2 8.2l3.6 7.6M16.9 10.3l-3.8 5.6"/>',
  viewport: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h3l2-4 3 8 2-5 1.5 1H20.5"/>',
  factory: '<path d="M3.5 20.5v-9l5 3v-3l5 3v-3l5 3v-9h2v15z"/><path d="M3.5 20.5h17"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  box: '<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>',
  folder: '<path d="M3.5 6.5a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  send: '<path d="M5 12h13M13 6l6 6-6 6"/>', stop: '<rect x="7" y="7" width="10" height="10" rx="1.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
  write: '<path d="M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5z"/><path d="M14 3.5v5h5M12 12v6M9 15h6"/>',
  read: '<path d="M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5z"/><path d="M14 3.5v5h5M9 13h6M9 17h4"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  list: '<path d="M3.5 6.5a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
  cmd: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="m7 10 3 2.5L7 15M12.5 15H17"/>',
  mem: '<path d="M9 4.5a3 3 0 0 0-3 3 3 3 0 0 0-1.5 5.5A3 3 0 0 0 9 18.5h1V4.5zM15 4.5a3 3 0 0 1 3 3 3 3 0 0 1 1.5 5.5 3 3 0 0 1-4.5 5.5h-1V4.5z"/>',
  art: '<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>',
  web: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 3 2.5 14 0 17M12 3.5c-2.5 3-2.5 14 0 17"/>',
  tool: '<path d="M14.5 6.5a4 4 0 0 0 5 5l-8 8a2 2 0 0 1-3-3l8-8a4 4 0 0 0-2-2z"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', chev: '<path d="m9 6 6 6-6 6"/>',
  ext: '<path d="M14 4.5h5.5V10M19.5 4.5 11 13M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/>',
  shield: '<path d="M12 3.5 19 6v6c0 4.5-3 7.5-7 8.5-4-1-7-4-7-8.5V6z"/>', cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9.5 2.5v3.5M14.5 2.5v3.5M9.5 18v3.5M14.5 18v3.5M2.5 9.5H6M2.5 14.5H6M18 9.5h3.5M18 14.5h3.5"/>',
  you: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c1-3.5 3.8-5.5 7-5.5s6 2 7 5.5"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', panel: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M14.5 4.5v15"/>',
  branch: '<circle cx="6" cy="5.5" r="2"/><circle cx="6" cy="18.5" r="2"/><circle cx="18" cy="8.5" r="2"/><path d="M6 7.5v9M18 10.5c0 4-6 3-11.5 6"/>',
};
const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[n] || ICON.tool}</svg>`;
const paintIcons = (r = document) => $$('i[data-icon]', r).forEach((i) => { if (!i.firstChild) i.innerHTML = ic(i.dataset.icon); });

// ---------- state ----------
const S = { settings: {}, health: {}, bots: [], tools: [], engines: [], threads: [], arts: [], sched: [], view: 'runs', run: null, bot: null,
  live: null, approvals: [], usage: null, tab: 'changes', models: [], notes: [] };
const BOOT = new URLSearchParams(location.search);
const BOOT_HASH = location.hash.slice(1);
const VIEWS = ['runs', 'viewport', 'factory', 'bots', 'system', 'schedule', 'artifacts', 'repos', 'settings'];
// Run states from the server (API.md: thread.state, run.state event) plus derived fallbacks; always shown as a word.
const STATE_WORD = { running: 'Running', waiting: 'Waiting for you', finished: 'Finished', failed: 'Failed', stopped: 'Stopped', interrupted: 'Stopped', idle: 'Idle', new: 'New chat' };
const STATE_PILL = { running: 'run', waiting: 'ask', finished: 'ok', failed: 'bad' };
const STATE_DOT = { running: 'run', waiting: 'ask', finished: 'ok', failed: 'bad' };
const FILTERS = [['all', 'Chats'], ['test', 'Include [test]']];

// Titles are free text from the server (a scheduled run starts with an alarm-clock emoji): strip pictographs, name blanks.
const cleanTitle = (s) => { s = String(s || '').replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '').trim(); return !s || s === 'New thread' ? 'Untitled chat' : s; };
const initials = (name) => { const w = String(name || '?').replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/); return ((w[0] || '?')[0] + (w[1] ? w[1][0] : (w[0] || '')[1] || '')).toUpperCase(); };
const hue = (id) => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return 'h' + (h % 4); };
const av = (b, cls = '') => `<span class="av ${cls} ${hue(b && b.id)}" aria-hidden="true">${esc(initials(b && b.name))}</span>`;
const botOf = (id) => S.bots.find((b) => b.id === id) || { id, name: id || 'Bot' };
const rootOf = (b) => (b && b.root) || S.health.root || '';
const base = (p) => String(p || '').split(/[\\/]/).filter(Boolean).pop() || String(p || '');
const ago = (ts) => { if (!ts) return ''; const s = (Date.now() - new Date(ts)) / 1000; if (s < 60) return 'now'; if (s < 3600) return Math.round(s / 60) + 'm ago'; if (s < 86400) return Math.round(s / 3600) + 'h ago'; return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); };
const clock = (ts) => ts ? new Date(ts).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : '';
const dur = (ms) => { if (!(ms >= 0)) return ''; const s = Math.round(ms / 1000); return s < 60 ? s + 's' : Math.floor(s / 60) + 'm ' + (s % 60) + 's'; };
const fmtK = (n) => n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(n);
const toast = (t) => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 1800); };
const ide = () => S.settings.ide === 'kiro' ? 'kiro' : 'vscode';
const ideName = () => ide() === 'kiro' ? 'Kiro' : 'VS Code';
const ideHref = (p, line) => ideLink(absPath(rootOf(S.bot), p), line, ide());

// ---------- theme ----------
function applyTheme() {
  const t = BOOT.get('theme') || S.settings.theme || 'dark'; // ?theme= is a per-tab preview for screenshots; never saved
  document.documentElement.dataset.theme = t === 'light' ? 'light' : 'dark';
  if (S.settings.accent && !BOOT.get('theme')) document.documentElement.style.setProperty('--ac', S.settings.accent);
  $('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
}

// ---------- navigation ----------
// Chat and Bots retired to Hermes: hidden unless settings.showChatBots is true (PUT /api/settings {"showChatBots": true} brings them back). Code kept.
const chatBotsOn = () => !!(S.settings && S.settings.showChatBots);
function applyChatBots() { $$('#rail .rl[data-view="runs"], #rail .rl[data-view="bots"]').forEach((b) => { b.hidden = !chatBotsOn(); }); }
async function setView(v, opts = {}) {
  if (!VIEWS.includes(v)) v = 'runs';
  if (!chatBotsOn() && (v === 'runs' || v === 'bots')) v = 'viewport'; // chat and agents moved to Hermes (owner, 2026-12-09)
  S.view = v; $('#app').dataset.view = v; $('#app').classList.remove('list-open');
  if (location.hash.slice(1) !== v) history.replaceState(null, '', location.pathname + location.search + '#' + v);
  $$('#rail .rl[data-view]').forEach((b) => b.toggleAttribute('aria-current', b.dataset.view === v) || (b.dataset.view === v && b.setAttribute('aria-current', 'page')));
  $$('#rail .rl[data-view]').forEach((b) => { if (b.dataset.view === v) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  $('#run').hidden = v !== 'runs'; $('#page').hidden = v === 'runs';
  renderList();
  if (v === 'runs') renderRun(); else await (PAGES[v] || (() => {}))(opts);
}
async function refresh() {
  const [th, ar, sc] = await Promise.all([api('/api/threads'), api('/api/artifacts'), api('/api/schedule')]);
  S.threads = th; S.arts = ar; S.sched = sc;
  $('#n-runs').textContent = ''; $('#n-artifacts').textContent = ar.length || ''; $('#n-schedule').textContent = sc.filter((x) => x.enabled).length || '';
}

// ---------- list column ----------
function listShell(title, actions = '', search = '') {
  return `<div class="lhead"><h2>${title}</h2><span class="grow"></span>${actions}</div>${search}<div class="lbody" id="lbody"></div>`;
}
function renderList() {
  const L = $('#list'), v = S.view;
  if (v === 'runs') {
    L.innerHTML = listShell('Threads', `<button class="btn sm primary" id="btn-new" data-job="J4" aria-keyshortcuts="n" title="New chat (N)">${ic('plus')}New chat</button>`,
      `<label class="lsearch" data-job="J8">${ic('search')}<span class="sr">Search threads</span><input id="q" type="search" placeholder="Search threads…" autocomplete="off" aria-keyshortcuts="Control+K"><kbd>Ctrl K</kbd></label>`);
    $('#btn-new').onclick = () => newRun();
    $('#q').oninput = onSearch;
    $('#lbody').insertAdjacentHTML('beforebegin', `<div class="filters" role="group" aria-label="Show threads" data-job="J5">${FILTERS.map(([k, w]) => `<button class="fchip" data-f="${k}" aria-pressed="${(S.filter || 'all') === k}">${w}<b data-fc="${k}"></b></button>`).join('')}</div>`);
    $$('.filters [data-f]').forEach((e) => e.onclick = () => { S.filter = e.dataset.f; $$('.filters [data-f]').forEach((x) => x.setAttribute('aria-pressed', x === e)); drawRuns(); });
    drawRuns();
  } else if (v === 'bots') {
    L.innerHTML = listShell('Bots', `<button class="btn sm" id="btn-newbot">${ic('plus')}New bot</button>`);
    $('#btn-newbot').onclick = () => PAGES.bots({ id: null });
    $('#lbody').innerHTML = S.bots.map((b) => `<button class="li" data-bot="${esc(b.id)}" ${S.bot && S.bot.id === b.id ? 'aria-current="true"' : ''}>${av(b)}<span><span class="t">${esc(b.name)}</span><span class="s">${esc(b.engine || S.settings.engine || 'direct')} · ${esc(b.model || S.settings.model)}</span></span></button>`).join('');
    $$('#lbody [data-bot]').forEach((e) => e.onclick = () => { S.bot = botOf(e.dataset.bot); renderList(); PAGES.bots({ id: e.dataset.bot }); });
  } else if (v === 'artifacts') {
    L.innerHTML = listShell('Artifacts');
    $('#lbody').innerHTML = S.arts.length ? S.arts.map((a) => `<button class="li" data-art="${esc(a.id)}">${ic('box')}<span><span class="t">${esc(a.title)}</span><span class="s">${esc(a.type)} · v${a.current} · ${ago(a.updated)}</span></span></button>`).join('')
      : '<div class="lempty">No artifacts yet. A bot with <code>save_artifact</code> makes them, for example Scribe.</div>';
    $$('#lbody [data-art]').forEach((e) => e.onclick = () => PAGES.artifacts({ id: e.dataset.art }));
  } else if (v === 'schedule') {
    L.innerHTML = listShell('Schedule');
    $('#lbody').innerHTML = S.sched.length ? S.sched.map((i) => `<div class="li" style="cursor:default"><span class="dot ${i.enabled ? 'run' : ''}"></span><span><span class="t">${esc(i.prompt)}</span><span class="s">${esc(botOf(i.bot).name)} · every ${i.everyMinutes} min · ${i.enabled ? 'on' : 'paused'}</span></span></div>`).join('')
      : '<div class="lempty">Nothing scheduled. Add a timed run on the right.</div>';
  } else if (v === 'repos') {
    L.innerHTML = listShell('Repos'); $('#lbody').innerHTML = '<div class="lempty">Loading repos…</div>';
    api('/api/projects').then((p) => {
      const cur = rootOf(S.bot); const row = (x, icn) => `<button class="li" data-root="${esc(x.path)}" ${cur === x.path ? 'aria-current="true"' : ''}>${ic(icn)}<span><span class="t">${esc(x.name)}</span><span class="s">${esc(x.path)}</span></span></button>`;
      $('#lbody').innerHTML = `<div class="lgroup">Saved · ${p.favourites.length}</div>${p.favourites.map((x) => row(x, 'folder')).join('') || '<div class="lempty">None saved yet.</div>'}<div class="lgroup">Git repos found · ${p.git.length}</div>${p.git.map((x) => row(x, 'branch')).join('')}`;
      $$('#lbody [data-root]').forEach((e) => e.onclick = () => PAGES.repos({ pick: e.dataset.root }));
    }).catch((e) => { $('#lbody').innerHTML = `<div class="lempty">Could not list repos: ${esc(e.message)}</div>`; });
  } else L.innerHTML = '';
}
function drawRuns(hits) {
  const B = $('#lbody'); if (!B) return;
  if (hits) {
    B.innerHTML = hits.length ? hits.map((h) => `<button class="li" data-run="${esc(h.thread)}" data-bot="${esc(h.bot)}">${av(botOf(h.bot), 'sm')}<span><span class="t">${esc(cleanTitle(h.title))}</span><span class="s">${esc(h.role === 'user' ? 'You' : botOf(h.bot).name)}: ${esc(h.snippet)}</span></span></button>`).join('') : '<div class="lempty">No threads match.</div>';
  } else {
    const st = (t) => (S.live && S.live.id === t.id ? (S.live.state || 'running') : S.approvals.some((a) => a.run === t.id) ? 'waiting' : t.state || 'idle');
    const f = S.filter || 'all'; const counts = {};
    const isTest = (t) => /^\s*\[test\]/i.test(t.title || '') || /^(test|qa)-/i.test(t.bot || ''); // [test] titles and test-* / qa-* bots
    $$('[data-fc]').forEach((e) => { e.textContent = e.dataset.fc === 'test' ? (S.threads.filter(isTest).length || '') : ''; });
    const shown = S.threads.filter((t) => f === 'test' || !isTest(t) || st(t) === 'waiting' || st(t) === 'running'); // never hide a [test] thread that is running or needs you // [test] threads are hidden unless the chip asks for them
    const GROUPS = [['waiting', 'Waiting on you'], ['running', 'Running'], ['idle', 'Idle']];
    const gOf = (t) => { const s = st(t); return s === 'waiting' || s === 'running' ? s : 'idle'; };
    const one = (t) => { const s = st(t), line = s === 'waiting' ? 'Needs your answer' : s === 'running' ? 'Working...' : (t.last || STATE_WORD[s] || s);
      return `<button class="li" data-run="${esc(t.id)}" data-bot="${esc(t.bot)}" ${S.run && S.run.id === t.id ? 'aria-current="true"' : ''}>
        <span class="dot ${STATE_DOT[s] || ''}" aria-hidden="true"></span><span><span class="t">${esc(cleanTitle(t.title))}</span>
        <span class="s one">${esc(line)}</span><span class="s">${s === 'failed' || s === 'stopped' || s === 'interrupted' ? `<span class="mk ${s}">${STATE_WORD[s]}</span> ` : ''}${esc(botOf(t.bot).name)} \u00b7 ${ago(t.updated)}</span></span></button>`; };
    B.innerHTML = mainRowHTML() + (shown.length ? GROUPS.map(([g, w]) => { const ts = shown.filter((t) => gOf(t) === g); return ts.length ? `<div class="lgroup">${w} <b>${ts.length}</b></div>` + ts.slice(0, g === 'idle' && !S.idleAll ? 40 : 1e9).map(one).join('') + (g === 'idle' && !S.idleAll && ts.length > 40 ? `<button class="btn sm" data-more="1" style="margin:8px">Show all ${ts.length}</button>` : '') : ''; }).join('')
      : `<div class="lempty">${S.threads.length ? 'Only [test] threads so far. Turn on "Include [test]" to see them.' : 'No threads yet. Press <b>New chat</b> or <kbd>N</kbd>.'}</div>`);
  }
  $$('#lbody [data-run]').forEach((e) => e.onclick = () => openRun(e.dataset.run));
  $$('#lbody [data-main]').forEach((e) => e.onclick = openMain);
  $$('#lbody [data-more]').forEach((e) => e.onclick = () => { S.idleAll = true; drawRuns(); });
}
let _q; function onSearch(e) {
  clearTimeout(_q); const q = e.target.value.trim();
  _q = setTimeout(async () => { if (q.length < 2) return drawRuns(); try { drawRuns(await api('/api/search?q=' + encodeURIComponent(q))); } catch (x) { $('#lbody').innerHTML = `<div class="lempty">Search failed: ${esc(x.message)}</div>`; } }, 220);
}

// ---------- runs ----------
async function loadRun(id) {
  const [r, u] = await Promise.all([api('/api/threads/' + id), api(`/api/threads/${id}/usage`).catch(() => null)]);
  r.usageSum = u; return r;
}
async function openRun(id) {
  S.inMain = false; clearInterval(S.mainTimer);
  S.run = await loadRun(id); S.bot = botOf(S.run.bot);
  history.replaceState(null, '', location.pathname + location.search + '#runs');
  sessionStorage.setItem('studio.run', id);
  if (S.view !== 'runs') await setView('runs'); else { drawRuns(); renderRun(); }
  maybeAttach();
}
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
// a thread the server is still running (this page was reloaded or opened elsewhere): join its stream
function maybeAttach() { const t = S.run && S.threads.find((x) => x.id === S.run.id); if (!S.live && t && (t.state === 'running' || t.state === 'waiting') && S.view === 'runs') send(null, true).catch(() => {}); }
function newRun(botId) {
  S.inMain = false; clearInterval(S.mainTimer);
  S.run = null; if (botId) S.bot = botOf(botId); if (S.view !== 'runs') setView('runs'); else { drawRuns(); renderRun(); }
  $('#input').focus();
}

// ---------- the run (centre) ----------
function renderRun() {
  if (S.inMain) return renderMain(true);
  const r = S.run, b = S.bot || S.bots[0], live = S.live && r && S.live.id === r.id;
  const model = (r && r.model) || (b && b.model) || S.settings.model;
  const M = r ? RunModel.deriveRun(r.messages) : null;
  // state: the server's (thread.state, API.md) wins; the derived one is only a fallback for an old thread
  const srv = r && r.state && r.state !== 'idle' ? r.state : null;
  const state = live ? (S.live.state || 'running') : S.approvals.some((a) => r && a.run === r.id) ? 'waiting' : srv || (M ? M.state : 'new');
  const pill = STATE_PILL[state] || '';
  const label = STATE_WORD[state] || 'Idle';
  const started = r && r.messages[0] && r.messages[0].ts, ended = r && r.updated;
  const tok = S.usage && r && S.usage.run === r.id ? S.usage : null;
  $('#runhead').innerHTML = `
    <button class="btn ghost iconbtn mobonly" id="btn-list" aria-label="Show threads">${ic('menu')}</button>
    ${av(b)}
    <div class="ttl"><h1 title="${esc(fullTitle(r))}">${esc(fullTitle(r))}</h1>
      <div class="meta"><span class="pill ${pill}" data-job="J1">${esc(label)}</span>
        <span>${esc(b ? b.name : 'no bot')}</span>
        <span class="wide" title="${esc(rootOf(b))}">${ic('folder')}<a href="${esc(ideLink(rootOf(b), 0, ide()))}" title="Open the repo in ${ideName()}">${esc(base(rootOf(b)) || 'workspace')}</a></span>
        <span class="wide">${ic('cpu')}${esc(model)}</span>
        ${started ? `<span title="${live ? 'Time this turn has been running' : 'Elapsed from first instruction to last update'}">${ic('clock')}<span id="elapsed">${live ? dur(Date.now() - S.live.t0) : dur(new Date(ended) - new Date(started))}</span></span>` : ''}
        ${r ? `<span class="wide" title="Prompt + output tokens stored for this run's thread (GET /api/threads/<id>/usage)">${tok ? fmtK(tok.total) + ' tokens' : r.usageSum && r.usageSum.calls ? fmtK(r.usageSum.prompt + r.usageSum.output) + ' tokens' : r.usageSum ? 'no tokens recorded' : ''}</span>` : ''}
      </div></div>
    ${M && M.steps.length ? `<button class="btn ghost sm" id="btn-detail" aria-pressed="${!!S.expand}" title="Show every step's tool, arguments and result">${S.expand ? 'Hide details' : 'Show details'}</button>` : ''}
    <button class="btn ghost iconbtn mid" id="btn-insp" aria-label="Show inspector" style="display:none">${ic('panel')}</button>`;
  $('#btn-list') && ($('#btn-list').onclick = () => $('#app').classList.toggle('list-open'));
  $('#btn-detail') && ($('#btn-detail').onclick = () => { S.expand = !S.expand; renderRun(); });
  $('#btn-insp') && ($('#btn-insp').onclick = () => $('#app').classList.toggle('insp-open'));
  // composer chrome
  $('#cbot').innerHTML = b ? `${av(b)}${esc(b.name)}` : 'no bot';
  $('#cbot').title = 'Bot for this chat. @mention another bot to switch, or press New chat.';
  const st = $('#stream'), fl = $('#flow');
  if (!r) { fl.innerHTML = startState(); wireStart(); }
  else {
    // approvals waiting on this run from another tab or a reload: shown inline where the run stopped (GET /api/approvals)
    const waitHere = live ? [] : S.approvals.filter((a) => a.run === r.id);
    fl.innerHTML = `<div class="col">${M.turns.map((t) => turnHTML(t, b)).join('')}${live ? '' : (r.changes || []).map(changeCardHTML).join('')}${live ? '' : memChipHTML(r.recalled)}${waitHere.map((a) => `<div class="approval" role="alert">${apprBody(b, a)}${apprButtons(a.id)}</div>`).join('')}${!live && !waitHere.length && M.steps.length ? summaryHTML(M, state, started, ended) : ''}</div>`;
    wireAppr(fl);
    wireStream(st);
    if (live) st.querySelector('.col').append(S.live.el);
  }
  renderAround();
  st.scrollTop = st.scrollHeight;
  renderInsp(M);
  setComposer();
}
// Fills the space under a short run with runs that need a decision: waiting ones first (J2), then running (J5),
// then this bot's recent runs to resume (J4, J8). Shown only while the run fits on screen; a long run keeps the
// composer pinned and shows nothing here. Every card is a real thread from GET /api/threads.
function renderAround() {
  const A = $('#around'), st = $('#stream'); A.innerHTML = '';
  if (S.view !== 'runs' || !S.run) return;
  if (st.scrollHeight > st.clientHeight + 4) return;
  const cur = S.run.id, waitIds = new Set(S.approvals.map((a) => a.run));
  const stOf = (t) => (waitIds.has(t.id) ? 'waiting' : t.state || 'idle');
  const others = S.threads.filter((t) => t.id !== cur);
  const urgent = others.filter((t) => ['waiting', 'running'].includes(stOf(t))).sort((a, b) => (stOf(a) === 'waiting' ? -1 : 1) - (stOf(b) === 'waiting' ? -1 : 1));
  const rest = others.filter((t) => !urgent.includes(t));
  const recent = []; // no 'Resume a recent run' cards: they repeat the thread list (plan v7) // this bot first
  const card = (t) => { const s = stOf(t); return `<button class="card" data-around="${esc(t.id)}">${av(botOf(t.bot), 'sm')}<span><span class="t">${esc(cleanTitle(t.title))}</span><span class="s"><span class="sw-${STATE_DOT[s] || 'n'}">${esc(STATE_WORD[s] || s)}</span> · ${esc(botOf(t.bot).name)} · ${ago(t.updated)}</span></span></button>`; };
  A.innerHTML = (urgent.length ? `<div data-job="J2"><p class="section-t">Other chats ${urgent.some((t) => stOf(t) === 'waiting') ? 'that need you or are' : 'that are'} running · ${urgent.length}</p><div class="grid2">${urgent.slice(0, 6).map(card).join('')}</div></div>` : '')
    + (recent.length ? `<div data-job="J4"><p class="section-t">Resume a recent run</p><div class="grid2">${recent.map(card).join('')}</div></div>` : '');
  $$('[data-around]', A).forEach((e) => e.onclick = () => openRun(e.dataset.around));
  // never push the run off screen to show these: drop recent cards from the end until it fits
  let cards = $$('[data-job=J4] [data-around]', A);
  while (st.scrollHeight > st.clientHeight + 4 && cards.length) { cards.pop().remove(); }
  $$('[data-job=J4]', A).forEach((g) => { if (!g.querySelector('[data-around]')) g.remove(); });
  if (st.scrollHeight > st.clientHeight + 4) A.innerHTML = '';
}
// The server cuts titles at 48 characters, often mid-word; the header shows the whole first instruction (CSS ellipsis).
function fullTitle(r) {
  if (!r) return 'New chat';
  const first = (r.messages.find((m) => m.role === 'user') || {}).content || '';
  if (r.title === 'New thread') return first ? first.split('\n')[0] : 'Untitled chat';
  const t = cleanTitle(r.title);
  return first.startsWith(t) ? first.split('\n')[0] : t;
}
// End-of-run summary, derived from the steps (RunModel). Counts are real; nothing is estimated.
function summaryHTML(M, state, started, ended) { // one muted line, not a box
  const fails = M.steps.filter((s) => s.d.bad).length;
  const word = state === 'finished' ? 'Finished' : state === 'failed' ? 'Failed' : 'Stopped';
  return `<div class="statusline ${state}" aria-label="Run status">${word}${started && ended ? ' in ' + dur(new Date(ended) - new Date(started)) : ''}${fails ? ' \u00b7 ' + fails + ' step' + (fails === 1 ? '' : 's') + ' failed' : ''}</div>`;
}
function startState() {
  const recent = [];
  return `<div class="start" data-job="J4">
    <div><h2>What do you want done?</h2><p>Type below. Start with @name to pick a bot, or choose one here. It works in the repo shown with its name.</p></div>
    <div><p class="section-t">Bot</p><div class="grid2" role="radiogroup" aria-label="Bot">${S.bots.map((x) => `<button class="card" role="radio" aria-checked="${S.bot && S.bot.id === x.id}" data-pick="${esc(x.id)}" style="${S.bot && S.bot.id === x.id ? 'border-color:var(--ac);box-shadow:0 0 0 1px var(--ac)' : ''}">${av(x)}<span><span class="t">${esc(x.name)}</span><span class="s">${esc(base(rootOf(x)) || 'workspace')} · ${esc(x.engine || S.settings.engine || 'direct')} · ${(x.tools || []).length} tools</span></span></button>`).join('')}</div></div>
    ${recent.length ? `<div><p class="section-t">Resume a recent run</p><div class="grid2">${recent.map((t) => `<button class="card" data-resume="${esc(t.id)}">${av(botOf(t.bot), 'sm')}<span><span class="t">${esc(cleanTitle(t.title))}</span><span class="s">${esc(botOf(t.bot).name)} · ${ago(t.updated)}</span></span></button>`).join('')}</div></div>` : ''}
  </div>`;
}
function wireStart() {
  $$('[data-pick]').forEach((e) => e.onclick = () => { S.bot = botOf(e.dataset.pick); renderRun(); $('#input').focus(); });
  $$('[data-resume]').forEach((e) => e.onclick = () => openRun(e.dataset.resume));
}
function turnHTML(t, b) {
  const you = t.who === 'you';
  const head = `<div class="who"><b>${you ? 'You' : esc(b ? b.name : 'Bot')}</b>${!you && t.model ? `<span class="pill">${esc(t.model)}</span>` : ''}<time datetime="${esc(t.ts || '')}">${clock(t.ts)}</time></div>`;
  const body = t.blocks.map((k) => k.type === 'text' ? `<div class="prose">${you ? esc(k.text) : renderMarkdown(k.text)}</div>` : stepsHTML(k.items || k.steps)).join('');
  return `<article class="turn ${you ? 'you' : 'bot'}">${you ? `<span class="av you" aria-hidden="true">${ic('you')}</span>` : av(b)}<div>${head}${body}</div></article>`;
}
// what memory gave the last turn: thread.recalled is { store, answer } or { store, error }, never a list
const memUsed = (rec) => { if (!rec) return 'none'; if (rec.error) return 'lookup skipped'; if (rec.used) return rec.used.length ? `${rec.used.length} note${rec.used.length === 1 ? '' : 's'}` : 'none'; const t = String(rec.answer || ''); const n = (t.match(/^- /gm) || []).length + (/^Answer from memory:/m.test(t) ? 1 : 0); return n ? `${n} note${n === 1 ? '' : 's'}` : 'none'; };
// artifact side panel: the page a bot made, shown next to the chat, with its versions (same sandboxed render as the Artifacts page)
function openArtPanel(id) { S.artOpen = id; S.tab = 'artifacts'; renderInsp(S.run ? RunModel.deriveRun(S.run.messages) : null); }
async function artPanel(B, id) {
  B.innerHTML = '<p class="note">Loading the artifact...</p>';
  try {
    const a = await api('/api/artifacts/' + id); let ver = a.current;
    B.innerHTML = `<div class="artpanel"><div class="arthead"><button class="btn sm" id="ap-back">All artifacts</button><span class="grow"></span><a class="btn sm" id="ap-full" href="#artifacts">Full page</a></div>
      <h3>${esc(a.title)}</h3><div class="dim">${esc(a.type)} · ${a.versions.length} version${a.versions.length === 1 ? '' : 's'} · by ${esc(a.versions[0].by || 'a bot')}</div>
      <label class="sr" for="ap-ver">Version</label><select id="ap-ver">${a.versions.slice().reverse().map((v) => `<option value="${v.n}">v${v.n} · ${esc(new Date(v.created).toLocaleString())}${v.note ? ' · ' + esc(v.note) : ''}</option>`).join('')}</select>
      <iframe id="ap-frame" sandbox="allow-scripts" title="${esc(a.title)}"></iframe></div>`;
    const draw = () => { $('#ap-frame').src = `/api/artifacts/${id}/v/${ver}/render`; };
    $('#ap-ver').onchange = (e) => { ver = Number(e.target.value); draw(); }; draw();
    $('#ap-back').onclick = () => { S.artOpen = null; renderInsp(S.run ? RunModel.deriveRun(S.run.messages) : null); };
    $('#ap-full').onclick = (e) => { e.preventDefault(); setView('artifacts', { id }); };
  } catch (e) { B.innerHTML = `<p class="note">Could not open the artifact: ${esc(e.message)}</p>`; }
}
// memory chip: what the bot looked up before answering, and where each note came from (rec = thread.recalled or the 'memory' event)
function memChipHTML(rec) {
  if (!rec || rec.ok === false && !rec.error) return rec && rec.error ? '' : '';
  if (rec.error) return `<details class="memchip err"><summary>memory skipped: ${esc(String(rec.error).slice(0, 80))}</summary></details>`;
  const u = rec.used || [], dr = rec.dropped || 0;
  if (!u.length) return `<details class="memchip"><summary>looked up: nothing relevant${dr ? ` (${dr} unrelated left out)` : ''}</summary></details>`;
  return `<details class="memchip"><summary>looked up: ${u.length} note${u.length === 1 ? '' : 's'}${dr ? ` (${dr} unrelated left out)` : ''}</summary><ul>${u.map((x) => `<li><b>${esc(x.from)}</b> ${esc(x.text)}</li>`).join('')}</ul><button class="btn sm" data-tabgo="memory">Edit or forget in Memory</button></details>`;
}
// a change card: one file a bot changed, its diff, and Keep / Undo (Undo puts the old text back on disk)
function changeCardHTML(c) {
  const lines = String(c.diff || '').split('\n').filter((l) => !/^(---|\+\+\+)/.test(l));
  const st = c.state === 'kept' ? '<span class="chg-st ok">Kept</span>' : c.state === 'undone' ? '<span class="chg-st">Undone, file put back</span>'
    : `<span class="acts" data-chg="${esc(c.id)}"><button class="btn sm" data-act="keep">Keep</button>${c.undoable ? '<button class="btn sm danger" data-act="undo">Undo</button>' : '<span class="dim">too big to undo</span>'}</span>`;
  return `<details class="chg ${esc(c.state)}" data-card="${esc(c.id)}"><summary>${ic(c.created ? 'write' : 'edit')}<b>${esc(c.name)}</b><span class="dim">${c.created ? 'new file' : 'changed'}</span><span class="cnt"><b class="plus">+${c.a}</b> <b class="minus">-${c.r}</b></span><span class="grow"></span>${st}</summary>`
    + (lines.length ? `<pre class="diff">${lines.map((l) => `<span class="${l[0] === '+' ? 'a' : l[0] === '-' ? 'd' : 'h'}">${esc(l)}</span>`).join('')}</pre>` : '') + '</details>';
}
document.addEventListener('click', async (e) => {
  const bt = e.target.closest && e.target.closest('[data-chg] button'); if (!bt || !S.run) return; e.preventDefault();
  const id = bt.closest('[data-chg]').dataset.chg; bt.parentElement.querySelectorAll('button').forEach((x) => x.disabled = true);
  try {
    const c = await api(`/api/threads/${S.run.id}/changes/${id}`, 'POST', { action: bt.dataset.act });
    S.run.changes = (S.run.changes || []).map((x) => x.id === id ? c : x);
    $$(`[data-card="${id}"]`).forEach((x) => { x.outerHTML = changeCardHTML(c); }); toast(c.state === 'undone' ? 'Undone: ' + c.name + ' put back' : 'Kept ' + c.name);
  } catch (x) { toast(x.message); bt.parentElement.querySelectorAll('button').forEach((y) => y.disabled = false); }
});
// the file an approval card asks about (OpenCode sends filepath; Studio's own tools send path)
const apprFile = (a) => { const x = a.arguments || {}; return String(x.filepath || x.filePath || x.path || ''); };
// a step still without a result whose file has an open approval is waiting on the owner, not running
const waitingFor = (s) => !s.res && S.approvals.some((a) => { const f = apprFile(a), p = s.d && s.d.path; const ac = (a.arguments || {}).command; if (ac && s.args && String(s.args.command || s.args.cmd || '') === String(ac)) return true; return f && p && base(f).toLowerCase() === base(p).toLowerCase(); });
// writes and edits waiting for the owner: listed in Changes as pending, with a link to the approval
const pendingRows = () => S.approvals.filter((a) => S.run && a.run === S.run.id && apprFile(a)).map((a) => `<div class="irow">${ic('edit')}<span class="n">${esc(base(apprFile(a)))}<small class="warnt">pending: waiting for you</small></span><button class="btn sm" data-tabgo="approvals">Review</button></div>`).join('');
function stepsHTML(items) { // steps fold into one "N steps" row; a step still running or waiting keeps it open
  const n = items.reduce((a, s) => a + (s.group ? s.items.length : 1), 0), live = items.some((s) => !s.group && s.d && s.d.live);
  return `<details class="stepsfold" ${live || S.expand ? 'open' : ''}><summary>${n} step${n === 1 ? '' : 's'}</summary><div class="steps" data-job="J1">${items.map(stepHTML).join('')}</div></details>`; }
function stepHTML(s) {
  if (s.group) {
    const n = s.items.length;
    return `<details class="step ok"><summary><span class="sic">${ic('read')}</span><span class="say">Read ${n} files</span><span class="out">${s.items.map((x) => esc(x.d.target)).join(', ')}</span><span class="chev">${ic('chev')}</span></summary>
      <div class="sub">${s.items.map((x) => `<div>${ic('read')}<span>${esc(x.d.target)}</span><span class="dim">${esc(x.d.out)}</span>${x.d.path ? `<a class="ide" href="${esc(ideHref(x.d.path))}">${ic('ext')}<span>Open</span></a>` : ''}</div>`).join('')}</div></details>`;
  }
  const d = s.d, cls = d.bad ? 'bad' : d.live ? 'live' : 'ok';
  const tgt = d.target ? (d.quote ? ` “${esc(d.target)}”` : ` <code>${esc(d.target)}</code>`) : '';
  const res = s.res ? Object.fromEntries(Object.entries(s.res).filter(([k]) => k !== 'diff')) : null;
  const fileLink = d.path && (d.kind === 'write' || d.kind === 'edit' || d.kind === 'read') ? `<a class="ide" href="${esc(ideHref(d.path))}" title="Open ${esc(d.path)} in ${ideName()}">${ic('ext')}<span>Open in ${ideName()}</span></a>` : '';
  const artLink = d.artifact ? `<button class="ide btn ghost sm" data-openart="${esc(d.artifact.id)}">${ic('box')}<span>View</span></button>` : '';
  return `<details class="step ${cls}" data-step="${esc(s.id)}" ${S.expand && !d.live ? 'open' : ''}><summary><span class="sic">${ic(d.kind)}</span>
    <span class="say">${esc(d.verb)}${tgt}</span><span class="out ${d.bad ? 'bad' : waitingFor(s) ? 'warnt' : ''}">${waitingFor(s) ? 'waiting for you' : d.live ? 'running…' : esc(d.out)}</span>${fileLink}${artLink}<span class="chev">${ic('chev')}</span></summary>
    <div class="raw"><div><h4>Tool</h4><pre>${esc(s.name)}</pre></div><div><h4>Arguments</h4><pre>${esc(JSON.stringify(s.args, null, 2))}</pre></div>
    ${res ? `<div><h4>Result</h4><pre>${esc(JSON.stringify(res, null, 2))}</pre></div>` : ''}
    ${s.res && s.res.diff ? `<div><h4>Change</h4><pre class="diff">${String(s.res.diff).split('\n').map((l) => `<span class="${l[0] === '+' && !l.startsWith('+++') ? 'a' : l[0] === '-' && !l.startsWith('---') ? 'd' : 'h'}">${esc(l)}</span>`).join('')}</pre></div>` : ''}</div></details>`;
}
function wireStream(root) {
  $$('[data-openart]', root).forEach((e) => e.onclick = (ev) => { ev.preventDefault(); openArtPanel(e.dataset.openart); });
  $$('.prose pre', root).forEach((pre) => {
    if (pre.closest('.code')) return; const code = pre.querySelector('code'); const lang = ((code && code.className) || '').replace('lang-', '');
    const w = document.createElement('div'); w.className = 'code'; w.innerHTML = `<header><span>${esc(lang || 'text')}</span><span class="grow"></span><button class="btn ghost sm" type="button">${ic('copy')}Copy</button></header>`;
    pre.replaceWith(w); w.append(pre);
    w.querySelector('button').onclick = async () => { try { await navigator.clipboard.writeText(pre.innerText); toast('Copied'); } catch { toast('Copy blocked by the browser'); } };
  });
  $$('.prose iframe.widget', root).forEach((f) => { if (f.dataset.src) { f.srcdoc = f.dataset.src; f.removeAttribute('data-src'); } });
}

// ---------- inspector ----------
function renderInsp(M) {
  $('#n-changes').textContent = M && M.changes.length ? M.changes.length : '';
  $('#n-appr').textContent = S.approvals.length || '';
  $$('.tabs [role=tab]').forEach((t) => { t.setAttribute('aria-selected', t.dataset.tab === S.tab); t.tabIndex = t.dataset.tab === S.tab ? 0 : -1; });
  const B = $('#tabbody'), r = S.run, b = S.bot;
  if (S.tab === 'changes') {
    if (!M) { B.innerHTML = `<p class="note">When a run writes or edits files, they are listed here with a link into ${ideName()}.</p>`; return; }
    B.innerHTML = `<div class="ihead">FILES THIS RUN CHANGED <span class="grow"></span><span class="dim" title="Derived from tool results; the engine sends no file-change events yet">derived</span></div>
      ${pendingRows()}${M.changes.map((c) => `<div class="irow">${ic(c.verb === 'Created' ? 'write' : 'edit')}<span class="n">${esc(base(c.path))}<small>${esc(c.verb)} · ${esc(c.out)}</small></span><a class="btn sm" href="${esc(ideHref(c.path))}" title="Open ${esc(c.path)} in ${ideName()}">${ic('ext')}Open</a></div>`).join('') || (pendingRows() ? '' : '<p class="note">This run changed no files.</p>')}
      <div class="ihead">COMMANDS AND TESTS</div>
      ${M.commands.map((c) => `<div class="irow">${ic('cmd')}<span class="n">${esc(c.cmd)}<small class="${c.bad ? 'del' : ''}">${esc(c.out || '')}</small></span></div>`).join('') || '<p class="note">No commands ran.</p>'}
      <div class="ihead">REPO</div><div class="irow">${ic('folder')}<span class="n">${esc(base(rootOf(b)))}<small>${esc(rootOf(b))}</small></span><a class="btn sm" href="${esc(ideLink(rootOf(b), 0, ide()))}">${ic('ext')}Open</a></div>
      ${r ? `<details class="detail-t" data-job="J7"><summary class="ihead">DETAILS</summary><dl class="kv">
        <dt>Engine</dt><dd>${esc(b && b.engine || S.settings.engine || 'direct')}</dd>
        <dt>Model</dt><dd>${esc(r.model || (b && b.model) || S.settings.model)}</dd>
        <dt>Instructions sent</dt><dd>${r.runs || M.turns.filter((t) => t.who === 'you').length}</dd>
        <dt>Model calls</dt><dd>${r.usageSum ? r.usageSum.calls : '—'}</dd>
        <dt>Tokens in / out</dt><dd>${r.usageSum && r.usageSum.calls ? `${fmtK(r.usageSum.prompt)} / ${fmtK(r.usageSum.output)}` : 'none recorded'}</dd>
        <dt>Model time</dt><dd>${r.usageSum && r.usageSum.ms ? dur(r.usageSum.ms) : '—'}</dd>
        <dt>Memory used</dt><dd>${memUsed(r.recalled)}</dd></dl></details>` : ''}
      <p class="note">Undo for a whole run: ${NA}</p>`;
  } else if (S.tab === 'approvals') {
    const runName = (id) => { const t = S.threads.find((x) => x.id === id); return t ? (cleanTitle(t.title)) : 'a run'; };
    B.innerHTML = `<div class="ihead" data-job="J2">WAITING FOR YOU · ALL RUNS · ${S.approvals.length}</div>
      ${S.approvals.map((a) => `<div class="approval">${apprBody(botOf(a.bot), a)}<p class="note" style="margin:0 0 8px">In <button class="btn ghost sm" data-goto="${esc(a.run)}">${esc(runName(a.run))}</button>${a.created ? ' · ' + ago(a.created) : ''}</p>${apprButtons(a.id)}</div>`).join('') || '<p class="note">Nothing is waiting for you in any run.</p>'}`;
    wireAppr(B); $$('[data-goto]', B).forEach((e) => e.onclick = () => openRun(e.dataset.goto));
  } else if (S.tab === 'memory') {
    if (!b) { B.innerHTML = '<p class="note">Pick a bot to see what it remembers.</p>'; return; }
    B.innerHTML = `<div class="ihead">${esc(b.name.toUpperCase())} REMEMBERS</div><div class="note">Loading…</div>`;
    api('/api/memory/' + b.id).then((m) => {
      B.innerHTML = `<div class="ihead">${esc(b.name.toUpperCase())} REMEMBERS · ${m.length}</div>
        <div class="facts">${m.map((x) => { const used = r && (r.recalled || []).includes(x.id); return `<div>${ic('mem')}<span>${esc(x.fact)}${used ? ' <span class="pill run" title="Injected into this run\'s latest prompt (thread.recalled)">used here</span>' : ''}</span><button class="btn ghost sm" data-forget="${esc(x.id)}" aria-label="Forget: ${esc(x.fact)}">Forget</button></div>`; }).join('') || '<p class="note">Nothing yet. A bot with the <code>remember</code> tool saves facts here.</p>'}</div>
        <p class="note">${r ? `${(r.recalled || []).length} of these went into this run's latest prompt.` : ''}</p>`;
      $$('[data-forget]', B).forEach((e) => e.onclick = async () => { await api(`/api/memory/${b.id}?id=${e.dataset.forget}`, 'DELETE'); renderInsp(M); });
    }).catch((e) => { B.innerHTML = `<p class="note">Could not read memory: ${esc(e.message)}</p>`; });
  } else if (S.tab === 'artifacts' && S.artOpen) { artPanel(B, S.artOpen);
  } else if (S.tab === 'artifacts') {
    const mine = M ? M.steps.filter((s) => s.d.artifact) : [];
    B.innerHTML = `<div class="ihead">MADE IN THIS RUN</div>${mine.map((s) => `<button class="irow" style="width:100%;text-align:left;color:inherit" data-openart="${esc(s.d.artifact.id)}">${ic('box')}<span class="n">${esc(s.d.target)}<small>v${s.d.artifact.version}</small></span></button>`).join('') || '<p class="note">This run made no artifacts.</p>'}
      <div class="ihead">ALL ARTIFACTS · ${S.arts.length}</div>${S.arts.slice(0, 6).map((a) => `<button class="irow" style="width:100%;text-align:left;color:inherit" data-openart="${esc(a.id)}">${ic('box')}<span class="n">${esc(a.title)}<small>${esc(a.type)} · v${a.current}</small></span></button>`).join('')}`;
    $$('[data-openart]', B).forEach((e) => e.onclick = () => openArtPanel(e.dataset.openart));
  }
}
// The ask in words: "Builder wants to run a command" + the command itself; JSON only for tools with no plain form.
function apprBody(b, a) {
  const d = RunModel.describe(a.name, a.arguments || {}, null), args = a.arguments || {};
  const what = { cmd: 'run a command', write: 'write a file', edit: 'edit a file', read: 'read a file', list: 'list a folder', mem: 'remember a fact', art: 'save an artifact', web: 'fetch a web page' }[d.kind] || `use ${a.name}`;
  const detail = d.kind === 'cmd' ? String(args.command || '') : d.kind === 'write' ? `${d.path}\n\n${String(args.content || '').slice(0, 600)}` : d.path || d.target ? (d.path || d.target) : JSON.stringify(args, null, 2);
  const fp = args.filepath || args.filePath || args.path || ''; // OpenCode edit requests carry the file and a unified diff: show them as a file name plus a coloured diff, not raw JSON
  if (args.diff && fp) {
    const lines = String(args.diff).split('\n').filter((l) => !/^(Index:|=+$|---|\+\+\+)/.test(l));
    return `<div class="q">${ic('shield')}<span>${esc(b ? b.name : 'The bot')} wants to ${what}: <code>${esc(String(fp).split(/[\\/]/).pop())}</code></span></div><div class="dim">${esc(fp)} · <b>+${lines.filter((l) => l[0] === '+').length}</b> <b>-${lines.filter((l) => l[0] === '-').length}</b></div><pre class="diff">${lines.map((l) => `<span class="${l[0] === '+' ? 'a' : l[0] === '-' ? 'd' : 'h'}">${esc(l)}</span>`).join('')}</pre>`;
  }
  return `<div class="q">${ic('shield')}<span>${esc(b ? b.name : 'The bot')} wants to ${what}</span></div><pre>${esc(detail)}</pre>`;
}
function apprButtons(id) { return `<div class="acts" data-appr="${esc(id)}"><button class="btn warn" data-d="once">Approve once</button><button class="btn" data-d="always">Always allow</button><button class="btn danger" data-d="reject">Reject</button></div>`; }
function wireAppr(root) {
  $$('[data-appr]', root).forEach((g) => $$('button', g).forEach((btn) => btn.onclick = async () => {
    const id = g.dataset.appr; $$('button', g).forEach((x) => x.disabled = true);
    try { await api('/api/approvals/' + id, 'POST', { decision: btn.dataset.d }); }
    catch (e) { if (/not open|404/i.test(e.message)) { toast('Already answered'); } else { toast('Approval failed: ' + e.message); $$('button', g).forEach((x) => x.disabled = false); return; } }
    S.approvals = S.approvals.filter((a) => a.id !== id); badgeInbox();
    $$(`[data-appr="${id}"]`).forEach((x) => { x.outerHTML = `<div class="dim">${btn.dataset.d === 'reject' ? 'Rejected' : btn.dataset.d === 'always' ? 'Approved, and always allowed for this bot' : 'Approved once'}</div>`; });
    if (S.tab === 'approvals') renderInsp(S.run ? RunModel.deriveRun(S.run.messages) : null);
  }));
}
document.addEventListener('click', (e) => { const t = e.target.closest && e.target.closest('[data-tabgo]'); if (t) { S.tab = t.dataset.tabgo; renderInsp(S.run ? RunModel.deriveRun(S.run.messages) : null); } });
$$('.tabs [role=tab]').forEach((t) => t.onclick = () => { S.tab = t.dataset.tab; renderInsp(S.run ? RunModel.deriveRun(S.run.messages) : null); });
$('.tabs').onkeydown = (e) => {
  const tabs = $$('.tabs [role=tab]'), i = tabs.findIndex((t) => t.dataset.tab === S.tab);
  const j = e.key === 'ArrowRight' ? (i + 1) % tabs.length : e.key === 'ArrowLeft' ? (i + tabs.length - 1) % tabs.length : -1;
  if (j >= 0) { e.preventDefault(); tabs[j].click(); tabs[j].focus(); }
};

// ---------- composer + streaming ----------
function setComposer() {
  const running = !!S.live && !S.inMain, c = $('#composer'); $('#cbot').hidden = !!S.inMain; $('#model-pick').hidden = !!S.inMain;
  c.classList.toggle('running', running);
  $('#stop').hidden = !running;
  $('#send').disabled = running;
  $('#send').title = running ? 'Steering a run while it works is not available yet (UI-NEEDS.md #4). Stop it, then send.' : 'Send (Enter)';
  $('#send span').textContent = 'Send';
  $('#input').placeholder = S.inMain ? 'Ask anything. Studio picks the bot, or @mention one.' : running ? 'Steering mid-run is not available yet. Stop, then send…' : S.run ? `Message ${S.bot ? S.bot.name : 'the bot'}, or @mention another bot` + '…' : `Ask anything. @mention a bot, or ${S.bot ? S.bot.name : 'the bot'} takes it…`;
  $('#khint').innerHTML = running ? '<kbd>Esc</kbd> stop' : '<kbd>Enter</kbd> send · <kbd>Shift</kbd>+<kbd>Enter</kbd> new line';
}
async function loadModels() {
  try { S.models = await api('/api/models'); } catch { S.models = []; }
  const cur = (S.run && S.run.model) || (S.bot && S.bot.model) || S.settings.model;
  $('#model-pick').innerHTML = [...new Set([cur, ...S.models].filter(Boolean))].map((m) => `<option ${m === cur ? 'selected' : ''}>${esc(m)}</option>`).join('');
}
$('#model-pick').onchange = async (e) => { if (S.run) { S.run = await api('/api/threads/' + S.run.id, 'PUT', { model: e.target.value }); toast('This run now uses ' + e.target.value); } else toast('The run will start on the bot’s model; change it after the first message.'); };
const grow = () => { const t = $('#input'); t.style.height = 'auto'; t.style.height = Math.min(220, t.scrollHeight) + 'px'; };
$('#input').oninput = grow;
$('#input').onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('#composer').requestSubmit(); } else if (e.key === 'Escape' && S.live) stopRun(); };
$('#composer').onsubmit = (e) => { e.preventDefault(); const t = $('#input').value.trim(); if (!t || (S.live && !S.inMain)) return; $('#input').value = ''; grow(); if (S.inMain) sendMain(t); else send(t); };
// Stop tells the server to end the run (the server owns it); closing the page only detaches
const stopRun = () => { if (!S.live) return; api(`/api/threads/${S.live.id}/stop`, 'POST', {}).catch(() => S.live && S.live.ac.abort()); };
$('#stop').onclick = stopRun;

async function send(text, attach) { // attach: join the run the server already has going on this thread (after a reload) instead of starting one
  if (attach) text = '';
  // "@<bot> message" sends the message to that bot: in a new thread unless the open thread already belongs to it
  const at = !attach && text.match(/^@([\w-]+)\s+([\s\S]+)/), ab = at && S.bots.find((x) => x.id === at[1].toLowerCase() || String(x.name).toLowerCase() === at[1].toLowerCase());
  if (ab) { text = at[2]; if (!S.run || S.run.bot !== ab.id) { S.run = null; S.bot = ab; } }
  const b = S.bot || S.bots[0]; if (!b) return toast('Make a bot first');
  if (!S.run) { S.run = await api('/api/threads', 'POST', { bot: b.id }); S.bot = b; await refresh(); }
  const id = S.run.id;
  if (!attach) S.run.messages.push({ role: 'user', content: text, ts: new Date().toISOString() });
  if (!attach && S.run.title === 'New thread') S.run.title = text.slice(0, 48); // the server names it the same way
  const el = document.createElement('div'); el.className = 'livebox';
  const ac = new AbortController(); S.live = { id, el, ac, t0: Date.now() };
  renderRun(); drawRuns(); $('#around').innerHTML = ''; // the live run owns the space
  const st = $('#stream'); $('#flow').setAttribute('aria-busy', 'true');
  const tick = setInterval(() => { const e = $('#elapsed'); if (e && S.live) e.textContent = dur(Date.now() - S.live.t0); }, 1000);
  // live turn: steps and text arrive as events
  const turn = document.createElement('article'); turn.className = 'turn bot';
  turn.innerHTML = `${av(b)}<div><div class="who"><b>${esc(b.name)}</b><time>${clock(new Date())}</time></div><div class="flow"><div class="thinking" role="status"><i></i><i></i><i></i><span>Thinking…</span></div></div></div>`;
  el.append(turn); const flow = $('.flow', turn);
  let prose = null, raw = '', steps = null; const open = [];
  // redraw the steps still open and the side panel when an approval opens or closes, so "running" turns into "waiting for you" and back
  const refreshOpen = () => { for (const o of open) if (!o.s.res) { const w = document.createElement('div'); w.innerHTML = stepHTML(o.s); const n = w.firstElementChild; o.node.replaceWith(n); o.node = n; } if (steps && steps.parentElement.tagName === 'DETAILS') { const k = steps.children.length, w = open.some((o) => !o.s.res && waitingFor(o.s)); steps.parentElement.firstElementChild.textContent = k + (k === 1 ? ' step, ' : ' steps, ') + (w ? 'waiting for you' : 'running'); if (w) steps.parentElement.open = true; } renderInsp(RunModel.deriveRun(S.run.messages)); };
  const follow = () => { if (st.scrollHeight - st.scrollTop - st.clientHeight < 160) st.scrollTop = st.scrollHeight; };
  const clearThinking = () => { const t = $('.thinking[role=status]', flow); if (t) t.remove(); };
  let usageTotal = 0;
  try {
    const r = attach ? await fetch(`/api/threads/${id}/attach`, { signal: ac.signal }) : await fetch(`/api/threads/${id}/chat`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message: text }), signal: ac.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '';
    for (;;) {
      const { value, done } = await rd.read(); if (done) break;
      buf += dec.decode(value, { stream: true }); let i;
      while ((i = buf.indexOf('\n\n')) >= 0) {
        const chunk = buf.slice(0, i); buf = buf.slice(i + 2);
        const ev = (chunk.match(/^event: (.*)$/m) || [])[1]; let d = {}; try { d = JSON.parse((chunk.match(/^data: (.*)$/m) || [, '{}'])[1]); } catch {}
        if (ev === 'delta') { clearThinking(); if (!prose) { prose = document.createElement('div'); prose.className = 'prose caret'; flow.append(prose); steps = null; } raw += d.text || ''; prose.innerHTML = renderMarkdown(raw); }
        else if (ev === 'tool_call') {
          clearThinking(); if (prose) { prose.classList.remove('caret'); wireStream(prose.parentElement); } prose = null; raw = '';
          if (!steps) { steps = document.createElement('div'); steps.className = 'steps'; steps.dataset.job = 'J1'; const fd = document.createElement('details'); fd.className = 'stepsfold'; fd.innerHTML = '<summary></summary>'; fd.append(steps); flow.append(fd); }
          const s = { id: 'live' + open.length + Date.now(), name: d.name, args: d.arguments || {}, res: null }; s.d = RunModel.describe(s.name, s.args, null);
          const w = document.createElement('div'); w.innerHTML = stepHTML(s); const node = w.firstElementChild; steps.append(node); open.push({ s, node }); { const sm = steps.parentElement.firstElementChild, k = steps.children.length; sm.textContent = k + (k === 1 ? ' step, running' : ' steps, running'); }
          S.run.messages.push({ role: 'assistant', content: '', tool_calls: [{ function: { name: d.name, arguments: d.arguments || {} } }], ts: new Date().toISOString() }); // local mirror; replaced by the saved thread when the run ends
          renderInsp(RunModel.deriveRun(S.run.messages));
        }
        else if (ev === 'tool_result') {
          const o = open.find((x) => !x.s.res) || open[open.length - 1]; if (o) { o.s.res = d.result || {}; o.s.d = RunModel.describe(o.s.name, o.s.args, o.s.res); const w = document.createElement('div'); w.innerHTML = stepHTML(o.s); const n = w.firstElementChild; o.node.replaceWith(n); o.node = n; wireStream(n.parentElement); if (o.s.d.artifact) { api('/api/artifacts').then((a) => { S.arts = a; openArtPanel(o.s.d.artifact.id); }).catch(() => {}); } // a page just saved opens beside the chat
            S.run.messages.push({ role: 'tool', tool_name: o.s.name, content: JSON.stringify(o.s.res), ts: new Date().toISOString() }); renderInsp(RunModel.deriveRun(S.run.messages)); }
        }
        else if (ev === 'memory') { const h = memChipHTML(d.ok === false ? { error: d.error || 'unavailable' } : d); if (h) { const w = document.createElement('div'); w.innerHTML = h; flow.prepend(w.firstElementChild); } if (S.run) S.run.recalled = d.ok === false ? { error: d.error } : d; }
        else if (ev === 'change.card') { (S.run.changes = S.run.changes || []).push(d); if (prose) { prose.classList.remove('caret'); prose = null; raw = ''; } const w = document.createElement('div'); w.innerHTML = changeCardHTML(d); flow.append(w.firstElementChild); }
        else if (ev === 'approval_request') {
          clearThinking(); const a = { id: d.id, name: d.name, arguments: d.arguments, run: id, bot: b.id }; if (!S.approvals.some((x) => x.id === d.id)) S.approvals.push(a); badgeInbox(); drawRuns(); refreshOpen();
          const box = document.createElement('div'); box.className = 'approval'; box.setAttribute('role', 'alert');
          box.innerHTML = apprBody(b, d) + apprButtons(d.id);
          flow.append(box); wireAppr(box); $('.btn.warn', box).focus({ preventScroll: true });
          if (document.hidden && S.settings.desktopNotify && 'Notification' in window && Notification.permission === 'granted') new Notification('Studio: approval needed', { body: `${b.name} wants to run ${d.name}` });
        }
        else if (ev === 'run.state') { S.live.state = d.state; const pl = $('#runhead .pill'); if (pl) { pl.className = 'pill ' + (STATE_PILL[d.state] || ''); pl.textContent = STATE_WORD[d.state] || d.state; } drawRuns(); }
        else if (ev === 'approval.resolved') { // answered here, from the queue, another tab, or timed out
          S.approvals = S.approvals.filter((x) => x.id !== d.id); badgeInbox(); refreshOpen();
          $$(`[data-appr="${d.id}"]`).forEach((x) => { x.outerHTML = `<div class="dim">${d.decision === 'reject' ? 'Rejected' : 'Approved'}${d.by && d.by !== 'user' ? ' (' + esc(d.by) + ')' : ''}</div>`; });
        }
        else if (ev === 'suggestions') {
          const s = document.createElement('div'); s.className = 'sugg';
          (d.items || []).forEach((t) => { const x = document.createElement('button'); x.type = 'button'; x.textContent = t; x.onclick = () => { s.remove(); send(t); }; s.append(x); });
          el.append(s);
        }
        else if (ev === 'usage') {
          if (d.kind !== 'suggest') {
            usageTotal += (d.prompt_eval_count || 0) + (d.eval_count || 0);
            const tps = d.eval_count && (d.eval_duration || d.total_duration) ? d.eval_count / ((d.eval_duration || d.total_duration) / 1e9) : null;
            S.usage = { run: id, total: usageTotal, ctx: (d.prompt_eval_count || 0) + (d.eval_count || 0), max: d.ctx_max, tps, model: d.model, engine: d.engine };
            renderStrip();
          }
        }
        else if (ev === 'error') { clearThinking(); const x = document.createElement('div'); x.className = 'err'; x.setAttribute('role', 'alert'); x.textContent = 'Error: ' + d.message; flow.append(x); }
        follow();
      }
    }
  } catch (e) { clearThinking(); if (e.name !== 'AbortError') { const x = document.createElement('div'); x.className = 'err'; x.textContent = String(e.message || e); flow.append(x); } else { const x = document.createElement('div'); x.className = 'dim'; x.textContent = 'Stopped.'; flow.append(x); } }
  clearThinking(); if (prose) prose.classList.remove('caret');
  const sugg = $('.sugg', el);
  S.approvals = S.approvals.filter((a) => a.run !== id); badgeInbox();
  S.live = null; clearInterval(tick); $('#flow').setAttribute('aria-busy', 'false');
  try { const fresh = await loadRun(id); if (S.run && S.run.id === id) S.run = fresh; await refresh(); } catch {}
  if (S.run && S.run.id === id && S.view === 'runs') { renderRun(); if (sugg) $('#stream .col').append(sugg); } else setComposer();
  drawRuns(); document.title = 'Studio';
  if (document.hidden && S.settings.desktopNotify && 'Notification' in window && Notification.permission === 'granted') new Notification('Studio: run finished', { body: b.name + ': ' + text.slice(0, 60) });
}

// ---------- model strip ----------
function renderStrip() {
  const h = S.health, u = S.usage;
  const local = /^(https?:\/\/)?(127\.|localhost|\[::1\])/.test(h.baseUrl || '');
  const fill = u && u.max ? Math.min(100, Math.round(100 * u.ctx / u.max)) : null;
  $('#strip').innerHTML = `<span data-job="J11" title="${esc(h.ok ? 'Model server reachable at ' + h.baseUrl : 'Model server not reachable: ' + (h.baseUrl || ''))}"><span class="sdot ${h.ok && h.modelPresent ? '' : 'off'}"></span>${h.ok ? (h.modelPresent ? 'Model server up' : 'Model missing') : 'Model server down'}</span>
    <span data-job="J7" class="wide">Model <b>${esc((u && u.model) || S.settings.model || '')}</b></span>
    <span class="wide">${local ? 'Local' : 'Remote'}</span>
    <span class="${fill == null ? 'wide' : ''} nophone">Context ${fill == null ? '<span class="dim">after first reply</span>' : `<span class="meter" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${fill}" aria-label="Context used"><i style="width:${fill}%"></i></span> <b>${fmtK(u.ctx)} / ${fmtK(u.max)}</b>`}</span>
    <span class="wide">Speed ${u && u.tps ? `<b>${u.tps.toFixed(0)}</b> tok/s` : '<span class="dim">after first reply</span>'}</span>
    <span class="grow"></span>${statusLabel('engine', h.engine, (e) => `Engine: OpenCode ${e.version || ''}`, (e) => 'Engine: OpenCode down')}${statusLabel('memory', h.memory, () => 'Memory: Cognee', () => 'Memory: Cognee down (local list)')}`;
}
// wiring labels (backend job): what engine and memory store runs use, and a clear "down" when a service is not reachable
function statusLabel(kind, x, up, down) {
  if (!x) return '';
  const ok = !!x.ok; const tip = ok ? `${x.url || ''}` : (x.error || 'not reachable');
  return `<span id="st-${kind}" data-ok="${ok}" title="${esc(tip)}"${ok ? '' : ' role="alert"'}><span class="sdot ${ok ? '' : 'off'}"></span>${esc(ok ? up(x) : down(x))}</span>`;
}
async function checkHealth() { try { S.health = await api('/api/health'); } catch { S.health = { ok: false }; } renderStrip(); }

// ---------- inbox (notifications + waiting approvals) ----------
function badgeInbox(unread) {
  if (unread != null) S.unread = unread;
  // an approval waiting in this tab is also an unread server notification: count it once
  // Approval notifications are not counted: open ones are already in S.approvals (GET /api/approvals),
  // and answered ones need no action.
  const dup = (S.notes || []).filter((n) => !n.read && n.kind === 'approval').length;
  $('#n-inbox').textContent = (S.approvals.length + Math.max(0, (S.unread || 0) - dup)) || ''; document.title = S.approvals.length ? `(${S.approvals.length}) Studio` : 'Studio'; }
// Cross-run approvals (GET /api/approvals): every open ask from any run, tab or engine.
async function loadApprovals() {
  let list; try { list = await api('/api/approvals'); } catch { return; }
  const next = list.map((a) => ({ id: a.id, name: a.tool, arguments: a.args, run: a.run, bot: a.bot, created: a.created }));
  const sig = (x) => x.map((a) => a.id).sort().join();
  const changed = sig(next) !== sig(S.approvals); S.approvals = next;
  if (!changed) return;
  badgeInbox(); if (S.view === 'runs') { drawRuns(); if (!S.live) renderRun(); else renderInsp(RunModel.deriveRun(S.run.messages)); }
}
async function loadInbox() { try { S.notes = await api('/api/notifications'); badgeInbox(S.notes.filter((x) => !x.read).length); } catch {} }
function openInbox() {
  const box = $('#inbox');
  box.innerHTML = `<div class="ihead" style="padding:6px 10px">INBOX<span class="grow"></span><button class="btn ghost sm" id="inbox-x" aria-label="Close inbox">${ic('x')}</button></div>
    ${S.approvals.map((a) => `<button class="n unread" data-t="${esc(a.run)}">${ic('shield')} <b>Waiting:</b> ${esc(botOf(a.bot).name)} wants to run <code>${esc(a.name)}</code><div class="dim">${esc((S.threads.find((t) => t.id === a.run) || {}).title || '')}</div></button>`).join('')}
    ${S.notes.slice().reverse().map((x) => `<button class="n ${x.read ? '' : 'unread'}" data-t="${esc(x.thread || '')}"><b>${esc(x.kind)}</b> ${esc(x.text)}<div class="dim">${ago(x.ts)}</div></button>`).join('') || (S.approvals.length ? '' : '<p class="note" style="padding:8px 10px">Nothing new.</p>')}`;
  box.hidden = false; $('#scrim').hidden = false;
  $('#inbox-x').onclick = closeInbox; $('#inbox-x').focus();
  $$('.n', box).forEach((e) => e.onclick = () => { closeInbox(); if (e.dataset.t) openRun(e.dataset.t); });
  api('/api/notifications', 'POST').then(() => badgeInbox(0)).catch(() => {});
}
function closeInbox() { $('#inbox').hidden = true; $('#scrim').hidden = true; $('#btn-inbox').focus(); }
$('#btn-inbox').onclick = () => ($('#inbox').hidden ? openInbox() : closeInbox());
$('#scrim').onclick = () => { closeInbox(); $('#app').classList.remove('list-open', 'insp-open'); };

// ---------- pages ----------
const page = (html) => { const p = $('#page'); p.innerHTML = `<div class="wrap">${html}</div>`; paintIcons(p); return p; };
const PAGES = {
  // the Viewport is its own page (public/poc/layers.html, the approved design) shown in Studio's frame; it reads /api/viewport/live
  // the Factory tab is its own page (public/factory.html); its rail badge is set by factoryBadge()
  async factory() { if (!$('#page iframe.vpf[src="/factory.html"]')) $('#page').innerHTML = '<iframe class="vpf" src="/factory.html" title="Factory: state, evidence, jobs and outputs"></iframe>'; },
  // the System tab is its own page (public/system/system.html): topology, history, blast radius, GPU queue. Reads /api/system/probe.
  async system() { if (!$('#page iframe.vpf[src="/system/system.html"]')) $('#page').innerHTML = '<iframe class="vpf" src="/system/system.html" title="System: topology and live status of every service"></iframe>'; },
  async viewport() { if (!$('#page iframe.vpf[src="/poc/layers.html"]')) $('#page').innerHTML = '<iframe class="vpf" src="/poc/layers.html" title="Viewport: who is using which model, live"></iframe>'; },
  // the Bots tab lives in public/bots/bots.js (gallery, per-bot page, create/edit, quick talk)
  async bots(o = {}) { return BotsView.render(o); },
  async schedule() {
    S.sched = await api('/api/schedule');
    const p = page(`<div><h1>Schedule</h1><p class="lede">A timed run: the server checks every 15 seconds and runs the instruction on the bot as a new run.</p></div>
      <div class="cols"><form class="form card" id="sform" data-job="J10">
        <label>Bot<select id="sc-bot">${S.bots.map((b) => `<option value="${esc(b.id)}">${esc(b.name)}</option>`).join('')}</select></label>
        <label>Instruction<input id="sc-prompt" placeholder="Summarise what changed in the repo today…" required autocomplete="off"></label>
        <label>Every (minutes)<input id="sc-min" type="number" min="1" value="60" inputmode="numeric"></label>
        <label class="check" style="font-family:var(--sans)"><input id="sc-once" type="checkbox">Run once, then pause</label>
        <div class="acts"><button class="btn primary" type="submit">Add timed run</button></div></form>
      <div><p class="section-t">Timed runs · ${S.sched.length}</p><div class="facts">${S.sched.map((i) => `<div class="card" style="display:grid;gap:6px"><b>${esc(i.prompt)}</b><span class="note">${esc(botOf(i.bot).name)} · every ${i.everyMinutes} min · ${i.enabled ? 'on' : 'paused'} · next ${esc(ago(i.nextRun) === 'now' ? 'due' : new Date(i.nextRun).toLocaleString())} · last ${i.lastRun ? ago(i.lastRun) : 'never'}</span>
        <div class="acts"><button class="btn sm" data-run="${esc(i.id)}">Run now</button><button class="btn sm" data-tog="${esc(i.id)}">${i.enabled ? 'Pause' : 'Resume'}</button>${i.lastThread ? `<button class="btn sm" data-open="${esc(i.lastThread)}">Open last run</button>` : ''}<span class="grow"></span><button class="btn sm danger" data-del="${esc(i.id)}">Delete</button></div></div>`).join('') || '<p class="note">Nothing scheduled yet.</p>'}</div></div></div>`);
    $('#sform').onsubmit = async (e) => { e.preventDefault(); await api('/api/schedule', 'POST', { bot: $('#sc-bot').value, prompt: $('#sc-prompt').value, everyMinutes: Number($('#sc-min').value), once: $('#sc-once').checked }); await refresh(); renderList(); PAGES.schedule(); toast('Timed run added'); };
    $$('[data-run]', p).forEach((b) => b.onclick = async () => { b.disabled = true; b.textContent = 'Running…'; try { await api(`/api/schedule/${b.dataset.run}/run`, 'POST'); } catch (x) { toast(x.message); } await refresh(); PAGES.schedule(); });
    $$('[data-tog]', p).forEach((b) => b.onclick = async () => { const it = S.sched.find((x) => x.id === b.dataset.tog); await api('/api/schedule/' + it.id, 'PUT', { enabled: !it.enabled }); await refresh(); renderList(); PAGES.schedule(); });
    $$('[data-del]', p).forEach((b) => b.onclick = async () => { if (!confirm('Delete this timed run?')) return; await api('/api/schedule/' + b.dataset.del, 'DELETE'); await refresh(); renderList(); PAGES.schedule(); });
    $$('[data-open]', p).forEach((b) => b.onclick = () => openRun(b.dataset.open));
  },
  async artifacts({ id } = {}) {
    S.arts = await api('/api/artifacts'); if (!id && S.arts[0]) id = S.arts[0].id;
    if (!id) return page('<div><h1>Artifacts</h1><p class="lede">Pages, docs and diagrams a bot saved with <code>save_artifact</code>. None yet.</p></div><div class="acts"><button class="btn primary" id="a-new">Start a run with Scribe</button></div>'), ($('#a-new').onclick = () => newRun((S.bots.find((b) => /scribe/i.test(b.id)) || S.bots[0] || {}).id));
    const a = await api('/api/artifacts/' + id); let ver = a.current, src = false;
    const p = page(`<div><h1>${esc(a.title)}</h1><p class="lede">${esc(a.type)} · ${a.versions.length} versions · made by ${esc(a.versions[0].by || 'a bot')}</p></div>
      <div class="artview" data-job="J8"><header><label class="sr" for="a-ver">Version</label><select id="a-ver">${a.versions.slice().reverse().map((v) => `<option value="${v.n}">v${v.n} · ${esc(new Date(v.created).toLocaleString())}${v.note ? ' · ' + esc(v.note) : ''}</option>`).join('')}</select>
        <button class="btn sm" id="a-src" aria-pressed="false">Source</button><button class="btn sm" id="a-rev" disabled>Restore this version</button><span class="grow"></span><a class="btn sm" id="a-raw" target="_blank" rel="noopener">${ic('ext')}Open raw</a></header>
        <iframe id="a-frame" sandbox="allow-scripts" title="${esc(a.title)}"></iframe><pre id="a-pre" hidden></pre></div>`);
    const draw = async () => { $('#a-frame').src = `/api/artifacts/${id}/v/${ver}/render`; $('#a-raw').href = `/api/artifacts/${id}/v/${ver}/raw`; $('#a-rev').disabled = ver === a.current; $('#a-frame').hidden = src; $('#a-pre').hidden = !src; $('#a-src').setAttribute('aria-pressed', src); if (src) $('#a-pre').textContent = await (await fetch(`/api/artifacts/${id}/v/${ver}/raw`)).text(); };
    $('#a-ver').onchange = (e) => { ver = Number(e.target.value); draw(); };
    $('#a-src').onclick = () => { src = !src; draw(); };
    $('#a-rev').onclick = async () => { const r = await api(`/api/artifacts/${id}/revert`, 'POST', { version: ver }); toast('Restored as v' + r.version); PAGES.artifacts({ id }); };
    draw(); $$('#lbody [data-art]').forEach((e) => e.toggleAttribute('aria-current', e.dataset.art === id));
  },
  async repos({ pick } = {}) {
    const b = S.bot || S.bots[0];
    if (pick && b) { const { id, ...rest } = b; await api('/api/bots/' + id, 'PUT', { ...rest, root: pick }); S.bots = await api('/api/bots'); S.bot = botOf(id); toast(`${S.bot.name} now works in ${base(pick)}`); renderList(); }
    const cur = rootOf(S.bot || b);
    const p = page(`<div><h1>Repos</h1><p class="lede">Where a bot works. Its file and command tools are kept inside this folder. Pick one on the left.</p></div>
      <div class="cols"><div class="card" data-job="J4"><p class="section-t">${esc((S.bot || b || {}).name || 'Bot')} works in</p><div class="irow">${ic('folder')}<span class="n">${esc(base(cur))}<small>${esc(cur)}</small></span><a class="btn sm" href="${esc(ideLink(cur, 0, ide()))}">${ic('ext')}Open in ${ideName()}</a></div>
        <p class="section-t" style="margin-top:14px">For bot</p><select id="r-bot">${S.bots.map((x) => `<option value="${esc(x.id)}" ${(S.bot || b) && (S.bot || b).id === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>
      <form class="form card" id="rform"><label>Save a folder<input id="r-path" placeholder="F:\\Programming\\my-project…" autocomplete="off" spellcheck="false"></label><div class="acts"><button class="btn primary" type="submit">Save folder</button></div>
        <p class="note">Git repos are found two levels under the base folders in Settings.</p></form></div>`);
    $('#r-bot').onchange = (e) => { S.bot = botOf(e.target.value); renderList(); PAGES.repos(); };
    $('#rform').onsubmit = async (e) => { e.preventDefault(); try { await api('/api/projects', 'POST', { path: $('#r-path').value.trim() }); toast('Saved'); renderList(); } catch (x) { toast(x.message); } };
  },
  async settings() {
    const s = S.settings;
    const p = page(`<div><h1>Settings</h1><p class="lede">Stored in <code>studio\\settings.json</code>. Port and LAN password are edited in the file only.</p></div>
      <form class="form" id="setform"><div class="cols"><div class="form card">
        <p class="section-t">Model server</p>
        <label>Base URL <span class="d">the one value to change when habanero serves the model</span><input id="s-base" value="${esc(s.baseUrl)}" spellcheck="false" autocomplete="off"></label>
        <label>Default model<input id="s-model" list="dl-m2" value="${esc(s.model)}" autocomplete="off"><datalist id="dl-m2">${S.models.map((m) => `<option>${esc(m)}</option>`).join('')}</datalist></label>
        <label>Default engine<select id="s-engine">${S.engines.map((e) => `<option ${s.engine === e ? 'selected' : ''}>${esc(e)}</option>`).join('')}</select></label>
        <label>Thinking<select id="s-think"><option value="false">Off (faster)</option><option value="true">On</option></select></label>
        <label>Default work folder<input id="s-root" value="${esc(s.root || '')}" spellcheck="false" autocomplete="off"></label>
        <label>Git base folders <span class="d">one per line</span><textarea class="field" id="s-bases" style="min-height:70px">${esc((s.baseFolders || []).join('\n'))}</textarea></label></div>
      <div class="form card"><p class="section-t">Look and hand-off</p>
        <label>Theme<select id="s-theme"><option value="dark">Dark</option><option value="light">Light</option></select></label>
        <label>Accent<span class="swatches">${['#3dd6c6', '#2b7fff', '#a78bfa', '#f2b84b'].map((c) => `<button type="button" class="sw" style="background:${c}" data-c="${c}" aria-label="Accent ${c}" aria-pressed="${(s.accent || '').toLowerCase() === c}"></button>`).join('')}<input id="s-accent" type="color" value="${esc(s.accent || '#3dd6c6')}" aria-label="Custom accent" style="width:40px;height:32px;padding:2px"></span></label>
        <label>IDE for “Open in IDE” <span class="d">Kiro’s file link is not in its docs yet; test it once before relying on it</span><select id="s-ide"><option value="vscode">VS Code</option><option value="kiro">Kiro IDE</option></select></label>
        <label class="check" style="font-family:var(--sans)"><input id="s-notify" type="checkbox" ${s.desktopNotify ? 'checked' : ''}>Desktop alert when a run finishes or waits, while this tab is hidden</label>
        <label class="check" style="font-family:var(--sans)"><input id="s-sugg" type="checkbox" ${s.suggestions ? 'checked' : ''}>Suggest next instructions after a reply</label>
      </div></div><div class="acts"><button class="btn primary" type="submit">Save settings</button></div></form>
      <div class="card"><p class="section-t">Tools on this server · drop a .js file in <code>studio\\tools\\</code></p><div class="facts">${S.tools.map((t) => `<div>${ic(RunModel.kindOf(t.name))}<span><b>${esc(t.name)}</b> <span class="muted">${esc(t.description)}</span></span></div>`).join('')}</div></div>`);
    $('#s-think').value = String(s.think); $('#s-theme').value = s.theme || 'dark'; $('#s-ide').value = ide();
    $$('.sw', p).forEach((b) => b.onclick = () => { $('#s-accent').value = b.dataset.c; $$('.sw', p).forEach((x) => x.setAttribute('aria-pressed', x === b)); });
    $('#setform').onsubmit = async (e) => {
      e.preventDefault();
      if ($('#s-notify').checked && 'Notification' in window && Notification.permission === 'default') await Notification.requestPermission();
      S.settings = await api('/api/settings', 'PUT', { baseUrl: $('#s-base').value.trim(), model: $('#s-model').value.trim(), engine: $('#s-engine').value, think: $('#s-think').value === 'true', root: $('#s-root').value.trim(),
        baseFolders: $('#s-bases').value.split('\n').map((x) => x.trim()).filter(Boolean), theme: $('#s-theme').value, accent: $('#s-accent').value, ide: $('#s-ide').value, desktopNotify: $('#s-notify').checked, suggestions: $('#s-sugg').checked });
      applyTheme(); checkHealth(); toast('Settings saved');
    };
  },
};

// ---------- keyboard ----------
document.addEventListener('keydown', (e) => {
  const typing = /INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '');
  if (e.key === 'Escape') { if (!$('#inbox').hidden) return closeInbox(); $('#app').classList.remove('list-open', 'insp-open'); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (S.view !== 'runs') setView('runs').then(() => $('#q').focus()); else { $('#app').classList.add('list-open'); $('#q').focus(); } }
  if (!typing && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'n') { e.preventDefault(); newRun(); }
});
$$('#rail .rl[data-view]').forEach((b) => b.onclick = () => setView(b.dataset.view));
window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (VIEWS.includes(h) && h !== S.view) setView(h); }); // back button, typed #view

// ---------- boot ----------
(async () => {
  paintIcons();
  try {
    [S.settings, S.tools, S.engines, S.bots] = await Promise.all([api('/api/settings'), api('/api/tools'), api('/api/engines'), api('/api/bots')]);
  } catch (e) { $('#runhead').innerHTML = `<div class="err">Studio server not reachable: ${esc(e.message)}</div>`; return; }
  applyTheme(); applyChatBots(); await Promise.all([refresh(), checkHealth(), loadModels(), loadInbox(), loadApprovals()]);
  const last = sessionStorage.getItem('studio.run');
  try { S.main = await api('/api/main'); } catch { S.main = { entries: [] }; }
  const mainIds = new Set(mainEntries().map((e) => e.thread));
  const t = last === 'main' ? null : S.threads.find((x) => x.id === last) || S.threads.find((x) => (x.state === 'waiting' || x.state === 'running') && !mainIds.has(x.id)) || null; // Main is home; a fresh tab goes straight to a non-Main chat that needs you
  S.inMain = !t; if (S.inMain) { clearInterval(S.mainTimer); S.mainTimer = setInterval(() => refreshMain(), 2000); }
  if (t) { S.run = await loadRun(t.id); S.bot = botOf(t.bot); } else S.bot = (S.threads[0] && botOf(S.threads[0].bot)) || S.bots[0] || null;
  { const h = location.hash.slice(1) || BOOT_HASH; await setView(VIEWS.includes(h) ? h : 'runs'); } // the hash may change while boot loads
  await loadModels(); maybeAttach(); setInterval(() => { if (!S.inMain && !S.live) maybeAttach(); }, 4000);
  setInterval(() => { if (!S.live) { loadInbox(); checkHealth(); } }, 10000);
  setInterval(loadApprovals, 3000);
  // Factory rail badge: the state word from /api/factory/status (processes, relay, files), nothing else
  /* the badge is a lamp, not a word: dim red = stopped, amber = running or starting, bright red = error, grey = no data */
  const factoryBadge = async () => { const b = $('#n-factory'), lit = (c, glow) => { b.textContent = ''; b.style.cssText = `min-width:0;width:9px;height:9px;padding:0;border-radius:50%;background:${c};box-shadow:${glow ? '0 0 6px ' + c : 'none'};border:1px solid #0008`; };
    try { const s = await api('/api/factory/status'); lit(s.state === 'running' || s.state === 'starting' ? '#e0a13a' : s.state === 'stopped' ? '#7a3a30' : '#e0675a', s.state !== 'stopped'); b.title = 'Factory ' + s.state + ': ' + s.why; b.setAttribute('aria-label', 'Factory ' + s.state); }
    catch { lit('#5b4a3a', false); b.title = 'Factory status did not load'; } };
  factoryBadge(); setInterval(() => { if (!document.hidden) factoryBadge(); }, 15000);
  // run states change in other tabs and in Schedule: refresh the list every 5 s, redraw only on change
  setInterval(async () => { if (document.hidden) return; const before = S.threads.map((t) => t.id + t.state + t.updated).join(); await refresh().catch(() => {}); if (S.view === 'runs' && S.threads.map((t) => t.id + t.state + t.updated).join() !== before) { drawRuns(); if (!S.live) renderAround(); } }, 5000);
  window.addEventListener('resize', () => { if (!S.live) renderAround(); });
})();
