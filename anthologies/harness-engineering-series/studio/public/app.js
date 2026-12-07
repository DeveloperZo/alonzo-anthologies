'use strict';
const $ = (s) => document.querySelector(s);
const api = async (url, method = 'GET', body) => {
  const r = await fetch(url, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json(); if (!r.ok) throw new Error(j.error || r.status); return j;
};
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const S = { settings: {}, bots: [], bot: null, threads: [], allThreads: [], thread: null, art: null, ver: null, abort: null, tools: [], engines: ['direct'], view: 'sessions', health: {}, nArt: 0, sched: [] };
const PRESETS = { Blue: '#2b7fff', Purple: '#7c4dcc', Green: '#2fa36b', Orange: '#e0802b' };

function applyTheme() {
  const s = S.settings, r = document.documentElement;
  r.dataset.theme = s.theme; r.style.setProperty('--accent', s.accent); r.style.setProperty('--font', s.font); r.style.setProperty('--fs', s.fontSize + 'px');
}
async function saveSettings(p) { S.settings = await api('/api/settings', 'PUT', p); applyTheme(); checkHealth(); }
async function checkHealth() {
  S.health = await api('/api/health'); const h = S.health;
  $('#health').textContent = h.ok ? `${h.model} @ ${h.baseUrl}${h.modelPresent ? '' : ' (model not found!)'}` : `model server unreachable: ${h.baseUrl}`;
  renderChips();
}

// ---------- navigation ----------
const BOOT_VIEW = location.hash.slice(1); // read before boot rewrites the hash
const VIEWS = ['sessions', 'bots', 'schedule', 'artifacts', 'projects', 'settings', 'discover', 'library', 'taskrunner'];
async function setView(v) {
  S.view = v; if (location.hash.slice(1) !== v) history.replaceState(null, '', '#' + v); // live-reload lands on this view
  document.querySelectorAll('.nav').forEach(n => n.classList.toggle('on', n.dataset.view === v));
  document.querySelectorAll('#activity button').forEach(n => n.classList.toggle('on', n.dataset.view === v));
  await refreshCounts();
  await renderSide();
  if (v === 'sessions') showChat();
  else if (v === 'bots') editBot(S.bot && S.bot.id);
  else if (v === 'schedule') showSchedule();
  else if (v === 'artifacts') showArtifacts();
  else if (v === 'projects') showProjects();
  else if (v === 'settings') showSettings();
  else showSoon(v);
}
async function refreshCounts() {
  S.allThreads = await api('/api/threads'); S.nArt = (await api('/api/artifacts')).length; S.sched = await api('/api/schedule');
  $('#n-sessions').textContent = S.allThreads.length || ''; $('#n-bots').textContent = S.bots.length || '';
  $('#n-artifacts').textContent = S.nArt || ''; $('#n-schedule').textContent = S.sched.length || '';
}
function renderChips() {
  $('#chips').innerHTML = '';
  for (const b of S.bots) {
    const d = document.createElement('button'); d.className = 'chip' + (S.bot && S.bot.id === b.id ? ' sel' : ''); d.dataset.bot = b.id;
    d.innerHTML = `<span class="av">${esc(b.emoji || '🤖')}<span class="dot ${S.health.ok ? '' : 'off'}"></span></span>${esc(b.name)}`;
    d.onclick = () => selectBot(b.id);
    $('#chips').append(d);
  }
  $('#rootlabel').textContent = S.bot ? '📁 ' + (S.bot.root || S.health.root || 'repo') : '';
  $('#rootlabel').title = 'Working root for this bot\'s file and command tools';
}
function itemRow(html, onclick, sel, onx, xtitle) {
  const d = document.createElement('div'); d.className = 'item' + (sel ? ' sel' : ''); d.innerHTML = html + (onx ? `<button class="x" title="${xtitle}">✕</button>` : '');
  d.onclick = onclick; if (onx) d.querySelector('.x').onclick = (e) => { e.stopPropagation(); onx(); };
  return d;
}
async function renderSide() {
  const sb = $('#sidebody'); sb.innerHTML = ''; const v = S.view;
  if (v === 'sessions') {
    sb.insertAdjacentHTML('beforeend', '<input id="searchbox" placeholder="Search all sessions…"><div class="side-sec">All threads</div><div id="hits"></div>');
    $('#searchbox').oninput = searchSessions;
    for (const t of S.allThreads) {
      const b = S.bots.find(x => x.id === t.bot) || {};
      sb.append(itemRow(`<span>${esc(b.emoji || '🤖')}</span><span class="t">${esc(t.title)}</span>`, () => openThread(t.id, t.bot), S.thread && S.thread.id === t.id,
        async () => { await api('/api/threads/' + t.id, 'DELETE'); if (S.thread && S.thread.id === t.id) S.thread = null; await refreshCounts(); await renderSide(); showChat(); }, 'Delete thread'));
    }
    if (!S.allThreads.length) sb.insertAdjacentHTML('beforeend', '<div class="muted" style="padding:10px">No threads yet.</div>');
  } else if (v === 'bots') {
    sb.insertAdjacentHTML('beforeend', '<div class="side-sec">Bots <button id="btn-newbot" title="New bot">+ New</button></div>');
    for (const b of S.bots) sb.append(itemRow(`<span>${esc(b.emoji || '🤖')}</span><span class="t">${esc(b.name)}</span>`, () => { S.bot = b; renderChips(); renderSide(); editBot(b.id); }, S.bot && S.bot.id === b.id));
    $('#btn-newbot').onclick = () => editBot(null);
  } else if (v === 'artifacts') {
    sb.insertAdjacentHTML('beforeend', '<div class="side-sec">Library</div>');
    for (const a of await api('/api/artifacts')) sb.append(itemRow(`<span>📦</span><span class="t">${esc(a.title)}</span><span class="muted">v${a.current}</span>`, () => openArtifact(a.id)));
  } else if (v === 'schedule') {
    sb.insertAdjacentHTML('beforeend', '<div class="side-sec">Scheduled prompts</div>');
    for (const i of S.sched) sb.append(itemRow(`<span>🗓️</span><span class="t">${esc(i.prompt)}</span><span class="muted">${i.everyMinutes}m</span>`, showSchedule));
  } else if (v === 'projects') {
    const p = await api('/api/projects');
    sb.insertAdjacentHTML('beforeend', `<div class="side-sec">Favourites (${p.favourites.length}) <button id="btn-savefav" title="Save the current folder as a project">💾 Save current</button></div>`);
    if (!p.favourites.length) sb.insertAdjacentHTML('beforeend', '<div class="emptybox">No projects saved yet.<br>Press <b>Save current</b> to keep this bot\'s folder as a project.</div>');
    for (const f of p.favourites) sb.append(itemRow(`<span>⭐</span><span class="t" title="${esc(f.path)}">${esc(f.name)}</span>`, () => setRoot(f.path), S.bot && S.bot.root === f.path,
      async () => { await api('/api/projects?path=' + encodeURIComponent(f.path), 'DELETE'); renderSide(); }, 'Remove favourite'));
    sb.insertAdjacentHTML('beforeend', `<div class="side-sec">Git (${p.git.length})</div>`);
    if (!p.git.length) sb.insertAdjacentHTML('beforeend', '<div class="emptybox">No repos found. Set base folders in Settings.</div>');
    for (const g of p.git) sb.append(itemRow(`<span>🌿</span><span class="t" title="${esc(g.path)}">${esc(g.name)}</span>`, () => setRoot(g.path), S.bot && S.bot.root === g.path));
    $('#btn-savefav').onclick = async () => { const cur = S.bot && S.bot.root || S.health.root; try { await api('/api/projects', 'POST', { path: cur }); renderSide(); } catch (e) { alert(e.message); } };
  }
}
let _st; function searchSessions(e) {
  clearTimeout(_st); const q = e.target.value.trim(); _st = setTimeout(async () => {
    const h = $('#hits'); if (q.length < 2) { h.innerHTML = ''; return; }
    const r = await api('/api/search?q=' + encodeURIComponent(q)); h.innerHTML = '';
    for (const x of r) h.append(itemRow('<span class="t">' + esc(x.title) + '<div class="muted">' + esc(x.role) + ': ' + esc(x.snippet) + '</div></span>', () => openThread(x.thread, x.bot)));
    if (!r.length) h.innerHTML = '<div class="muted" style="padding:6px 10px">No matches.</div>';
  }, 250);
}
async function setRoot(path) {
  if (!S.bot) return;
  const { id, ...rest } = S.bot; const b = await api('/api/bots/' + id, 'PUT', { ...rest, root: path });
  await loadBots(); S.bot = S.bots.find(x => x.id === id); renderChips(); renderSide(); showProjects();
}
async function loadBots() { S.bots = await api('/api/bots'); renderChips(); }
async function selectBot(id) {
  S.bot = S.bots.find(b => b.id === id); S.thread = null;
  const ts = await api('/api/threads?bot=' + id);
  if (ts[0]) S.thread = await api('/api/threads/' + ts[0].id); else if (S.view === 'sessions' || true) S.thread = await api('/api/threads', 'POST', { bot: id });
  await setView('sessions');
}
async function newThread() { if (!S.bot) return; S.thread = await api('/api/threads', 'POST', { bot: S.bot.id }); await setView('sessions'); }
async function openThread(id, bot) { if (bot && (!S.bot || S.bot.id !== bot)) S.bot = S.bots.find(b => b.id === bot); S.thread = await api('/api/threads/' + id); renderChips(); showChat(); renderSide(); }

// ---------- chat ----------
function showChat() {
  loadModelPick(); $('#page').hidden = true; $('#chat').hidden = false; renderChips();
  const m = $('#msgs'); m.innerHTML = '';
  if (!S.thread) { m.innerHTML = '<div class="muted" style="padding:20px">Pick a bot above to start a thread.</div>'; return; }
  const pending = {};
  for (const msg of S.thread.messages) {
    if (msg.role === 'user') addMsg('user', msg.content);
    else if (msg.role === 'assistant') {
      if (msg.content) addMsg('assistant', msg.content);
      for (const c of msg.tool_calls || []) pending[c.function.name] = addTool(m, c.function.name, c.function.arguments);
    } else if (msg.role === 'tool') { const t = pending[msg.tool_name]; try { if (t) fillTool(t, JSON.parse(msg.content)); } catch {} }
  }
  m.scrollTop = m.scrollHeight;
}
// clickable file paths: inline code that looks like a path opens the file viewer
function linkPaths(el) {
  el.querySelectorAll('code').forEach(c => {
    if (c.closest('pre') || c.classList.contains('fl')) return;
    const t = c.textContent.trim();
    if (/^[\w.\-\/\\ ]*[\w\-]\.\w{1,8}$/.test(t) && !/\s{2}/.test(t) && !/^https?:/.test(t)) { c.classList.add('fl'); c.title = 'Open file'; c.onclick = () => openFile(t); }
  });
  el.querySelectorAll('iframe.widget').forEach(f => { if (!f.dataset.src) return; f.srcdoc = f.dataset.src; f.removeAttribute('data-src'); });
}
async function openFile(p) {
  const v = $('#viewer'); v.hidden = false; v.innerHTML = `<div class="vh"><b>${esc(p)}</b><span class="spacer"></span><span class="muted" id="vmeta"></span><button id="vclose">✕</button></div><pre></pre>`;
  $('#vclose').onclick = () => { v.hidden = true; };
  try {
    const f = await api(`/api/file?bot=${S.bot ? S.bot.id : ''}&path=${encodeURIComponent(p)}`);
    $('#vmeta').textContent = `${f.size} bytes${f.sha256 ? ' · sha256 ' + f.sha256.slice(0, 12) : ''}${f.truncated ? ' · truncated' : ''}`;
    v.querySelector('pre').innerHTML = f.content.split('\n').map(l => `<span>${esc(l) || ' '}</span>`).join('');
  } catch (e) { v.querySelector('pre').textContent = 'Cannot open: ' + e.message; }
}
function addMsg(role, text) {
  const w = document.createElement('div'); w.className = 'msg ' + role;
  w.innerHTML = `<div class="who">${role === 'user' ? 'You' : esc(S.bot ? S.bot.name : 'Bot')}</div><div class="body"></div>`;
  const b = w.querySelector('.body');
  if (role === 'user') b.textContent = text; else { b.innerHTML = renderMarkdown(text || ''); linkPaths(b); }
  $('#msgs').append(w); return b;
}
function addTool(parent, name, args) {
  const d = document.createElement('details'); d.className = 'tool'; d.open = true; if (args && typeof args.path === 'string') d.dataset.path = args.path;
  d.innerHTML = `<summary>🔧 ${esc(name)}(${esc(JSON.stringify(args).slice(0, 140))}) <span class="st">…running</span></summary><pre class="args">${esc(JSON.stringify(args, null, 2))}</pre><pre class="res"></pre>`;
  parent.append(d); return d;
}
function fillTool(d, res) {
  const { diff, ...rest } = res;
  d.querySelector('.res').textContent = JSON.stringify(rest, null, 2);
  if (diff) {
    const dd = document.createElement('pre'); dd.className = 'diff';
    dd.innerHTML = diff.split('\n').map(l => `<span class="${l[0] === '+' && !l.startsWith('+++') ? 'a' : l[0] === '-' && !l.startsWith('---') ? 'd' : 'h'}">${esc(l)}</span>`).join('');
    d.append(dd);
  }
  const pth = d.dataset.path; if (pth && res.ok) { const s = d.querySelector('summary'); if (!s.querySelector('.fl')) { const a = document.createElement('a'); a.className = 'fl'; a.textContent = ' 📄 ' + pth; a.onclick = (e) => { e.preventDefault(); e.stopPropagation(); openFile(pth); }; s.append(a); } }
  d.querySelector('.st').textContent = res.ok ? '✓' : (res.denied ? '⛔ denied' : '✗ ' + (res.error || ''));
  if (!res.ok) d.classList.add('bad');
  if (res.ok && res.id && res.version) {
    const c = document.createElement('span'); c.className = 'art-chip'; c.textContent = `📦 ${res.id} v${res.version}`; c.onclick = () => openArtifact(res.id, res.version);
    d.after(c);
  }
}
async function send(text) {
  if (!S.thread || S.abort) return;
  addMsg('user', text);
  let body = addMsg('assistant', ''), raw = '';
  const tools = [];
  S.abort = new AbortController(); $('#send').hidden = true; $('#stop').hidden = false;
  const m = $('#msgs');
  try {
    const r = await fetch(`/api/threads/${S.thread.id}/chat`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message: text }), signal: S.abort.signal });
    const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '';
    for (;;) {
      const { value, done } = await rd.read(); if (done) break;
      buf += dec.decode(value, { stream: true });
      let i; while ((i = buf.indexOf('\n\n')) >= 0) {
        const chunk = buf.slice(0, i); buf = buf.slice(i + 2);
        const ev = (chunk.match(/^event: (.*)$/m) || [])[1], d = JSON.parse((chunk.match(/^data: (.*)$/m) || [, '{}'])[1]);
        if (ev === 'delta') { raw += d.text; body.innerHTML = renderMarkdown(raw); if (!/```[a-z]*$/.test(raw) && (raw.match(/```/g) || []).length % 2 === 0) linkPaths(body); }
        else if (ev === 'approval_request') addApproval(d);
        else if (ev === 'suggestions') addSuggestions(d.items);
        else if (ev === 'tool_call') tools.push(addTool(m, d.name, d.arguments));
        else if (ev === 'tool_result') { const t = tools.find(x => x.querySelector('.st').textContent === '…running'); if (t) fillTool(t, d.result); body = addMsg('assistant', ''); raw = ''; }
        else if (ev === 'artifact') openArtifact(d.id, d.version);
        else if (ev === 'usage') {
          if (d.kind !== 'suggest') { const u = document.createElement('div'); u.className = 'usage'; u.textContent = `${d.model} · prompt ${d.prompt_eval_count} tok · out ${d.eval_count} tok · ${(d.total_duration / 1e9).toFixed(1)}s`; m.append(u); setMeter(d.prompt_eval_count + d.eval_count, d.ctx_max); }
        }
        else if (ev === 'error') { const e = document.createElement('div'); e.className = 'err'; e.textContent = 'Error: ' + d.message; m.append(e); }
        m.scrollTop = m.scrollHeight;
      }
    }
  } catch (e) { if (e.name !== 'AbortError') { const x = document.createElement('div'); x.className = 'err'; x.textContent = String(e); m.append(x); } }
  document.querySelectorAll('.msg.assistant').forEach(x => { if (!x.querySelector('.body').textContent.trim()) x.remove(); });
  S.abort = null; $('#send').hidden = false; $('#stop').hidden = true;
  S.thread = await api('/api/threads/' + S.thread.id); await refreshCounts(); renderSide();
}

function setMeter(used, max) {
  const pct = Math.min(100, Math.round(100 * used / max)); const mt = $('#ctxmeter');
  mt.querySelector('i').style.width = pct + '%'; mt.querySelector('b').textContent = `${used}/${max} (${pct}%)`; mt.dataset.used = used; mt.dataset.max = max;
}
function addApproval(d) {
  const a = document.createElement('div'); a.className = 'approval'; a.dataset.id = d.id;
  a.innerHTML = `<b>🔐 Approve tool call?</b> <code>${esc(d.name)}</code><pre style="margin:6px 0;white-space:pre-wrap">${esc(JSON.stringify(d.arguments, null, 2))}</pre>
    <button class="ok" data-d="once">Approve once</button><button data-d="always">Always allow ${esc(d.name)}</button><button class="no" data-d="reject">Reject</button>`;
  a.querySelectorAll('button').forEach(b => b.onclick = async () => { await api('/api/approvals/' + d.id, 'POST', { decision: b.dataset.d }); a.innerHTML = `<b>${b.dataset.d === 'reject' ? '⛔ Rejected' : '✅ Approved (' + b.dataset.d + ')'}</b> <code>${esc(d.name)}</code>`; });
  $('#msgs').append(a); $('#msgs').scrollTop = $('#msgs').scrollHeight;
}
function addSuggestions(items) {
  document.querySelectorAll('.sugg').forEach(x => x.remove());
  const s = document.createElement('div'); s.className = 'sugg';
  items.forEach(t => { const b = document.createElement('button'); b.textContent = t; b.onclick = () => { s.remove(); send(t); }; s.append(b); });
  $('#msgs').append(s); $('#msgs').scrollTop = $('#msgs').scrollHeight;
}
async function loadBell() {
  const n = await api('/api/notifications'); const u = n.filter(x => !x.read).length; $('#n-bell').textContent = u || '';
  const box = $('#notif'); box.innerHTML = n.length ? n.map(x => `<div class="n ${x.read ? '' : 'unread'}" data-t="${x.thread || ''}" data-b="${x.bot || ''}"><b>${esc(x.kind)}</b> ${esc(x.text)}<div class="muted">${x.ts}</div></div>`).join('') : '<div class="muted">No notifications.</div>';
  box.querySelectorAll('.n').forEach(e => e.onclick = async () => { if (e.dataset.t) { box.hidden = true; await setView('sessions'); openThread(e.dataset.t, e.dataset.b); } });
}
$('#btn-bell').onclick = async () => { const box = $('#notif'); await loadBell(); box.hidden = !box.hidden; if (!box.hidden) { await api('/api/notifications', 'POST'); $('#n-bell').textContent = ''; } };
setInterval(() => { if ($('#notif').hidden) loadBell().catch(() => {}); }, 8000);
async function loadModelPick() {
  const models = await api('/api/models'); const cur = (S.thread && S.thread.model) || (S.bot && S.bot.model) || S.settings.model;
  const all = [...new Set([cur, S.settings.model, ...models])];
  $('#model-pick').innerHTML = all.map(m => `<option ${m === cur ? 'selected' : ''}>${esc(m)}</option>`).join('');
}
$('#model-pick').onchange = async (e) => { if (S.thread) { S.thread = await api('/api/threads/' + S.thread.id, 'PUT', { model: e.target.value }); } };

// ---------- artifacts panel ----------
async function openArtifact(id, ver) {
  const list = await api('/api/artifacts');
  const sel = $('#art-select'); sel.innerHTML = list.map(a => `<option value="${a.id}">${esc(a.title)} (${a.type})</option>`).join('');
  if (!list.find(a => a.id === id)) return;
  sel.value = id; S.art = await api('/api/artifacts/' + id); S.ver = Number(ver || S.art.current);
  const vs = $('#ver-select'); vs.innerHTML = S.art.versions.slice().reverse().map(v => `<option value="${v.n}">v${v.n} · ${v.created.slice(11, 19)} ${esc(v.note || v.by || '')}</option>`).join('');
  vs.value = S.ver; $('#panel').hidden = false; renderArtifact(); refreshCounts();
}
function renderArtifact() {
  $('#art-frame').src = `/api/artifacts/${S.art.id}/v/${S.ver}/render`;
  $('#btn-revert').disabled = S.ver === S.art.current;
  if (!$('#art-src').hidden) api(`/api/artifacts/${S.art.id}/v/${S.ver}`).then(v => { $('#art-src').textContent = v.content; });
}
$('#art-select').onchange = (e) => openArtifact(e.target.value);
$('#ver-select').onchange = (e) => { S.ver = Number(e.target.value); renderArtifact(); };
$('#btn-revert').onclick = async () => { const r = await api(`/api/artifacts/${S.art.id}/revert`, 'POST', { version: S.ver }); openArtifact(S.art.id, r.version); };
$('#btn-src').onclick = () => { const p = $('#art-src'); p.hidden = !p.hidden; $('#art-frame').hidden = !p.hidden; renderArtifact(); };
$('#btn-closepanel').onclick = () => { $('#panel').hidden = true; };
$('#btn-panel').onclick = async () => { const l = await api('/api/artifacts'); if (l[0]) openArtifact(l[0].id); else setView('artifacts'); };

// ---------- pages ----------
function page(html) { $('#chat').hidden = true; const p = $('#page'); p.hidden = false; p.innerHTML = html; return p; }
async function showArtifacts() {
  const l = await api('/api/artifacts');
  const p = page(`<h2>📦 Artifacts</h2><div class="cards">${l.map(a => `<div class="card" data-id="${a.id}"><b>${esc(a.title)}</b><div class="muted">${a.type} · ${a.versions.length} versions · by ${esc(a.versions[0].by || '?')}</div><div class="muted">${a.updated}</div></div>`).join('') || '<p class="muted">No artifacts yet. Ask Scribe to make one.</p>'}</div>`);
  p.querySelectorAll('.card').forEach(c => c.onclick = () => openArtifact(c.dataset.id));
}
function showSoon(v) {
  const names = { discover: 'Discover', library: 'Library', taskrunner: 'Task Runner' };
  page(`<h2>${names[v]}</h2><p><span class="soon" style="font-size:1em;padding:3px 10px">not built yet</span></p><p class="muted">Nothing here is faked. This section has no backend.</p>`);
}
async function showProjects() {
  const root = S.bot && S.bot.root || S.health.root;
  const p = page(`<h2>📁 Projects</h2><p>Bot <b>${esc(S.bot ? S.bot.name : '-')}</b> works in: <code id="cur-root">${esc(root)}</code></p>
    <p class="muted">Pick a favourite or a git repo in the side panel to make it this bot's working root. File and command tools are confined to it.</p>
    <label>Add a folder as favourite</label><input id="fav-path" placeholder="F:\\Programming\\my-project"><p><button id="fav-add" class="primary">Save as favourite</button></p>
    <p class="muted">Git repos are found under the base folders in Settings (default F:\\Programming), two levels deep.</p>`);
  $('#fav-add').onclick = async () => { try { await api('/api/projects', 'POST', { path: $('#fav-path').value.trim() }); renderSide(); $('#fav-path').value = ''; } catch (e) { alert(e.message); } };
}
async function showSchedule() {
  S.sched = await api('/api/schedule');
  const p = page(`<h2>🗓️ Schedule</h2><p class="muted">A real timer: the server checks every 15 s and runs the prompt on the bot in a new thread.</p>
    <label>Bot</label><select id="sc-bot">${S.bots.map(b => `<option value="${b.id}">${esc(b.name)}</option>`).join('')}</select>
    <label>Prompt</label><input id="sc-prompt" placeholder="Summarise what is in the work folder"><label>Every N minutes</label><input id="sc-min" type="number" value="60" style="width:100px"><label><input id="sc-once" type="checkbox" style="width:auto"> one-shot (run once, then pause)</label>
    <p><button class="primary" id="sc-add">Add</button></p><h3>Scheduled (${S.sched.length})</h3>
    ${S.sched.map(i => `<div class="card" style="cursor:default;margin-bottom:8px"><b>${esc(i.prompt)}</b> <span class="muted">bot ${esc(i.bot)} · every ${i.everyMinutes} min · ${i.enabled ? 'active' : 'paused'}</span>
      <div class="muted">next ${i.nextRun} · last ${i.lastRun || 'never'}</div>
      <button data-run="${i.id}">Run now</button> <button data-tog="${i.id}">${i.enabled ? 'Pause' : 'Resume'}</button> <button data-del="${i.id}">Delete</button>
      ${i.lastThread ? `<button data-open="${i.lastThread}" data-bot="${i.bot}">Open last thread</button>` : ''}</div>`).join('') || '<p class="muted">Nothing scheduled.</p>'}`);
  $('#sc-add').onclick = async () => { await api('/api/schedule', 'POST', { bot: $('#sc-bot').value, prompt: $('#sc-prompt').value, everyMinutes: Number($('#sc-min').value), once: $('#sc-once').checked }); await refreshCounts(); renderSide(); showSchedule(); };
  p.querySelectorAll('[data-run]').forEach(b => b.onclick = async () => { b.textContent = 'Running…'; await api(`/api/schedule/${b.dataset.run}/run`, 'POST'); await refreshCounts(); showSchedule(); });
  p.querySelectorAll('[data-tog]').forEach(b => b.onclick = async () => { const it = S.sched.find(x => x.id === b.dataset.tog); await api('/api/schedule/' + it.id, 'PUT', { enabled: !it.enabled }); showSchedule(); });
  p.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { await api('/api/schedule/' + b.dataset.del, 'DELETE'); await refreshCounts(); renderSide(); showSchedule(); });
  p.querySelectorAll('[data-open]').forEach(b => b.onclick = async () => { await setView('sessions'); openThread(b.dataset.open, b.dataset.bot); });
}
async function showSettings() {
  const s = S.settings, models = await api('/api/models');
  const p = page(`<h2>⚙️ Settings</h2><h3>Model server</h3>
    <label>Base URL (the one setting to change for habanero)</label><input id="s-base" value="${esc(s.baseUrl)}">
    <label>Default model name</label><input id="s-model" list="models" value="${esc(s.model)}"><datalist id="models">${models.map(m => `<option>${esc(m)}</option>`).join('')}</datalist>
    <label>Thinking</label><select id="s-think"><option value="false">off (faster)</option><option value="true">on</option></select>
    <label>Default tool work root (files and commands are confined here unless a bot has a project root)</label><input id="s-root" value="${esc(s.root)}">
    <label>Git base folders (one per line)</label><textarea id="s-bases" style="min-height:60px">${esc((s.baseFolders || []).join('\n'))}</textarea>
    <h3>Look</h3>
    <label>Theme</label><select id="s-theme"><option>dark</option><option>light</option></select>
    <label>Accent colour</label><input id="s-accent" type="color" value="${esc(s.accent)}" style="width:80px;height:36px">
    <span id="presets">${Object.entries(PRESETS).map(([n, c]) => `<button data-c="${c}" style="border-color:${c}">${n}</button>`).join(' ')}</span>
    <label>Font</label><input id="s-font" value="${esc(s.font)}"><label>Font size (px)</label><input id="s-fs" type="number" value="${s.fontSize}">
    <p><button class="primary" id="s-save">Save</button> <span class="muted">Stored in studio\\settings.json. Port and LAN password are file-only.</span></p>
    <h3>Tools (drop a .js file in studio\\tools\\)</h3><div class="muted">${S.tools.map(t => `<b>${t.name}</b>: ${esc(t.description)}`).join('<br>')}</div>`);
  $('#s-think').value = String(s.think); $('#s-theme').value = s.theme;
  p.querySelectorAll('#presets button').forEach(b => b.onclick = () => { $('#s-accent').value = b.dataset.c; document.documentElement.style.setProperty('--accent', b.dataset.c); });
  $('#s-save').onclick = async () => {
    await saveSettings({ baseUrl: $('#s-base').value.trim(), model: $('#s-model').value.trim(), think: $('#s-think').value === 'true', root: $('#s-root').value.trim(),
      baseFolders: $('#s-bases').value.split('\n').map(x => x.trim()).filter(Boolean), theme: $('#s-theme').value, accent: $('#s-accent').value, font: $('#s-font').value, fontSize: Number($('#s-fs').value) });
    $('#s-save').textContent = 'Saved ✓';
  };
}
function editBot(id) {
  const b = id ? S.bots.find(x => x.id === id) : { name: '', emoji: '🤖', model: S.settings.model, tools: ['remember'], instructions: '' };
  const p = page(`<h2>${id ? 'Edit bot' : 'New bot'}</h2><label>Name</label><input id="b-name" value="${esc(b.name)}" ${id ? 'disabled' : ''}>
    <label>Emoji</label><input id="b-emoji" value="${esc(b.emoji || '')}" style="width:80px">
    <label>Model</label><input id="b-model" value="${esc(b.model || '')}"><label>Engine (direct = Studio tool loop, opencode = OpenCode harness)</label><select id="b-engine">${S.engines.map(e => `<option ${((b.engine || S.settings.engine) === e) ? 'selected' : ''}>${e}</option>`).join('')}</select>
    <label>Instructions (system prompt)</label><textarea id="b-ins">${esc(b.instructions || '')}</textarea>
    <label>Tools</label><div id="b-tools">${S.tools.map(t => `<label style="display:inline-block;margin-right:14px"><input type="checkbox" style="width:auto" value="${t.name}" ${(b.tools || []).includes(t.name) ? 'checked' : ''}> ${t.name}</label>`).join('')}</div>
    <h4>Memory <span class="muted">(saved by the remember tool, injected into the prompt)</span></h4><div id="b-mem" class="muted"></div>
    <p><button class="primary" id="b-save">Save</button> ${id ? '<button id="b-del">Delete bot</button>' : ''} <span class="muted">${id ? 'File: studio\\bots\\' + id + '.json' : ''}</span></p>`);
  const loadMem = async () => { if (!id) return; const m = await api('/api/memory/' + id); $('#b-mem').innerHTML = m.map(x => `• ${esc(x.fact)} <button data-id="${x.id}">forget</button>`).join('<br>') || 'nothing yet'; $('#b-mem').querySelectorAll('button').forEach(k => k.onclick = async () => { await api(`/api/memory/${id}?id=${k.dataset.id}`, 'DELETE'); loadMem(); }); };
  loadMem();
  $('#b-save').onclick = async () => {
    const o = { name: $('#b-name').value.trim(), emoji: $('#b-emoji').value, model: $('#b-model').value.trim(), engine: $('#b-engine').value, instructions: $('#b-ins').value,
      tools: [...$('#b-tools').querySelectorAll('input:checked')].map(i => i.value), options: b.options || {}, ...(b.root ? { root: b.root } : {}) };
    try { const r = id ? await api('/api/bots/' + id, 'PUT', o) : await api('/api/bots', 'POST', o); await loadBots(); await refreshCounts(); S.bot = S.bots.find(x => x.id === r.id); renderChips(); renderSide(); editBot(r.id); } catch (e) { alert(e.message); }
  };
  if (id) $('#b-del').onclick = async () => { if (confirm('Delete bot ' + b.name + '?')) { await api('/api/bots/' + id, 'DELETE'); S.bot = null; await loadBots(); if (S.bots[0]) await selectBot(S.bots[0].id); } };
}

// ---------- wiring ----------
$('#composer').onsubmit = (e) => { e.preventDefault(); const t = $('#input').value.trim(); if (t) { $('#input').value = ''; send(t); } };
$('#input').onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#composer').requestSubmit(); } };
$('#stop').onclick = () => S.abort && S.abort.abort();
$('#btn-newthread').onclick = newThread;
$('#btn-collapse').onclick = () => { $('#side').classList.add('collapsed'); $('#btn-expand').hidden = false; };
$('#btn-expand').onclick = () => { $('#side').classList.remove('collapsed'); $('#btn-expand').hidden = true; };
$('#btn-theme').onclick = async () => { await saveSettings({ theme: S.settings.theme === 'dark' ? 'light' : 'dark' }); };
document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { $('#side').classList.remove('collapsed'); $('#btn-expand').hidden = true; setView(b.dataset.view); });

(async () => {
  S.settings = await api('/api/settings'); S.tools = await api('/api/tools'); S.engines = await api('/api/engines'); applyTheme(); await checkHealth();
  await loadBots(); if (S.bots[0]) await selectBot(S.bots[0].id); else setView('bots');
  if (VIEWS.includes(BOOT_VIEW) && BOOT_VIEW !== S.view) setView(BOOT_VIEW);
})();
