// Bots tab: gallery, per-bot page, create/edit, quick talk. Own file; uses Studio's globals (S, api, esc, ic, ago, toast, openRun).
// Data: GET /api/bots/overview, /api/bots/:id/detail, /api/bots/tools (bots-api.js). Nothing here is invented: no data says "no data yet".
ICON.back ||= '<path d="M15 5l-7 7 7 7"/>'; ICON.x ||= '<path d="M6 6l12 12M18 6L6 18"/>'; ICON.search ||= '<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>';
const BotsView = (() => {
  const st = { filter: 'all', q: '', id: null, tab: 'usage', creating: false, data: [], detail: null, tools: [], err: '', timer: 0, talk: null };
  const fmt = (n) => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1000 ? (n / 1000).toFixed(n >= 1e4 ? 0 : 1) + 'k' : String(n || 0);
  const WORD = { running: 'Running', waiting: 'Waiting on you', idle: 'Idle' };
  const RUNWORD = { finished: 'finished', failed: 'failed', stopped: 'stopped', interrupted: 'stopped', running: 'running', waiting: 'waiting', idle: 'idle' };
  const root = () => $('#page');
  // Plain words for every tool. Internal names never show on a card or a form. risk: safe | asks (stops and waits for you)
  const CAP = {
    read_file: { w: 'Read files', d: 'Opens files in its work folder to answer from them.', risk: 'safe' },
    list_dir: { w: 'Browse folders', d: 'Looks at what is in a folder.', risk: 'safe' },
    write_file: { w: 'Create and change files', d: 'Writes files in its work folder.', risk: 'asks' },
    run_command: { w: 'Run commands', d: 'Runs commands on this PC. Destructive ones are blocked.', risk: 'asks' },
    remember: { w: 'Remember things', d: 'Keeps short facts for later chats.', risk: 'safe' },
    save_artifact: { w: 'Save pages and documents', d: 'Saves to Artifacts. Does not touch your files.', risk: 'safe' },
  };
  const capW = (n) => (CAP[n] || { w: n.replace(/_/g, ' ') }).w;
  const medal = (b, big) => { const e = /\p{Extended_Pictographic}/u.test(b.emoji || '') ? b.emoji : initials(b.name); return `<span class="bv-medal ${big ? 'big' : ''} ${b.route || ''}" aria-hidden="true">${esc(e)}</span>`; };
  const route = (r) => `<span class="bv-route ${r}" title="${r === 'home' ? 'Runs on the home model (habaneropowder on habanero): private, no metered cost' : 'Runs on a frontier model'}">${r === 'home' ? 'Home' : 'Frontier'}</span>`;
  const status = (s) => `<span class="bv-status ${s}"><i></i>${WORD[s] || s}</span>`;
  const capSummary = (t) => !t.length ? 'Talk only' : t.some((x) => (CAP[x] || {}).risk === 'asks') ? 'Can change things, asks first' : 'Read-only helper';
  const costTxt = (c) => c.usd === 0 ? '$0.00' : c.usd == null ? 'no data' : '$' + c.usd.toFixed(2);
  const lastTxt = (l) => l ? `${ago(l.at)} · ${RUNWORD[l.state] || l.state}` : 'never run';
  const spark = (week) => { const mx = Math.max(1, ...week.map((w) => w.tokens)); return `<svg class="bv-spark" viewBox="0 0 70 22" role="img" aria-label="Tokens per day, last 7 days: ${week.map((w) => w.day.slice(5) + ' ' + w.tokens).join(', ')}">${week.map((w, i) => { const h = w.tokens ? Math.max(2, 20 * w.tokens / mx) : 1; return `<rect x="${i * 10 + 1}" y="${22 - h}" width="7" height="${h}" rx="1" class="${w.tokens ? 'on' : ''}"><title>${w.day}: ${fmt(w.tokens)} tokens</title></rect>`; }).join('')}</svg>`; };

  async function load() {
    try { st.data = await api('/api/bots/overview'); st.err = ''; } catch (e) { st.err = e.message; }
    if (st.id) { try { st.detail = await api('/api/bots/' + st.id + '/detail'); } catch (e) { st.err = e.message; } }
  }
  function stop() { clearInterval(st.timer); st.timer = 0; }
  function poll() { stop(); st.timer = setInterval(async () => { if (S.view !== 'bots' || document.hidden || st.creating) return stop(); await load(); if (st.id) { if (st.tab !== 'edit') drawDetail(true); } else if (!st.creating) drawCards(); }, 6000); }

  // ---------- gallery ----------
  const shown = () => st.data.filter((b) => (st.filter === 'all' || (st.filter === 'running' ? b.status !== 'idle' : b.route === st.filter))
    && (!st.q || (b.name + ' ' + b.purpose + ' ' + b.model).toLowerCase().includes(st.q.toLowerCase())));
  // ---- visual parts: lamp, routing flow, capability glyphs, usage bar, run strip. Words go in tooltips. ----
  const GLYPH = { read_file: ['read', 'safe'], list_dir: ['list', 'safe'], write_file: ['write', 'asks'], run_command: ['cmd', 'asks'], remember: ['mem', 'safe'], save_artifact: ['art', 'safe'] };
  const lamp = (s) => `<span class="bv-lamp ${s}" role="img" aria-label="${WORD[s] || s}" title="${WORD[s] || s}"></span>`;
  const SLOTS = ['read_file', 'list_dir', 'save_artifact', 'remember', 'write_file', 'run_command'];
  const glyphs = (tools) => `<span class="bv-glyphs" role="img" aria-label="Capabilities: ${esc(tools.map(capW).join(', ') || 'talk only')}">${SLOTS.map((t) => { const on = tools.includes(t), g = GLYPH[t]; return `<span class="bv-gl ${on ? 'on' : 'off'} ${g[1]}" title="${esc(capW(t))}: ${on ? (g[1] === 'asks' ? 'on, asks you first' : 'on') : 'off'}">${ic(g[0])}</span>`; }).join('')}</span>`;
  // you -> bot -> model, one small picture; a dot travels while a run is live. Home = amber, frontier = jade.
  const flow = (b, big) => `<svg class="bv-flow ${b.route} ${b.status} ${big ? 'big' : ''}" viewBox="0 0 150 36" role="img" aria-label="Route: you to ${esc(b.name)} to ${esc(b.model)} (${b.route})"><title>You to ${esc(b.name)} to ${esc(b.model)} on the ${b.route === 'home' ? 'home server (habanero)' : 'frontier'}</title>
    <path class="ln" d="M14 13H75M75 13H136"/><circle class="pk" r="2.2" cy="13"><animate attributeName="cx" values="14;75;136" dur="1.6s" repeatCount="indefinite"/></circle>
    <circle class="nd you" cx="12" cy="13" r="5"/><rect class="nd bot" x="64" y="6" width="22" height="14" rx="4"/><rect class="nd mdl" x="126" y="5" width="20" height="16" rx="3"/>
    <text x="12" y="33" class="lb" text-anchor="middle">you</text><text x="75" y="33" class="lb" text-anchor="middle">bot</text><text x="136" y="33" class="lb" text-anchor="middle">${b.route === 'home' ? 'home' : 'cloud'}</text></svg>`;
  const useBar = (b, fleetMax) => { const pct = fleetMax ? Math.round(100 * b.today.tokens / fleetMax) : 0; return `<span class="bv-use" title="${fmt(b.today.tokens)} tokens today (${b.today.calls} call${b.today.calls === 1 ? '' : 's'}). Bar is relative to the busiest bot today."><i style="width:${Math.max(b.today.tokens ? 4 : 0, pct)}%"></i></span>`; };
  function card(b, fleetMax) {
    const fm = fleetMax == null ? Math.max(1, ...st.data.map((x) => x.today.tokens)) : fleetMax;
    return `<article class="bv-card ${b.status}" data-id="${esc(b.id)}" tabindex="0" aria-label="${esc(b.name)}: ${esc(WORD[b.status])}" title="${esc(b.purpose)}">
      <header>${medal(b)}${lamp(b.status)}<div class="bv-nm"><h3>${esc(b.name)}</h3><div class="bv-chips">${route(b.route)}<span class="bv-chip" title="Model">${esc(b.model)}</span></div></div>${glyphs(b.tools)}</header>
      <p class="bv-purpose">${esc(b.purpose)}</p>
      ${flow(b)}
      <div class="bv-viz"><div class="bv-vl"><span class="bv-k">Today</span><b title="${esc(b.today.cost.note)}">${b.today.tokens ? fmt(b.today.tokens) : '0'}<small> tok</small></b>${useBar(b, fm)}</div>
        <div class="bv-vl"><span class="bv-k">7 days</span>${spark(b.week)}</div>
        <div class="bv-vl"><span class="bv-k">Cost</span><b class="bv-cost" title="${esc(b.today.cost.note)}">${costTxt(b.today.cost)}</b></div></div>
      <footer><button class="bv-btn primary" data-talk="${esc(b.id)}">${ic('send')}Talk</button><span class="bv-tc" title="${esc(b.last ? 'Last run ' + new Date(b.last.at).toLocaleString() + ', ' + (RUNWORD[b.last.state] || b.last.state) : 'Never run')}"><i class="bv-ldot ${b.last ? b.last.state : ''}"></i>${esc(lastTxt(b.last))}</span></footer>
    </article>`;
  }
  function drawCards() {
    const g = $('#bv-grid'); if (!g) return;
    const list = shown(), run = st.data.filter((b) => b.status !== 'idle').length, tok = st.data.reduce((s, b) => s + b.today.tokens, 0);
    $('#bv-sub').textContent = st.err ? '' : `${st.data.length} bot${st.data.length === 1 ? '' : 's'} · ${run} running · ${fmt(tok)} tokens today · $0.00 spent (home model)`;
    $$('.bv-f').forEach((c) => c.setAttribute('aria-pressed', c.dataset.f === st.filter));
    if (st.err) g.innerHTML = `<div class="bv-empty" role="alert"><b>Could not load bots.</b><p>${esc(st.err)}</p><button class="bv-btn" id="bv-retry">Try again</button></div>`;
    else if (!st.data.length) g.innerHTML = `<div class="bv-empty"><b>No bots yet.</b><p>A bot is a name, instructions, a model and a few tools.</p><button class="bv-btn primary" data-new>New bot</button></div>`;
    else if (!list.length) g.innerHTML = `<div class="bv-empty"><b>No bot matches.</b><p>Clear the search or pick All.</p><button class="bv-btn" id="bv-clear">Show all</button></div>`;
    else g.innerHTML = list.map((b) => card(b)).join('') + (st.filter === 'all' && !st.q ? `<button class="bv-card ghost" data-new aria-label="New bot">${ic('plus')}<b>New bot</b><span>Start from a template</span></button>` : '');
    paintIcons(g); wireGrid(g);
  }
  function wireGrid(g) {
    $$('[data-talk]', g).forEach((e) => e.onclick = (ev) => { ev.stopPropagation(); talk(e.dataset.talk); });
    $$('[data-open]', g).forEach((e) => e.onclick = (ev) => { ev.stopPropagation(); open(e.dataset.open); });
    $$('.bv-card', g).forEach((e) => { e.onclick = () => open(e.dataset.id); e.onkeydown = (ev) => { if (ev.key === 'Enter' && ev.target === e) open(e.dataset.id); }; });
    const r = $('#bv-retry', g); if (r) r.onclick = async () => { await load(); drawCards(); };
    const c = $('#bv-clear', g); if (c) c.onclick = () => { st.q = ''; st.filter = 'all'; $('#bv-q').value = ''; drawCards(); };
    const n = $('[data-new]', g); if (n) n.onclick = () => create();
  }
  function gallery() {
    st.id = null; st.creating = false; st.detail = null;
    root().innerHTML = `<div class="bv wrap-bv"><header class="bv-head"><div><p class="bv-eyebrow">The bench</p><h1>Bots</h1><p class="bv-lede" id="bv-sub">Loading…</p></div>
      <div class="bv-tools"><label class="bv-search">${ic('search')}<span class="sr">Search bots</span><input id="bv-q" type="search" placeholder="Search bots" autocomplete="off" value="${esc(st.q)}"><kbd>/</kbd></label>
      <div class="bv-filters" role="group" aria-label="Filter">${[['all', 'All'], ['home', 'Home'], ['frontier', 'Frontier'], ['running', 'Running']].map(([k, w]) => `<button class="bv-f" data-f="${k}" aria-pressed="${st.filter === k}">${w}</button>`).join('')}</div>
      <button class="bv-btn primary" id="bv-new" aria-keyshortcuts="c" title="New bot (C)">${ic('plus')}New bot</button></div></header>
      <div class="bv-grid" id="bv-grid" aria-live="polite"></div></div>`;
    paintIcons(root());
    $('#bv-q').oninput = (e) => { st.q = e.target.value; drawCards(); };
    $$('.bv-f').forEach((c) => c.onclick = () => { st.filter = c.dataset.f; drawCards(); });
    $('#bv-new').onclick = () => create();
    drawCards(); load().then(() => { if (!st.id && !st.creating) drawCards(); });
    poll();
  }

  // ---------- one bot ----------
  async function open(id, tab) {
    st.id = id; st.tab = tab || st.tab; st.creating = false; st.detail = null;
    root().innerHTML = '<div class="bv"><p class="bv-lede">Loading…</p></div>';
    await load(); drawDetail(); poll();
  }
  function bars(u) {
    const sq = Math.sqrt, mx = Math.max(1, ...u.map((d) => sq(d.prompt + d.output))), W = 560, H = 140, bw = W / u.length;
    return `<svg class="bv-chart" viewBox="0 0 ${W} ${H + 22}" role="img" aria-label="Tokens per day, last 14 days">${[0, .5, 1].map((f) => `<line x1="0" x2="${W}" y1="${H - f * (H - 6)}" y2="${H - f * (H - 6)}" class="gl"/>`).join('')}<text x="2" y="10" class="ax">${fmt(Math.round(mx * mx))}</text>
      ${u.map((d, i) => { const tot = d.prompt + d.output, hT = tot ? (H - 6) * sq(tot) / mx : 0, hp = tot ? hT * d.prompt / tot : 0, ho = hT - hp, x = i * bw + bw * .18, w = bw * .64;
        return `<g><title>${d.day}: ${fmt(d.prompt)} in, ${fmt(d.output)} out, ${d.calls} call${d.calls === 1 ? '' : 's'}</title><rect x="${x}" y="${H - hp}" width="${w}" height="${Math.max(hp, d.calls ? 1 : 0)}" class="in"/><rect x="${x}" y="${H - hp - ho}" width="${w}" height="${ho}" class="out"/>${d.calls ? '' : `<rect x="${x}" y="${H - 1}" width="${w}" height="1" class="none"/>`}<text x="${x + w / 2}" y="${H + 14}" class="ax" text-anchor="middle">${d.day.slice(8)}</text></g>`; }).join('')}</svg>`;
  }
  const row = (cells) => `<tr>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;
  function pane(d) {
    const t = st.tab;
    if (t === 'usage') {
      const tot = d.usage.reduce((a, x) => ({ p: a.p + x.prompt, o: a.o + x.output, c: a.c + x.calls, ms: a.ms + x.ms }), { p: 0, o: 0, c: 0, ms: 0 });
      const strip = d.runList.length ? `<div class="bv-strip" role="img" aria-label="Recent runs">${d.runList.slice(0, 40).reverse().map((r) => `<i class="${r.state}" title="${esc(cleanTitle(r.title))} - ${ago(r.at)} - ${fmt(r.tokens)} tokens - ${esc(RUNWORD[r.state] || r.state)}"></i>`).join('')}<span>last ${Math.min(40, d.runList.length)} runs, oldest left</span></div>` : '';
      return `${strip}<div class="bv-kpis"><div><dt>Tokens today</dt><dd>${fmt(d.today.tokens)}</dd></div><div><dt>Cost today</dt><dd title="${esc(d.today.cost.note)}">${costTxt(d.today.cost)}</dd><small>${esc(d.today.cost.note)}</small></div><div><dt>14 days</dt><dd>${fmt(tot.p + tot.o)}</dd><small>${fmt(tot.p)} in · ${fmt(tot.o)} out · ${tot.c} calls</small></div><div><dt>Avg answer time</dt><dd>${tot.c ? (tot.ms / tot.c / 1000).toFixed(1) + 's' : 'no data'}</dd></div></div>
        ${tot.c ? bars(d.usage) : '<p class="bv-none">No data yet: this bot has made no model calls in the last 14 days.</p>'}<p class="bv-legend"><i class="in"></i>prompt tokens <i class="out"></i>output tokens · day of month along the bottom · square-root scale so small days stay visible</p>`;
    }
    if (t === 'threads') return d.threadList.length ? `<ul class="bv-list">${d.threadList.map((x) => `<li><button data-thread="${esc(x.id)}"><span class="bv-dot ${x.state}"></span><span class="t">${esc(cleanTitle(x.title))}</span><span class="s">${esc(RUNWORD[x.state] || x.state)} · ${x.n} messages · ${ago(x.updated)}</span></button></li>`).join('')}</ul>` : '<p class="bv-none">No threads yet. Press Talk to start one.</p>';
    if (t === 'runs') return d.runList.length ? `<table class="bv-table"><thead><tr><th>When</th><th>Thread</th><th>Tokens</th><th>Time</th><th>State</th></tr></thead><tbody>${d.runList.map((r) => row([ago(r.at), `<button class="bv-link bv-ell" data-thread="${esc(r.thread)}" title="${esc(cleanTitle(r.title))}">${esc(cleanTitle(r.title))}</button>`, `${fmt(r.tokens)} <small>${fmt(r.prompt)} in · ${fmt(r.output)} out</small>`, `<span class="bv-dur" title="${(r.ms / 1000).toFixed(1)} s"><i style="width:${Math.max(3, Math.min(100, 100 * r.ms / Math.max(1, ...d.runList.map((x) => x.ms))))}%"></i></span> ${(r.ms / 1000).toFixed(1)}s`, `<span class="bv-pill ${r.state}">${esc(RUNWORD[r.state] || r.state)}</span>`])).join('')}</tbody></table>` : '<p class="bv-none">No runs recorded yet.</p>';
    if (t === 'outputs') return d.outputs.length || d.files.length ? `${d.outputs.length ? `<p class="bv-h">Artifacts</p><ul class="bv-list">${d.outputs.map((a) => `<li><button data-art="${esc(a.id)}"><span class="t">${esc(a.title)}</span><span class="s">${esc(a.type)} · v${a.current} · ${ago(a.updated)}</span></button></li>`).join('')}</ul>` : ''}${d.files.length ? `<p class="bv-h">Files written</p><ul class="bv-list">${d.files.map((f) => `<li><button data-thread="${esc(f.thread)}"><span class="t">${esc(f.path)}</span><span class="s">${f.bytes} bytes · ${ago(f.at)}</span></button></li>`).join('')}</ul>` : ''}` : '<p class="bv-none">Nothing saved yet. Artifacts and written files appear here.</p>';
    return '';
  }
  function drawDetail(soft) {
    if (S.view !== 'bots' || !st.id || st.creating) return; // a late poll or load must not paint over another page
    const d = st.detail; if (!d) { root().innerHTML = `<div class="bv"><button class="bv-link" id="bv-back">All bots</button><div class="bv-empty" role="alert"><b>Could not load this bot.</b><p>${esc(st.err || 'It may have been deleted.')}</p></div></div>`; $('#bv-back').onclick = gallery; return; }
    if (soft && $('#bv-pane') && $('.bv-hstat') && st.tab !== 'edit') { $('#bv-pane').innerHTML = pane(d); $('.bv-hstat').innerHTML = status(d.status); wirePane(d); return; }
    root().innerHTML = `<div class="bv"><button class="bv-link" id="bv-back">${ic('back')} All bots</button>
      <header class="bv-dhead">${medal(d, true)}<div class="bv-nm"><h1>${esc(d.name)}</h1><p class="bv-purpose">${esc(d.purpose)}</p>${flow(d, true)}<div class="bv-chips">${route(d.route)}<span class="bv-chip">${esc(d.model)}</span>${glyphs(d.tools)}</div></div>
      <div class="bv-hact"><span class="bv-hstat">${status(d.status)}</span><button class="bv-btn primary" id="bv-talk">${ic('send')}Talk</button></div></header>
      <div class="bv-tabs" role="tablist">${[['usage', 'Usage'], ['threads', 'Threads · ' + d.threads], ['runs', 'Runs · ' + d.runs], ['outputs', 'Outputs'], ['edit', 'Edit']].map(([k, w]) => `<button role="tab" data-t="${k}" aria-selected="${st.tab === k}">${w}</button>`).join('')}</div>
      <div id="bv-pane" role="tabpanel"></div></div>`;
    paintIcons(root()); $('#bv-back').onclick = gallery; $('#bv-talk').onclick = () => talk(d.id);
    $$('.bv-tabs [data-t]').forEach((b) => b.onclick = () => { st.tab = b.dataset.t; drawDetail(); });
    if (st.tab === 'edit') editForm($('#bv-pane'), d.bot, d.id, d); else { $('#bv-pane').innerHTML = pane(d); wirePane(d); }
  }
  function wirePane() {
    $$('#bv-pane [data-thread]').forEach((e) => e.onclick = () => openRun(e.dataset.thread));
    $$('#bv-pane [data-art]').forEach((e) => e.onclick = async () => { await setView('artifacts'); PAGES.artifacts({ id: e.dataset.art }); });
  }

  // ---------- create / edit: form on the left, the thing it makes on the right (live card for a new bot, live chat for a saved one) ----------
  const PRESETS = [
    { k: 'blank', n: 'Blank', purpose: '', ins: '', tools: ['read_file', 'list_dir'] },
    { k: 'research', n: 'Reader', purpose: 'Answers questions about the files in a folder. Reads only.', ins: 'You answer questions about the files in your work folder. Look before you answer. Keep replies short. You cannot change anything.', tools: ['read_file', 'list_dir'] },
    { k: 'writer', n: 'Writer', purpose: 'Writes docs and notes and saves them as artifacts.', ins: 'You write clear, short documents. When asked for a document or diagram, save it with your save tool instead of pasting it into chat.', tools: ['read_file', 'list_dir', 'save_artifact'] },
    { k: 'coder', n: 'Coder', purpose: 'Edits files and runs commands. Asks you first.', ins: 'You are a careful coding assistant. Look before you write. Make small changes and check them. Keep replies short.', tools: ['read_file', 'list_dir', 'write_file', 'run_command'] },
  ];
  async function ensureTools() { if (!st.tools.length) try { st.tools = await api('/api/bots/tools'); } catch (e) { st.err = e.message; } }
  function floorLine() {
    const f = (S.health.engine || {}).floor;
    return f ? (f.ok ? '<b class="ok">Active right now.</b>' : `<b class="bad">Not active on the running OpenCode:</b> ${esc(f.missing.join('; '))}.`) : 'Checked each time a run starts.';
  }
  async function editForm(host, b, id) {
    await ensureTools();
    const isNew = !id; b = b || {};
    const models = [...new Set([b.model || S.settings.model || 'habaneropowder', 'habaneropowder', ...(S.models || []).filter((m) => /^habaneropowder/i.test(m))])];
    const temp = (b.options && b.options.temperature) ?? 0.4;
    host.innerHTML = `<div class="bv-split"><form class="bv-form" id="bv-form" novalidate>
      ${isNew ? `<div><p class="bv-h" style="margin-top:0">Start from</p><div class="bv-presets" role="group" aria-label="Start from">${PRESETS.map((p) => `<button type="button" class="bv-f" data-preset="${p.k}" aria-pressed="${p.k === 'blank'}">${p.n}</button>`).join('')}</div></div>` : ''}
      <div class="bv-two"><label>Name<input id="f-name" maxlength="40" required autocomplete="off" value="${esc(b.name || '')}" ${isNew ? '' : 'disabled'} placeholder="Reader"></label><label>Icon <span class="d">optional</span><input id="f-emoji" maxlength="4" autocomplete="off" value="${esc(/\p{Extended_Pictographic}/u.test(b.emoji || '') ? b.emoji : '')}" placeholder="🤖"></label></div>
      <label>What is it for? <span class="d">One line. Shown on its card.</span><input id="f-purpose" maxlength="160" autocomplete="off" value="${esc(b.purpose || '')}" placeholder="Answers questions about my notes"></label>
      <label>How should it behave? <span class="d">Tell it who it is and how to answer, in plain sentences.</span><textarea id="f-ins" rows="6">${esc(b.instructions || '')}</textarea></label>
      <fieldset><legend>What it can do</legend><div class="bv-tools-grid">${st.tools.map((t) => { const c = CAP[t.name] || { w: t.name.replace(/_/g, ' '), d: t.description, risk: t.asks ? 'asks' : 'safe' }; return `<label class="bv-tool ${c.risk}"><input type="checkbox" value="${esc(t.name)}" ${(b.tools || ['read_file', 'list_dir']).includes(t.name) ? 'checked' : ''}><span><b>${esc(c.w)}</b><em>${esc(c.d)}</em><i class="${c.risk}">${c.risk === 'asks' || t.asks ? 'Stops and asks you first' : 'Safe: no prompt needed'}</i></span></label>`; }).join('')}</div>
        <p class="bv-floor">${ic('shield')}<span><b>House rules, always on.</b> No bot can edit Studio, its harness or its memory, or read your secrets. A bot cannot loosen this. ${floorLine()}</span></p></fieldset>
      <fieldset><legend>Where it runs</legend><div class="bv-routes" role="radiogroup" aria-label="Where it runs">
        <label class="bv-rc home on"><input type="radio" name="route" value="home" checked><b>Home</b><span>Your Mac Studio. Private. Costs nothing per message.</span></label>
        <label class="bv-rc off" title="No frontier model is connected yet"><input type="radio" name="route" value="frontier" disabled><b>Frontier</b><span>Not connected yet.</span></label></div>
        <div class="bv-two"><label>Model<select id="f-model">${models.map((m) => `<option ${m === b.model ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select></label>
        <label>Creativity <span class="d" id="f-tv">${temp < 0.3 ? 'Precise' : temp < 0.8 ? 'Balanced' : 'Loose'}</span><input id="f-temp" type="range" min="0" max="1.5" step="0.1" value="${temp}"></label></div></fieldset>
      <details class="bv-adv"${b.root ? ' open' : ''}><summary>Work folder</summary><label>Folder it works in <span class="d">Must be inside your base folders. Empty uses Studio's default.</span><input id="f-root" autocomplete="off" value="${esc(b.root || '')}" placeholder="${esc((S.settings.baseFolders || [])[0] || '')}"></label></details>
      <p class="bv-err" id="f-err" role="alert" hidden></p>
      <div class="bv-acts"><button class="bv-btn primary" type="submit" id="f-save">${isNew ? 'Create bot' : 'Save changes'}</button>${isNew ? '<button class="bv-btn" type="button" id="f-cancel">Cancel</button>' : '<span class="grow"></span><button class="bv-btn danger" type="button" id="f-del">Delete bot</button>'}</div>
      ${isNew ? '' : '<section class="bv-mem"><p class="bv-h">Memory</p><div id="f-mem" class="bv-memlist">Loading…</div></section>'}
    </form><aside class="bv-prev" id="bv-prev" aria-label="Preview"></aside></div>`;
    paintIcons(host);
    const err = (t) => { const e = $('#f-err'); e.textContent = t || ''; e.hidden = !t; };
    const draft = () => ({ id: id || 'draft', name: $('#f-name').value.trim() || 'Your bot', emoji: $('#f-emoji').value.trim(), purpose: $('#f-purpose').value.trim() || 'What it is for shows here.', model: $('#f-model').value, route: 'home', status: 'idle', last: null, today: { tokens: 0, calls: 0, cost: { usd: 0, note: 'home model: no metered cost' } }, week: Array.from({ length: 7 }, () => ({ day: '', tokens: 0 })), tools: $$('.bv-tool input:checked', host).map((c) => c.value), threads: 0 });
    const prev = $('#bv-prev');
    const drawDraft = () => { if (isNew) { prev.innerHTML = `<p class="bv-h" style="margin-top:0">How it will look</p>${card(draft()).replace('<article', '<article inert')}<p class="bv-hint">Create it, then talk to it right here.</p>`; paintIcons(prev); } };
    if (isNew) { drawDraft(); host.addEventListener('input', drawDraft); host.addEventListener('change', drawDraft); }
    else {
      prev.innerHTML = `<div class="bv-phead"><span class="bv-h" style="margin:0">Preview</span><span class="bv-pn">${esc(b.name)} · ${route('home')}</span><button type="button" class="bv-link" id="bv-reset">Reset</button></div><p class="bv-dirty" id="bv-dirty" hidden>Unsaved changes. The preview answers with the saved version until you press Save.</p><div class="bv-chat"></div>`;
      const startChat = () => mountChat($('.bv-chat', prev), st.data.find((x) => x.id === id) || draft(), { inline: true, starters: ['What can you do?', 'Say hello in four words.', 'What would you refuse to do?'] });
      startChat(); $('#bv-reset').onclick = startChat;
      host.addEventListener('input', () => { $('#bv-dirty').hidden = false; const t = $('.bv-tabs [data-t=edit]'); if (t && !t.querySelector('.bv-dirtydot')) t.insertAdjacentHTML('beforeend', ' <i class="bv-dirtydot" title="Unsaved changes"></i>'); });
    }
    $('#f-temp').oninput = (e) => { const v = Number(e.target.value); $('#f-tv').textContent = v < 0.3 ? 'Precise' : v < 0.8 ? 'Balanced' : 'Loose'; };
    $$('[data-preset]', host).forEach((p) => p.onclick = () => { const x = PRESETS.find((q) => q.k === p.dataset.preset); $$('[data-preset]', host).forEach((o) => o.setAttribute('aria-pressed', o === p)); $('#f-purpose').value = x.purpose; $('#f-ins').value = x.ins; $$('.bv-tool input', host).forEach((c) => c.checked = x.tools.includes(c.value)); if (x.k !== 'blank' && !$('#f-name').value) $('#f-name').value = x.n; drawDraft(); });
    if (isNew) $('#f-cancel').onclick = gallery;
    $('#bv-form').onsubmit = async (e) => {
      e.preventDefault(); err('');
      const name = $('#f-name').value.trim(); if (!name) return err('Give the bot a name.');
      const o = { name, emoji: $('#f-emoji').value.trim() || '🤖', purpose: $('#f-purpose').value.trim(), instructions: $('#f-ins').value, route: 'home', model: $('#f-model').value, options: { temperature: Number($('#f-temp').value) }, tools: $$('.bv-tool input:checked', host).map((c) => c.value), root: $('#f-root').value.trim() };
      $('#f-save').disabled = true;
      try {
        const r = isNew ? await api('/api/bots', 'POST', o) : await api('/api/bots/' + id, 'PUT', o);
        S.bots = await api('/api/bots'); toast(isNew ? `${name} is ready. Say hi in the preview.` : 'Saved');
        await load(); st.creating = false; if (isNew) { st.id = r.id; st.tab = 'edit'; st.detail = await api('/api/bots/' + r.id + '/detail'); drawDetail(); } else drawDetail();
      } catch (x) { err(x.message); $('#f-save').disabled = false; }
    };
    if (!isNew) {
      $('#f-del').onclick = async () => { if (!confirm(`Delete ${b.name}? Its threads stay on disk. This cannot be undone.`)) return; try { await api('/api/bots/' + id, 'DELETE'); stop(); st.id = null; st.detail = null; S.bots = await api('/api/bots'); await load(); toast('Deleted ' + b.name); gallery(); } catch (x) { err(x.message); } };
      const mem = async () => { try { const m = await api('/api/memory/' + id); ($('#f-mem') || {}).innerHTML = b.provider === 'habanero' && !m.length ? '<p class="bv-none">This bot is pinned to the home model and keeps no memories.</p>' : m.map((x) => `<div><span>${esc(x.fact)}</span><button type="button" class="bv-link" data-f="${esc(x.id)}">Forget</button></div>`).join('') || '<p class="bv-none">Nothing remembered yet.</p>'; $$('[data-f]', host).forEach((k) => k.onclick = async () => { await api(`/api/memory/${id}?id=${k.dataset.f}`, 'DELETE'); mem(); }); } catch (x) { ($('#f-mem') || {}).innerHTML = `<p class="bv-none">Memory is unavailable: ${esc(x.message)}</p>`; } };
      mem();
    }
  }
  async function create() {
    stop(); st.id = null; st.creating = true;
    root().innerHTML = `<div class="bv"><button class="bv-link" id="bv-back">${ic('back')} All bots</button><header class="bv-head"><div><p class="bv-eyebrow">The bench</p><h1>New bot</h1><p class="bv-lede">Pick a starting point, then say what it is for. It answers as soon as you create it.</p></div></header><div id="bv-pane"></div></div>`;
    paintIcons(root()); $('#bv-back').onclick = gallery; await editForm($('#bv-pane'), null, null);
    $('#f-name').focus();
  }

  // ---------- talk: one chat, mounted in a drawer (Talk button) or inline beside the editor ----------
  function mountChat(host, b, { inline, starters } = {}) {
    const t = { id: b.id, thread: null, ac: null, busy: false };
    host.innerHTML = `<div class="bv-msgs" aria-live="polite"><p class="bv-hint">Say something short. This starts a real thread with ${esc(b.name)}.</p>${(starters || []).length ? `<div class="bv-starters">${starters.map((s) => `<button type="button" class="bv-f">${esc(s)}</button>`).join('')}</div>` : ''}</div>
      <div class="bv-cfoot"><a class="bv-link bv-thread" href="#" hidden>Open full thread</a><form class="bv-tf"><label class="sr">Message</label><textarea rows="1" placeholder="Message ${esc(b.name)}"></textarea><button class="bv-btn primary bv-ts" type="submit">${ic('send')}<span>Send</span></button><button class="bv-btn danger bv-tx" type="button" hidden>Stop</button></form></div>`;
    paintIcons(host);
    const ta = $('textarea', host);
    ta.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('.bv-tf', host).requestSubmit(); } };
    $$('.bv-starters button', host).forEach((k) => k.onclick = () => { ta.value = k.textContent; $('.bv-tf', host).requestSubmit(); });
    $('.bv-tx', host).onclick = () => t.ac && t.ac.abort();
    $('.bv-tf', host).onsubmit = async (e) => { e.preventDefault(); const text = ta.value.trim(); if (!text || t.busy) return; ta.value = ''; await say(t, host, b, text); };
    return t;
  }
  async function talk(id) {
    const b = st.data.find((x) => x.id === id) || (st.detail && st.detail.id === id && st.detail) || { id, name: id, route: 'home' };
    closeTalk();
    const el = document.createElement('aside'); el.id = 'bv-talk-d'; el.className = 'bv-drawer'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Talk to ' + b.name);
    el.innerHTML = `<header>${medal(b)}<div class="bv-nm"><h3>${esc(b.name)}</h3><div class="bv-chips">${route(b.route)}<span class="bv-chip">${esc(b.model || '')}</span></div></div><button class="bv-x" aria-label="Close">${ic('x')}</button></header><div class="bv-chat"></div>`;
    document.body.append(el); paintIcons(el); requestAnimationFrame(() => el.classList.add('on'));
    st.talk = mountChat($('.bv-chat', el), b); $('textarea', el).focus();
    $('.bv-x', el).onclick = closeTalk;
  }
  function closeTalk() { const o = $('#bv-talk-d'); if (st.talk && st.talk.ac) st.talk.ac.abort(); if (o) o.remove(); st.talk = null; }
  async function say(t, el, b, text) {
    const box = $('.bv-msgs', el); $('.bv-hint', box)?.remove(); $('.bv-starters', box)?.remove(); t.busy = true; $('.bv-ts', el).hidden = true; $('.bv-tx', el).hidden = false;
    const add = (cls, html) => { const d = document.createElement('div'); d.className = 'bv-m ' + cls; d.innerHTML = html; box.append(d); box.scrollTop = box.scrollHeight; return d; };
    add('me', esc(text)); const out = add('bot', '<span class="bv-think"><i></i><i></i><i></i></span>'); let raw = '';
    t.ac = new AbortController();
    try {
      if (!t.thread) { t.thread = await api('/api/threads', 'POST', { bot: b.id }); const a = $('.bv-thread', el); a.hidden = false; a.onclick = (ev) => { ev.preventDefault(); const id = t.thread.id; closeTalk(); openRun(id); }; }
      const r = await fetch(`/api/threads/${t.thread.id}/chat`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message: text }), signal: t.ac.signal });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '';
      for (;;) {
        const { value, done } = await rd.read(); if (done) break; buf += dec.decode(value, { stream: true }); let i;
        while ((i = buf.indexOf('\n\n')) >= 0) {
          const chunk = buf.slice(0, i); buf = buf.slice(i + 2);
          const ev = (chunk.match(/^event: (.*)$/m) || [])[1]; let d = {}; try { d = JSON.parse((chunk.match(/^data: (.*)$/m) || [, '{}'])[1]); } catch {}
          if (ev === 'delta') { raw += d.text || ''; out.innerHTML = renderMarkdown(raw); box.scrollTop = box.scrollHeight; }
          else if (ev === 'tool_call') add('step', `${ic('tool')} Used: ${esc(capW(d.name))}`);
          else if (ev === 'approval_request') { const a = add('ask', `${ic('shield')} Waiting on you: ${esc(capW(d.name))} <button class="bv-btn sm primary" data-d="once">Allow once</button> <button class="bv-btn sm" data-d="reject">Reject</button>`); paintIcons(a); $$('[data-d]', a).forEach((k) => k.onclick = async () => { try { await api('/api/approvals/' + d.id, 'POST', { decision: k.dataset.d }); a.innerHTML = k.dataset.d === 'reject' ? 'Rejected.' : 'Allowed once.'; } catch (x) { toast(x.message); } }); }
          else if (ev === 'error') add('err', esc(d.message || 'Run failed'));
        }
      }
      if (!raw) out.innerHTML = '<em class="dim">No text came back.</em>';
    } catch (e) { if (e.name === 'AbortError') { out.insertAdjacentHTML('beforeend', '<em class="dim"> Stopped.</em>'); } else { out.remove(); add('err', esc(e.message)); } }
    t.busy = false; t.ac = null; const s = $('.bv-ts', el); if (s) { s.hidden = false; $('.bv-tx', el).hidden = true; $('textarea', el).focus(); }
    refresh().catch(() => {}); load().then(() => { if (S.view === 'bots' && !st.creating && st.tab !== 'edit') { if (st.id) drawDetail(true); else drawCards(); } });
  }

  document.addEventListener('keydown', (e) => {
    if (S.view !== 'bots' || e.metaKey || e.ctrlKey || e.altKey) return;
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName);
    if (e.key === 'Escape' && st.talk) return closeTalk();
    if (typing || st.talk) return;
    if (e.key === '/' && $('#bv-q')) { e.preventDefault(); $('#bv-q').focus(); } else if (e.key === 'c' && !st.creating) { e.preventDefault(); create(); }
  });

  return { render: async ({ id, create: c } = {}) => { if (c) return create(); if (id) return open(id); return gallery(); }, stop };
})();
