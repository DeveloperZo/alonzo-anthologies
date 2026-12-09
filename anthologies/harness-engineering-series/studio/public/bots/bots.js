// Bots tab: gallery, per-bot page, create/edit, quick talk. Own file; uses Studio's globals (S, api, esc, ic, ago, toast, openRun).
// Data: GET /api/bots/overview, /api/bots/:id/detail, /api/bots/tools (bots-api.js). Nothing here is invented: no data says "no data yet".
ICON.lock ||= '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'; ICON.back ||= '<path d="M15 5l-7 7 7 7"/>'; ICON.x ||= '<path d="M6 6l12 12M18 6L6 18"/>'; ICON.search ||= '<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>';
const BotsView = (() => {
  const st = { sort: 'attention', filter: 'all', q: '', id: null, tab: 'usage', creating: false, data: [], detail: null, tools: [], err: '', timer: 0, talk: null };
  const fmt = (n) => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1000 ? (n / 1000).toFixed(n >= 1e4 ? 0 : 1) + 'k' : String(n || 0);
  const WORD = { running: 'Running', waiting: 'Waiting on you', idle: 'Idle' };
  const RUNWORD = { finished: 'finished', failed: 'failed', stopped: 'stopped', interrupted: 'stopped', running: 'running', waiting: 'waiting', idle: 'idle' };
  const root = () => $('#page');
  // Plain words for every tool. Internal names never show on a card or a form. risk: safe | asks (stops and waits for you)
  const CAP = {
    read_file: { w: 'Read files', d: 'Opens files in its work folder to answer from them.', risk: 'safe' },
    list_dir: { w: 'Browse folders', d: 'Looks at what is in a folder.', risk: 'safe' },
    write_file: { w: 'Create and change files', d: 'Writes files in its work folder.', risk: 'asks' },
    run_command: { w: 'Run commands', d: 'Runs commands on this PC, only in its folder. Dangerous ones are blocked.', risk: 'asks' },
    remember: { w: 'Remember things', d: 'Keeps short facts for later chats.', risk: 'safe' },
    save_artifact: { w: 'Save pages and documents', d: 'Saves to Artifacts. Does not touch your files.', risk: 'safe' },
  };
  // OpenCode's own tool names, in plain words, for the chat's "Used:" row
  const ALIAS = { read: 'Read files', glob: 'Search files', grep: 'Search files', list: 'Browse folders', write: 'Create and change files', edit: 'Create and change files', patch: 'Create and change files', bash: 'Run commands', webfetch: 'Fetch a web page', todowrite: 'Plan steps', todoread: 'Plan steps' };
  const capW = (n) => (CAP[n] || { w: ALIAS[String(n).toLowerCase()] || String(n).replace(/^studio_[a-z0-9-]+_/, '').replace(/_/g, ' ') }).w;
  const medal = (b, big) => { const e = /\p{Extended_Pictographic}/u.test(b.emoji || '') ? b.emoji : initials(b.name); return `<span class="bv-medal ${big ? 'big' : ''} ${b.route || ''}" aria-hidden="true">${esc(e)}</span>`; };
  const route = (r) => `<span class="bv-route ${r}" title="${r === 'home' ? 'Runs on the home model (habaneropowder on habanero): private, no metered cost' : 'Runs on a frontier model'}">${r === 'home' ? 'Home' : 'Frontier'}</span>`;
  const status = (s) => `<span class="bv-status ${s}"><i></i>${WORD[s] || s}</span>`;
  const capSummary = (t) => !t.length ? 'Talk only' : t.some((x) => (CAP[x] || {}).risk === 'asks') ? 'Can change things, asks first' : 'Read-only helper';
  const CANDO = { read_file: 'read files', list_dir: 'browse folders', save_artifact: 'save pages', remember: 'keep memories', write_file: 'change files', run_command: 'run commands' };
  const capSentence = (t) => { const on = Object.keys(CANDO).filter((k) => t.includes(k)), offRisk = ['write_file', 'run_command'].filter((k) => !t.includes(k)); const list = (x) => x.length > 1 ? x.slice(0, -1).join(', ') + ' and ' + x[x.length - 1] : x[0]; return (on.length ? 'Can ' + list(on.map((k) => CANDO[k])) + '.' : 'Can only talk.') + (offRisk.length && on.length ? ' Cannot ' + list(offRisk.map((k) => CANDO[k])) + '.' : ''); };
  const ASKW = { write_file: 'changing files', run_command: 'running commands' };
  const MAYW = { read_file: 'read files', list_dir: 'browse folders', save_artifact: 'save pages', remember: 'keep memories', write_file: 'change files', run_command: 'run commands' };
  const where = (b) => b.root ? base(b.root) : 'the Studio folder';
  const oneLine = (b) => { const asks = Object.keys(ASKW).filter((k) => (b.tools || []).includes(k)).map((k) => ASKW[k]); return (b.route === 'home' ? 'Thinks on your Mac Studio, free' : 'Thinks on a frontier model, billed per token') + ' · works on this PC, only in ' + where(b) + ' · ' + (asks.length ? 'asks before ' + asks.join(' and ') : 'changes nothing'); };
  const shortLine = (b) => { const t = b.tools || [], asks = [t.includes('write_file') && 'files', t.includes('run_command') && 'commands'].filter(Boolean); return (b.route === 'home' ? 'Mac Studio · free' : 'Frontier · paid') + ' · in ' + where(b) + ' · ' + (asks.length ? 'asks first: ' + asks.join(', ') : 'changes nothing'); };
  const diagnose = (r) => { r = String(r || ''); if (/context length|prompt is longer|too long/i.test(r)) return { plain: 'The conversation got too long for the model to hold in mind.', fix: 'new', fixW: 'Start a fresh thread' }; if (/denied|not allowed|permission|deny list/i.test(r)) return { plain: 'It tried something it is not allowed to do, and was stopped.', fix: 'edit', fixW: 'Check what it may do' }; if (/timed? ?out|timeout/i.test(r)) return { plain: 'The model took too long to answer.', fix: 'new', fixW: 'Try again' }; if (/ECONNREFUSED|fetch failed|is down|unreachable|401/i.test(r)) return { plain: 'Studio could not reach the model or its harness at that moment.', fix: 'new', fixW: 'Try again' }; return { plain: 'It stopped with an error before it answered.', fix: 'thread', fixW: 'Open the thread' }; };
  const permGrid = (b, mini) => { const t = b.tools || [], can = Object.keys(MAYW).filter((k) => t.includes(k) && !ASKW[k]).map((k) => MAYW[k]), ask = Object.keys(ASKW).filter((k) => t.includes(k)).map((k) => mini ? ({ write_file: 'files', run_command: 'commands' })[k] : MAYW[k]);
    const cell = (k, v, cls, icn) => `<div class="${cls || ''}"><dt>${icn ? ic(icn) : ''}${k}</dt><dd>${v}</dd></div>`;
    return `<dl class="bv-perm ${mini ? 'mini' : ''}">${mini ? '' : cell('Can', can.length ? esc(can.join(', ')) : 'only talk', 'can', 'check')}${cell('Asks first', ask.length ? esc(ask.join(', ')) : (mini ? 'nothing, read-only' : 'nothing: it cannot change files or run commands'), ask.length ? 'ask' : '', 'lock')}${cell('Never', mini ? 'touches secrets or Studio' : 'reads your secrets or edits Studio', 'never', 'x')}${cell('Runs on', b.route === 'home' ? (mini ? 'Mac Studio, in ' + esc(where(b)) : 'thinks on your Mac Studio; works on this PC, only in ' + esc(where(b))) : 'frontier model', '', 'cpu')}${cell('Costs', b.route === 'home' ? (mini ? '$0 (home model)' : 'free: the home model has no per-message charge') : 'billed per token', 'cost', '')}</dl>`; };
  const rulesHTML = (b) => { const t = b.tools || [], may = Object.keys(MAYW).filter((k) => t.includes(k) && !ASKW[k]).map((k) => MAYW[k]), ask = Object.keys(ASKW).filter((k) => t.includes(k)).map((k) => MAYW[k]), no = Object.keys(MAYW).filter((k) => !t.includes(k)).map((k) => MAYW[k]); const L = (x) => x.length > 1 ? x.slice(0, -1).join(', ') + ' and ' + x[x.length - 1] : x[0]; return `<p class="bv-rule"><b>It may</b> ${may.length ? L(may) : 'only talk'}.</p><p class="bv-rule"><b>Asks you first</b> before it will ${ask.length ? L(ask) : 'do anything risky (it has nothing risky turned on)'}.</p><p class="bv-rule"><b>Where</b> only inside ${esc(b.root ? base(b.root) : 'the Studio default folder')}${(b.tools || []).includes('run_command') ? '; commands ask every time and dangerous ones are blocked' : ''}.</p><p class="bv-rule"><b>It never</b> ${no.length ? L(no) + ', ' : ''}reads your secrets or edits Studio.</p><p class="bv-rule"><b>Cost</b> ${b.route === 'home' ? 'free: it runs on your Mac Studio.' : 'billed per token on a frontier model.'}</p>`; };
  const trustLine = (b) => { const asks = Object.keys(ASKW).filter((k) => (b.tools || []).includes(k)).map((k) => ASKW[k]); return `${asks.length ? 'Asks you before ' + asks.join(' and ') + '.' : 'Never changes anything.'} Never: your secrets or Studio itself. ${b.route === 'home' ? 'Home model, free.' : 'Frontier, billed per token.'}`; };
  const costTxt = (c) => c.usd === 0 ? '$0.00' : c.usd == null ? 'no data' : '$' + c.usd.toFixed(2);
  const lastTxt = (l) => l ? `${ago(l.at)} · ${RUNWORD[l.state] || l.state}` : 'never run';
  const spark = (week) => { if (!week.some((w) => w.tokens)) return '<span class="bv-nospark">no runs this week</span>'; const mx = Math.max(1, ...week.map((w) => w.tokens)); return `<svg class="bv-spark" viewBox="0 0 70 22" role="img" aria-label="Tokens per day, last 7 days: ${week.map((w) => w.day.slice(5) + ' ' + w.tokens).join(', ')}">${week.map((w, i) => { const h = w.tokens ? Math.max(2, 20 * w.tokens / mx) : 1; return `<rect x="${i * 10 + 1}" y="${22 - h}" width="7" height="${h}" rx="1" class="${w.tokens ? 'on' : ''}"><title>${w.day}: ${fmt(w.tokens)} tokens</title></rect>`; }).join('')}</svg>`; };

  async function load() {
    try { st.data = await api('/api/bots/overview' + (st.showTests ? '?tests=1' : '')); st.err = ''; } catch (e) { st.err = e.message; }
    if (st.id) { try { st.detail = await api('/api/bots/' + st.id + '/detail' + (st.showTests ? '?tests=1' : '')); } catch (e) { st.err = e.message; } }
  }
  function stop() { clearInterval(st.timer); st.timer = 0; }
  function poll() { stop(); st.timer = setInterval(async () => { if (S.view !== 'bots' || document.hidden || st.creating) return stop(); await load(); if (st.id) { if (st.tab !== 'edit') drawDetail(true); } else if (!st.creating) drawCards(); }, 6000); }

  // ---------- gallery ----------
  const sorters = { attention: (x, y) => { const s = (b) => (b.status !== 'idle' ? 3 : 0) + (b.last && b.last.state === 'failed' ? 2 : 0) + (((b.week7 || {}).failed || 0) ? 1 : 0); return s(y) - s(x) || String((y.last || {}).at || '').localeCompare(String((x.last || {}).at || '')); }, recent: (x, y) => String((y.last || {}).at || '').localeCompare(String((x.last || {}).at || '')), tokens: (x, y) => { const any = st.data.some((b) => b.today.tokens); const v = (b) => any ? b.today.tokens : b.week.reduce((s, w) => s + w.tokens, 0); return v(y) - v(x); }, week: (x, y) => y.week.reduce((s, w) => s + w.tokens, 0) - x.week.reduce((s, w) => s + w.tokens, 0), name: (x, y) => x.name.localeCompare(y.name) };
  const isTest = (b) => !!b.fixture || /^(qa-|zz-|test)/i.test(b.id);
  const shown = () => st.data.slice().sort(sorters[st.sort] || sorters.recent).filter((b) => !isTest(b) || st.tests || st.q).filter((b) => (st.filter === 'all' || (st.filter === 'running' ? b.status !== 'idle' : st.filter === 'failed' ? (b.last && b.last.state === 'failed') : b.route === st.filter))
    && (!st.q || (b.name + ' ' + b.purpose + ' ' + b.model).toLowerCase().includes(st.q.toLowerCase())));
  // ---- visual parts: lamp, routing flow, capability glyphs, usage bar, run strip. Words go in tooltips. ----
  const GLYPH = { read_file: ['read', 'safe'], list_dir: ['list', 'safe'], write_file: ['write', 'asks'], run_command: ['cmd', 'asks'], remember: ['mem', 'safe'], save_artifact: ['art', 'safe'] };
  const lamp = (s) => `<span class="bv-lamp ${s}" role="img" aria-label="${WORD[s] || s}" title="${WORD[s] || s}"></span>`;
  const ABIL = { read_file: 'Reads', list_dir: 'Browses', save_artifact: 'Saves pages', remember: 'Remembers', write_file: 'Changes files', run_command: 'Runs commands' };
  const abilChips = (t) => t.length ? Object.keys(ABIL).filter((k) => t.includes(k)).map((k) => `<span class="bv-ab ${GLYPH[k][1]}" title="${esc(capW(k))}${GLYPH[k][1] === 'asks' ? ' (asks you first)' : ''}">${ic(GLYPH[k][0])}${ABIL[k]}</span>`).join('') : '<span class="bv-ab">Talk only</span>';
  const SLOTS = ['read_file', 'list_dir', 'save_artifact', 'remember', 'write_file', 'run_command'];
  const glyphs = (tools) => `<span class="bv-glyphs" role="img" aria-label="Capabilities: ${esc(tools.map(capW).join(', ') || 'talk only')}">${SLOTS.map((t) => { const on = tools.includes(t), g = GLYPH[t]; return `<span class="bv-gl ${on ? 'on' : 'off'} ${g[1]}" title="${esc(capW(t))}: ${on ? (g[1] === 'asks' ? 'on, asks you first' : 'on') : 'off'}">${ic(g[0])}</span>`; }).join('')}</span>`;
  // you -> bot -> model, one small picture; a dot travels while a run is live. Home = amber, frontier = jade.
  const flow = (b, big) => `<svg class="bv-flow ${b.route} ${b.status} ${big ? 'big' : ''}" viewBox="0 0 150 36" role="img" aria-label="Route: you to ${esc(b.name)} to ${esc(b.model)} (${b.route})"><title>You to ${esc(b.name)} to ${esc(b.model)} on the ${b.route === 'home' ? 'home server (habanero)' : 'frontier'}</title>
    <path class="ln" d="M14 13H75M75 13H136"/><circle class="pk" r="2.2" cy="13"><animate attributeName="cx" values="14;75;136" dur="1.6s" repeatCount="indefinite"/></circle>
    <circle class="nd you" cx="12" cy="13" r="5"/><rect class="nd bot" x="64" y="6" width="22" height="14" rx="4"/><rect class="nd mdl" x="126" y="5" width="20" height="16" rx="3"/>
    <text x="12" y="33" class="lb" text-anchor="middle">you</text><text x="75" y="33" class="lb" text-anchor="middle">bot</text><text x="136" y="33" class="lb" text-anchor="middle">${b.route === 'home' ? 'home' : 'cloud'}</text></svg>`;
  const useBar = (b, fleetMax) => { const pct = fleetMax ? Math.round(100 * b.today.tokens / fleetMax) : 0; return `<span class="bv-use" title="${fmt(b.today.tokens)} tokens today (${b.today.calls} call${b.today.calls === 1 ? '' : 's'}). Bar is relative to the busiest bot today."><i style="width:${Math.max(b.today.tokens ? 4 : 0, pct)}%"></i></span>`; };
  // the card: identity, what it is for, what it may do (one row), its recent runs as a strip, then rules and Talk. Every card is the same height.
  const runStrip = (r) => `<span class="bv-mstrip" role="img" aria-label="Last ${r.length} runs: ${r.filter((x) => x === 'finished').length} finished, ${r.filter((x) => x === 'failed').length} failed">${r.length ? r.map((x) => `<i class="${x}" title="${esc(RUNWORD[x] || x)}"></i>`).join('') : '<em>no runs yet</em>'}</span>`;
  const chipsRow = (t) => { const on = Object.keys(ABIL).filter((k) => t.includes(k)); if (!on.length) return '<span class="bv-ab">Talk only</span>'; on.sort((x, y) => (GLYPH[y][1] === 'asks') - (GLYPH[x][1] === 'asks')); const show = on.slice(0, 2), more = on.slice(2); return show.map((k) => `<span class="bv-ab ${GLYPH[k][1]}" title="${esc(capW(k))}${GLYPH[k][1] === 'asks' ? ': before it does this, the chat shows you an Allow / Reject card' : ''}">${ic(GLYPH[k][0])}${ABIL[k]}</span>`).join('') + (more.length ? `<span class="bv-ab more" title="${esc(more.map(capW).join(', '))}">+${more.length}</span>` : ''); };
  function card(b) {
    const wk = b.week.reduce((x, w) => x + w.tokens, 0), w7 = b.week7 || {}, failedLast = b.last && b.last.state === 'failed';
    return `<article class="bv-card ${b.status} ${failedLast ? 'lastfail' : ''}" data-id="${esc(b.id)}" tabindex="0" aria-label="${esc(b.name)}: ${esc(WORD[b.status])}">
      <header>${medal(b)}${lamp(b.status)}<button class="bv-btn primary bv-ctalk" data-talk="${esc(b.id)}">${ic('send')}Talk</button><div class="bv-nm"><h3>${esc(b.name)}</h3><div class="bv-chips">${route(b.route).replace('class="bv-route', 'title="Model: ' + esc(b.model) + '" class="bv-route')}${failedLast ? '<span class="bv-failbadge" title="Its last run failed. Open it to see why.">Last run failed</span>' : ''}</div></div></header>
      <p class="bv-purpose" title="${esc(b.purpose)}">${esc(b.purpose)}</p>
      <div class="bv-abil one">${chipsRow(b.tools)}</div>
      ${(b.examples || []).length ? `<button type="button" class="bv-tryq" data-ask="${esc(b.examples[0])}" data-bot="${esc(b.id)}" title="Opens a chat with this question ready. Press Enter to send it.">Try: “${esc(b.examples[0])}”</button>` : ''}
      <p class="bv-said" title="${esc(b.lastSaid ? 'It answered: ' + b.lastSaid : '')}"><span>You last asked${b.last ? ', ' + ago(b.last.at) : ''}</span>${b.lastAsked ? '“' + esc(b.lastAsked) + '”' : '<em>No chats yet</em>'}</p>
      <div class="bv-stat2"><div><span class="bv-k">Recent runs</span>${runStrip(b.recent || [])}<small>${w7.finished || w7.failed ? `${w7.finished || 0} ok · ${w7.failed || 0} failed, 7 days` : 'none in 7 days'}</small></div>
        <div><span class="bv-k">Tokens, 7 days</span>${spark(b.week)}<small>${fmt(wk)} · ${b.today.tokens ? fmt(b.today.tokens) + ' today' : 'none today'}</small></div></div>
      <footer><div class="bv-trustbox" title="${esc(oneLine(b) + '. ' + trustLine(b))}">${permGrid(b, true)}</div></footer>
    </article>`;
  }

  const SEG = ['#e0a84e', '#c9a227', '#b5651d', '#d9c08a', '#8a6a3a', '#f0c36a'];
  function fleet() {
    const el = $('#bv-fleet'); if (!el) return;
    const wk = (b) => b.week.reduce((x, w) => x + w.tokens, 0), today = st.data.filter((b) => b.today.tokens && !isTest(b)), met = st.metric || 'tokens';
    const useWeek = met !== 'tokens' || today.length < 2, runsN = (b) => ((b.week7 || {}).finished || 0) + ((b.week7 || {}).failed || 0), failR = (b) => runsN(b) ? Math.round(100 * ((b.week7 || {}).failed || 0) / runsN(b)) : 0;
    const val = met === 'runs' ? runsN : met === 'fail' ? failR : useWeek ? wk : (b) => b.today.tokens, fmtV = (v) => met === 'fail' ? v + '%' : met === 'runs' ? String(v) : fmt(v);
    const rows = st.data.filter((b) => val(b) && !isTest(b)).sort((x, y) => val(y) - val(x)).slice(0, 5), mx = rows.length ? val(rows[0]) : 0;
    if (!mx) { el.innerHTML = '<span class="bv-k">Who worked most</span><span class="bv-fnone">No bot has run in the last 7 days.</span>'; return; }
    setTimeout(() => { const rk = $('#bv-rk'); if (rk) rk.onclick = () => { st.rankOpen = !st.rankOpen; fleet(); }; $$('#bv-fleet [data-met]').forEach((k) => k.onclick = () => { st.metric = k.dataset.met; st.rankOpen = true; fleet(); }); }); setTimeout(() => $$('#bv-fleet [data-open]').forEach((e) => { e.onclick = () => open(e.dataset.open); e.onkeydown = (ev) => { if (ev.key === 'Enter') open(e.dataset.open); }; }));
    el.classList.toggle('open', !!st.rankOpen);
    el.innerHTML = `<div class="bv-fhead"><span class="bv-k">${met === 'fail' ? 'Who failed most' : met === 'runs' ? 'Who ran most' : 'Who worked most'} ${useWeek ? 'this week' : 'today'}</span><span class="bv-metric" role="group" aria-label="Rank by">${[['tokens', 'Tokens'], ['runs', 'Runs'], ['fail', 'Fail rate']].map(([k, w]) => `<button type="button" class="bv-f sm" data-met="${k}" aria-pressed="${met === k}">${w}</button>`).join('')}</span><span class="bv-fone" ${st.rankOpen ? 'hidden' : ''}>${esc(rows[0].name)} <b>${fmtV(val(rows[0]))}</b>${rows[1] ? ` · ${esc(rows[1].name)} ${fmtV(val(rows[1]))}` : ''}${rows[2] ? ` · ${esc(rows[2].name)} ${fmtV(val(rows[2]))}` : ''}</span><button type="button" class="bv-link" id="bv-rk">${st.rankOpen ? 'Hide ranking' : 'Show ranking'}</button>${useWeek ? `<span class="bv-fnote">${today.length ? 'Only ' + esc(today[0].name) + ' has run today' : 'No bot has run today yet'}, so this is the last 7 days.</span>` : ''}</div>
      <ol class="bv-rank">${rows.map((b, i) => `<li data-open="${esc(b.id)}" tabindex="0" role="button" title="${esc(b.name)}: ${fmtV(val(b))} tokens ${useWeek ? 'in the last 7 days' : 'today'}"><span class="bv-rn">${medal(b)}<b>${esc(b.name)}</b></span><span class="bv-rb"><i style="width:${Math.max(2, 100 * val(b) / mx)}%;background:${SEG[i % SEG.length]}"></i></span><span class="bv-rv">${fmtV(val(b))}</span></li>`).join('')}</ol>
      <span class="bv-ftop sr">Most: <b>${esc(rows[0].name)}</b> ${fmtV(val(rows[0]))}</span>`;
  }
  function pickRow() {
    const el = $('#bv-pick'); if (!el) return; const b = st.data.filter((x) => !isTest(x)).sort((x, y) => (((y.week7 || {}).finished || 0) - ((x.week7 || {}).finished || 0)))[0]; if (!b) { el.innerHTML = ''; return; }
    const q = (b.examples || [])[0] || 'What can you help me with? One short paragraph.';
    el.innerHTML = `<div class="bv-start">${medal(b, true)}<div><ol class="bv-3"><li class="${localStorage.getItem('studio.bots.talked') ? 'done' : 'now'}"><b>${localStorage.getItem('studio.bots.talked') ? '✓' : '1'}</b>Talk to a bot</li><li class="${localStorage.getItem('studio.bots.opened') ? 'done' : ''}"><button type="button" class="bv-link" data-step="open"><b>${localStorage.getItem('studio.bots.opened') ? '✓' : '2'}</b>Watch how it does</button></li><li><button type="button" class="bv-link" data-step="new"><b>3</b>Make your own</button></li></ol><span class="bv-k">Start here</span><h3>${esc(b.name)}</h3><p>${esc(b.purpose)}</p><p class="bv-startq">Ask it: “${esc(q)}”</p></div><div class="bv-startgo"><button type="button" class="bv-btn primary" id="bv-startgo">${ic('send')}Ask ${esc(b.name)}</button><small>or pick any bot below</small></div></div>`;
    paintIcons(el); $('#bv-startgo').onclick = () => talk(b.id, q); $$('[data-step]', el).forEach((k) => k.onclick = () => { if (k.dataset.step === 'new') create(); else { localStorage.setItem('studio.bots.opened', '1'); open(b.id); } });
  }
  function drawCards() {
    const g = $('#bv-grid'); if (!g) return; fleet(); pickRow(); if (st.data.length && st.tpls) firstStrip();
    const nt = st.data.filter(isTest).length, tr = $('#bv-tests'); if (tr) { tr.hidden = true; tr.innerHTML = nt ? `<button type="button" class="bv-link" id="bv-tt">${st.tests ? 'Hide' : 'Show'} ${nt} test bot${nt === 1 ? '' : 's'}</button> <span class="bv-tnote">made by Studio's own checks</span>` : ''; const tt = $('#bv-tt'); if (tt) tt.onclick = () => { st.tests = !st.tests; drawCards(); }; }
    const list = shown(), run = st.data.filter((b) => b.status !== 'idle').length, tok = st.data.reduce((s, b) => s + b.today.tokens, 0);
    const real = st.data.filter((b) => !isTest(b)), failed = real.filter((b) => b.last && b.last.state === 'failed'), f7 = real.reduce((x, b) => x + ((b.week7 || {}).failed || 0), 0);
    $('#bv-sub').innerHTML = st.err ? '' : `A bot is a saved helper with one job. Pick one and press Talk, or <button type="button" class="bv-link" id="bv-start">make your own from a template</button>.<br><span class="bv-sub2"><b>Home</b> bots think on your Mac Studio for free. <b>Frontier</b> bots would use a paid cloud model; none is connected yet.</span>`;
    const fs7 = $('#bv-fstat'); if (fs7) fs7.innerHTML = st.err ? '' : `<span class="bv-fs"><i class="run"></i><b>${run}</b> running</span><button type="button" class="bv-fs bv-fsb" data-ff="failed" title="Show only bots whose last run failed"><i class="bad"></i><b>${f7}</b> failed in 7 days</button><span class="bv-fs">${failed.length ? ` — last run failed: ${failed.map((b) => `<button type="button" class="bv-link" data-open="${esc(b.id)}">${esc(b.name)}</button>`).join(', ')}` : ''}</span><span class="bv-fs"><b>${fmt(tok)}</b> tokens today</span>${(() => { const n = st.data.reduce((x, b) => x + (b.testRuns7 || 0), 0); return n || st.showTests ? `<button type="button" class="bv-fs bv-fsb bv-tst" id="bv-tstog" title="Runs and bots made by Studio's own test scripts">${st.showTests ? 'Hide test runs and bots' : `${n} test run${n === 1 ? '' : 's'} hidden · show`}</button>` : ''; })()}<span class="bv-fs"><b>$0.00</b> spent (home model is free)</span>`;
    const tg = $('#bv-tstog'); if (tg) tg.onclick = async () => { st.showTests = !st.showTests; st.tests = st.showTests; await load(); drawCards(); }; $$('#bv-fstat [data-ff]').forEach((e) => e.onclick = () => { st.filter = st.filter === 'failed' ? 'all' : 'failed'; drawCards(); }); $$('#bv-fstat [data-open], #bv-fleet [data-open]').forEach((e) => e.onclick = () => open(e.dataset.open)); const sh = $('#bv-start'); if (sh) sh.onclick = () => create();
    $$('.bv-f[data-f]').forEach((c) => c.setAttribute('aria-pressed', c.dataset.f === st.filter));
    { const R = st.data.filter((b) => !isTest(b) || st.tests), n = { all: R.length, home: R.filter((b) => b.route === 'home').length, frontier: R.filter((b) => b.route === 'frontier').length, running: R.filter((b) => b.status !== 'idle').length, failed: R.filter((b) => b.last && b.last.state === 'failed').length }; $$('[data-fc]').forEach((e) => { e.textContent = n[e.dataset.fc] != null ? ' ' + n[e.dataset.fc] : ''; e.classList.toggle('bad', e.dataset.fc === 'failed' && n.failed > 0); }); }
    if (st.err) g.innerHTML = `<div class="bv-empty" role="alert"><b>Could not load bots.</b><p>${esc(st.err)}</p><button class="bv-btn" id="bv-retry">Try again</button></div>`;
    else if (!st.data.length) { g.innerHTML = `<div class="bv-empty"><b>No bots yet.</b><p>Pick a starting point. One click makes a working bot.</p><div class="bv-tpls">${(st.tpls || []).map(tplCard).join('')}</div><p><button class="bv-btn primary" data-new>Describe your own</button></p></div>`; ensureTpls().then(() => { if (!st.data.length && $('#bv-grid .bv-tpls') && !$('#bv-grid .bv-tpl')) drawCards(); }); }
    else if (!list.length) g.innerHTML = `<div class="bv-empty"><b>No bot matches.</b><p>Clear the search or pick All.</p><button class="bv-btn" id="bv-clear">Show all</button></div>`;
    else if (st.vw === 'list') g.innerHTML = `<table class="bv-table bv-ltable"><thead><tr><th><button type="button" class="bv-sorth" data-s="name">Bot</button></th><th>Status</th><th><button type="button" class="bv-sorth" data-s="recent">Last run</button></th><th><button type="button" class="bv-sorth" data-s="tokens">Today</button></th><th><button type="button" class="bv-sorth" data-s="week">7 days</button></th><th>Failed, 7 days</th><th>Fail rate</th><th>Why it last failed</th><th>May</th><th></th></tr></thead><tbody>${list.map((b) => `<tr data-id="${esc(b.id)}" tabindex="0"><td><span class="bv-rn">${medal(b)}<b>${esc(b.name)}</b></span></td><td>${lamp(b.status)} ${esc(WORD[b.status])}</td><td><i class="bv-ldot ${b.last ? b.last.state : ''}"></i> ${esc(lastTxt(b.last))}</td><td>${fmt(b.today.tokens)}</td><td>${spark(b.week)}</td><td>${(b.week7 || {}).failed ? `<b class="bv-bad">${b.week7.failed}</b>` : '0'}</td><td>${(() => { const w = b.week7 || {}, n = (w.finished || 0) + (w.failed || 0); return n ? `<span class="bv-rate"><i style="width:${Math.round(100 * w.failed / n)}%"></i></span> ${Math.round(100 * w.failed / n)}%` : '—'; })()}</td><td class="bv-why">${b.last && b.last.state === 'failed' && b.lastFailure ? esc(diagnose(b.lastFailure.reason).plain) : ''}</td><td class="bv-lab">${abilChips(b.tools)}</td><td><button class="bv-btn sm" data-talk="${esc(b.id)}">${ic('send')}Talk</button></td></tr>`).join('')}</tbody></table>`;
    else g.innerHTML = list.map((b) => card(b)).join('') + (st.filter === 'all' && !st.q && list.length < 3 ? `<button class="bv-card ghost" data-new aria-label="New bot">${ic('plus')}<b>New bot</b><span>Start from a template</span></button>` : '');
    paintIcons(g); wireGrid(g);
  }
  function wireGrid(g) {
    $$('.bv-tryq', g).forEach((e) => e.onclick = (ev) => { ev.stopPropagation(); talk(e.dataset.bot, e.dataset.ask, true); });
    $$('[data-talk]', g).forEach((e) => e.onclick = (ev) => { ev.stopPropagation(); talk(e.dataset.talk); });
    $$('[data-open]', g).forEach((e) => e.onclick = (ev) => { ev.stopPropagation(); open(e.dataset.open); });
    $$('.bv-sorth', g).forEach((k) => { if (k.dataset.s === st.sort) k.classList.add('on'); k.onclick = (ev) => { ev.stopPropagation(); st.sort = k.dataset.s; const sel = $('#bv-sort'); if (sel && [...sel.options].some((o) => o.value === st.sort)) sel.value = st.sort; drawCards(); }; });
    $$('.bv-ltable tr[data-id]', g).forEach((e) => { e.onclick = () => open(e.dataset.id); e.onkeydown = (ev) => { if (ev.key === 'Enter') open(e.dataset.id); }; });
    $$('.bv-card', g).forEach((e) => { e.onclick = () => open(e.dataset.id); e.onkeydown = (ev) => { if (ev.key === 'Enter' && ev.target === e) open(e.dataset.id); }; });
    const r = $('#bv-retry', g); if (r) r.onclick = async () => { await load(); drawCards(); };
    const c = $('#bv-clear', g); if (c) c.onclick = () => { st.q = ''; st.filter = 'all'; $('#bv-q').value = ''; drawCards(); };
    const n = $('[data-new]', g); if (n) n.onclick = () => create();
    $$('.bv-tpl', g).forEach((e) => e.onclick = () => fromTemplate(st.tpls.find((t) => t.id === e.dataset.tpl)));
  }
  function gallery() {
    cleanupTry(); st.id = null; st.creating = false; st.detail = null;
    root().innerHTML = `<div class="bv wrap-bv"><header class="bv-head"><div><p class="bv-eyebrow">The bench</p><h1>Bots</h1><p class="bv-lede" id="bv-sub"><span class="bv-skel line"></span></p></div>
      <div class="bv-tools"><label class="bv-search">${ic('search')}<span class="sr">Search bots</span><input id="bv-q" type="search" placeholder="Search bots" autocomplete="off" value="${esc(st.q)}"><kbd>/</kbd></label>
      <div class="bv-filters" role="group" aria-label="Filter">${[['all', 'All'], ['home', 'Home'], ['frontier', 'Frontier'], ['running', 'Running'], ['failed', 'Last run failed']].map(([k, w]) => `<button class="bv-f" data-f="${k}" aria-pressed="${st.filter === k}">${w}<b class="bv-fc" data-fc="${k}"></b></button>`).join('')}</div>
      <span class="bv-views" role="group" aria-label="View"><button type="button" class="bv-f" data-vw="cards" aria-pressed="${st.vw !== 'list'}">Cards</button><button type="button" class="bv-f" data-vw="list" aria-pressed="${st.vw === 'list'}">List</button></span><label class="bv-sort"><span class="sr">Sort</span><select id="bv-sort"><option value="attention">Needs attention first</option><option value="recent">Recent</option><option value="tokens">Most tokens (today, else 7 days)</option><option value="week">Most tokens, 7 days</option><option value="name">Name</option></select></label><button class="bv-btn primary" id="bv-new" aria-keyshortcuts="c" title="New bot (C)">${ic('plus')}New bot</button></div></header>
      ${localStorage.getItem('studio.bots.talked') ? '' : `<section class="bv-steps" id="bv-steps"><div class="bv-pick" id="bv-pick"></div></section>`}<section class="bv-first" id="bv-first" hidden></section><div class="bv-fstat" id="bv-fstat"></div><div class="bv-fleet" id="bv-fleet"></div><p class="bv-testsrow" id="bv-tests" hidden></p><div class="bv-grid" id="bv-grid" aria-live="polite"></div></div>`;
    paintIcons(root());

    $('#bv-q').oninput = (e) => { st.q = e.target.value; drawCards(); };
    $$('.bv-f').forEach((c) => c.onclick = () => { st.filter = c.dataset.f; drawCards(); });
    $$('[data-vw]').forEach((k) => k.onclick = () => { st.vw = k.dataset.vw; $$('[data-vw]').forEach((x) => x.setAttribute('aria-pressed', x === k)); drawCards(); });
    $('#bv-new').onclick = () => create(); $('#bv-sort').value = st.sort; $('#bv-sort').onchange = (e) => { st.sort = e.target.value; drawCards(); };
    ensureTpls().then(() => firstStrip());
    if (!st.data.length) $('#bv-grid').innerHTML = Array.from({ length: 3 }, () => '<div class="bv-card bv-skelcard" aria-hidden="true"><span class="bv-skel round"></span><span class="bv-skel line"></span><span class="bv-skel line short"></span><span class="bv-skel block"></span></div>').join(''); else drawCards();
    load().then(() => { if (!st.id && !st.creating) drawCards(); });
    poll();
  }

  function firstStrip() {
    const fp = $('#bv-first'), real = st.data.filter((b) => !isTest(b)), quiet = real.length < 3 || !real.some((b) => (b.recent || []).length); if (fp && !quiet) fp.hidden = true; if (!fp || !quiet || localStorage.getItem('studio.bots.firstHidden') || !(st.tpls || []).length) return; fp.hidden = false; fp.innerHTML = `<div class="bv-fhead"><span class="bv-k">Start here</span><span class="bv-fnote">One click makes a bot that answers right away. You can change everything later.</span><button type="button" class="bv-link" id="bv-fx">Hide</button></div><div class="bv-tpls three">${st.tpls.slice(0, 3).map(tplCard).join('')}</div>`; paintIcons(fp); $$('.bv-tpl', fp).forEach((e) => e.onclick = () => fromTemplate(st.tpls.find((t) => t.id === e.dataset.tpl))); $('#bv-fx').onclick = () => { localStorage.setItem('studio.bots.firstHidden', '1'); fp.hidden = true; }; 
  }
  // ---------- one bot ----------
  async function open(id, tab) {
    if (st.tab !== 'edit' || st.id !== id) cleanupTry();
    st.id = id; st.tab = tab || st.tab; st.creating = false; st.detail = null;
    root().innerHTML = '<div class="bv" aria-busy="true"><span class="bv-skel line short"></span><div class="bv-dhead"><span class="bv-skel round big"></span><div style="flex:1"><span class="bv-skel line"></span><span class="bv-skel line short"></span></div></div><span class="bv-skel block tall"></span></div>';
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
      const strip = d.runList.length ? `<div class="bv-strip" role="img" aria-label="Recent runs">${d.runList.slice(0, 40).reverse().map((r) => `<i class="${r.state}" title="${esc(cleanTitle(r.title))} - ${ago(r.at)} - ${fmt(r.tokens)} tokens - ${esc(RUNWORD[r.state] || r.state)}"></i>`).join('')}<span>Last ${Math.min(40, d.runList.length)} runs. Each bar is one run: green finished, red failed. Newest on the right.</span></div>` : '';
      const recent = d.threadList.slice(0, 5);
      return `<div class="bv-kpis"><div><dt>Tokens today</dt><dd>${fmt(d.today.tokens)}</dd></div><div><dt>Cost today</dt><dd title="${esc(d.today.cost.note)}">${costTxt(d.today.cost)}</dd><small>${esc(d.today.cost.note)}</small></div><div><dt>14 days</dt><dd>${fmt(tot.p + tot.o)}</dd><small>${fmt(tot.p)} in · ${fmt(tot.o)} out · ${tot.c} calls</small></div><div><dt>Avg answer time</dt><dd>${tot.c ? (tot.ms / tot.c / 1000).toFixed(1) + 's' : 'no data'}</dd></div></div>
        ${(() => { const act = d.usage.filter((x) => x.calls).length; if (!tot.c) return '<p class="bv-none">No data yet: this bot has made no model calls in the last 14 days.</p>'; if (act < 3) { const w = d.usage.slice(-7), mx = Math.max(1, ...w.map((x) => x.prompt + x.output)); return `<div class="bv-week" role="img" aria-label="Tokens per day, last 7 days">${w.map((x) => `<div title="${x.day}: ${fmt(x.prompt + x.output)} tokens, ${x.calls} calls"><i style="height:${x.calls ? Math.max(6, 70 * (x.prompt + x.output) / mx) : 2}px" class="${x.calls ? 'on' : ''}"></i><b>${fmt(x.prompt + x.output)}</b><span>${new Date(x.day + 'T12:00').toLocaleDateString(undefined, { weekday: 'short' })}</span></div>`).join('')}</div><p class="bv-legend">Active on ${act} of the last 14 days. A fuller chart appears once it has run on 3 or more days.</p>`; } return bars(d.usage) + '<p class="bv-legend"><i class="in"></i>prompt tokens <i class="out"></i>output tokens · day of month along the bottom</p>'; })()}
        ${recent.length ? `<p class="bv-h">Latest conversations</p><ul class="bv-list">${recent.map((x) => `<li><button data-thread="${esc(x.id)}"><span class="bv-dot ${x.state}"></span><span class="t">${esc(cleanTitle(x.title))}</span><span class="s">${esc(RUNWORD[x.state] || x.state)} · ${x.n} messages · ${ago(x.updated)}</span></button></li>`).join('')}</ul>` : ''}`;
    }
    if (t === 'rules') return `<div class="bv-rulespane">${permGrid(d)}<div class="bv-rulesprose">${rulesHTML(d)}</div><p class="bv-floor">${ic('shield')}<span><b>House rules, always on.</b> No bot can edit Studio, its harness or its memory, or read your secrets. A bot cannot loosen this. ${floorLine()}</span></p><button type="button" class="bv-btn" data-goedit>Change what it may do</button></div>`;
    if (t === 'threads') return d.threadList.length ? `<ul class="bv-list">${d.threadList.map((x) => `<li><button data-thread="${esc(x.id)}"><span class="bv-dot ${x.state}"></span><span class="t">${esc(cleanTitle(x.title))}</span><span class="s">${esc(RUNWORD[x.state] || x.state)} · ${x.n} messages · ${ago(x.updated)}</span></button></li>`).join('')}</ul>` : '<p class="bv-none">No threads yet. Press Talk to start one.</p>';
    if (t === 'runs') return d.runList.length ? `<div class="bv-strip" role="img" aria-label="Recent runs">${d.runList.slice(0, 40).reverse().map((r) => `<i class="${r.state}" title="${esc(cleanTitle(r.title))} - ${ago(r.at)} - ${fmt(r.tokens)} tokens - ${esc(RUNWORD[r.state] || r.state)}"></i>`).join('')}<span><i class="k finished"></i>finished <i class="k failed"></i>failed · newest on the right</span></div><table class="bv-table"><thead><tr><th>When</th><th>Thread</th><th>Tokens</th><th>Time</th><th>State</th></tr></thead><tbody>${d.runList.map((r) => row([ago(r.at), `<button class="bv-link bv-wrap2" data-thread="${esc(r.thread)}" title="${esc(cleanTitle(r.title))}">${esc(cleanTitle(r.title))}</button>`, `${fmt(r.tokens)} <small>${fmt(r.prompt)} in · ${fmt(r.output)} out</small>`, `<span class="bv-dur" title="${(r.ms / 1000).toFixed(1)} s"><i style="width:${Math.max(3, Math.min(100, 100 * r.ms / Math.max(1, ...d.runList.map((x) => x.ms))))}%"></i></span> ${(r.ms / 1000).toFixed(1)}s`, `<span class="bv-pill ${r.state}">${esc(RUNWORD[r.state] || r.state)}</span>`])).join('')}</tbody></table>` : '<p class="bv-none">No runs recorded yet.</p>';
    if (t === 'outputs') return d.outputs.length || d.files.length ? `${d.outputs.length ? `<p class="bv-h">Artifacts</p><ul class="bv-list">${d.outputs.map((a) => `<li><button data-art="${esc(a.id)}"><span class="t">${esc(a.title)}</span><span class="s">${esc(a.type)} · v${a.current} · ${ago(a.updated)}</span></button></li>`).join('')}</ul>` : ''}${d.files.length ? `<p class="bv-h">Files written</p><ul class="bv-list">${d.files.map((f) => `<li><button data-thread="${esc(f.thread)}"><span class="t">${esc(f.path)}</span><span class="s">${f.bytes} bytes · ${ago(f.at)}</span></button></li>`).join('')}</ul>` : ''}` : '<p class="bv-none">Nothing saved yet. Artifacts and written files appear here.</p>';
    return '';
  }
  const capButtons = (tools) => `<span class="bv-glyphs bv-capbtns" role="group" aria-label="What it may do">${SLOTS.map((t) => { const on = tools.includes(t), g = GLYPH[t]; return `<button type="button" class="bv-gl ${on ? 'on' : 'off'} ${g[1]}" data-cap="${t}" aria-pressed="${on}" title="${esc(capW(t))}: ${on ? 'on. Click to turn off' : 'off. Click to turn on'}${g[1] === 'asks' ? ' (it asks you first each time)' : ''}">${ic(g[0])}<span>${esc(ABIL[t])}</span></button>`; }).join('')}</span>`;
  async function toggleCap(d, t) {
    const on = d.tools.includes(t), next = on ? d.tools.filter((x) => x !== t) : [...d.tools, t];
    if (!on && GLYPH[t][1] === 'asks' && !confirm(`Let ${d.name} ${(CAP[t] || {}).w.toLowerCase()}? It will stop and ask you each time. The house rules still apply.`)) return;
    try { await api('/api/bots/' + d.id, 'PUT', { tools: next }); S.bots = await api('/api/bots'); await load(); toast(`${capW(t)}: ${on ? 'off' : 'on'}`); drawDetail(); } catch (x) { toast(x.message); }
  }
  function drawDetail(soft) {
    if (S.view !== 'bots' || !st.id || st.creating) return; // a late poll or load must not paint over another page
    const d = st.detail; if (!d) { root().innerHTML = `<div class="bv"><button class="bv-link" id="bv-back">All bots</button><div class="bv-empty" role="alert"><b>Could not load this bot.</b><p>${esc(st.err || 'It may have been deleted.')}</p></div></div>`; $('#bv-back').onclick = gallery; return; }
    if (soft && $('#bv-pane') && $('.bv-hstat') && st.tab !== 'edit') { $('#bv-pane').innerHTML = pane(d); $('.bv-hstat').innerHTML = status(d.status); wirePane(d); return; }
    root().innerHTML = `<div class="bv"><button class="bv-link" id="bv-back">${ic('back')} All bots</button>
      <header class="bv-dhead">${medal(d, true)}<div class="bv-nm"><h1>${esc(d.name)}</h1><p class="bv-purpose">${esc(d.purpose)}</p>${d.route === 'home' ? '' : flow(d, true)}<p class="bv-runson">${ic('shield')}${esc(oneLine(d))} <button type="button" class="bv-link" data-gorules>Rules</button></p><div class="bv-chips">${route(d.route)}<span class="bv-chip">${esc(d.model)}</span>${capButtons(d.tools)}</div></div>
      <div class="bv-hact"><span class="bv-hstat">${status(d.status)}</span><button class="bv-btn primary" id="bv-talk">${ic('send')}Talk</button></div></header>
      ${(() => { const w = d.week7 || {}, n7 = (w.finished || 0) + (w.failed || 0) + (w.stopped || 0), made = [...(d.outputs || []).slice(0, 3).map((o) => `<button type="button" class="bv-made" data-art="${esc(o.id)}">${ic('box')}<span><b>${esc(o.title)}</b><small>${esc(o.type)} · ${ago(o.updated)}</small></span></button>`), ...(d.files || []).slice(0, 3).map((x) => `<button type="button" class="bv-made" data-thread="${esc(x.thread)}">${ic('write')}<span><b>${esc(x.path)}</b><small>file · ${ago(x.at)}</small></span></button>`)].slice(0, 3);
        const raw = (d.runList || []).slice(0, 16).reverse(), all = []; for (const r of raw) { const p = all[all.length - 1], key = r.state === 'failed' ? 'f:' + diagnose(r.err).plain + '|' + (r.ask || r.title) : null; if (key && p && p.key === key) { p.n++; p.at = r.at; p.thread = r.thread; } else all.push({ ...r, key, n: 1 }); }
        const runs = st.tlAll ? all : all.slice(-3), wk = (d.week || []).reduce((x, y) => x + y.tokens, 0), rate = (w.finished || 0) + (w.failed || 0) ? Math.round(100 * (w.failed || 0) / ((w.finished || 0) + (w.failed || 0))) : null, latest = (d.outputs || [])[0];
        const sum = `<section class="bv-sum"><div><span class="bv-k">Runs, 7 days</span><b>${n7}</b></div><div><span class="bv-k">Fail rate</span><b class="${rate ? 'bad' : ''}">${rate == null ? '—' : rate + '%'}</b></div><div><span class="bv-k">Tokens, 7 days</span><b>${fmt(wk)}</b>${spark(d.week || [])}</div><div><span class="bv-k">Cost</span><b>${d.route === 'home' ? '$0' : costTxt(d.today.cost)}</b></div><div class="wide"><span class="bv-k">Latest output</span>${latest ? `<button type="button" class="bv-made" data-art="${esc(latest.id)}">${ic('box')}<span><b>${esc(latest.title)}</b><small>${ago(latest.updated)}</small></span></button>` : d.lastGood ? `<button type="button" class="bv-made" data-thread="${esc(d.lastGood.thread)}">${ic('runs')}<span><b>${esc(d.lastGood.said.length > 70 ? d.lastGood.said.slice(0, d.lastGood.said.lastIndexOf(' ', 68)) + '…' : d.lastGood.said)}</b><small>its last good answer · ${ago(d.lastGood.at)}</small></span></button>` : `<em>${(d.tools || []).includes('save_artifact') ? 'Nothing saved yet' : 'It answers in chat only'}</em>`}</div></section>`;
        return `${sum}<section class="bv-ask"><label class="sr" for="bv-askq">Ask ${esc(d.name)}</label><input id="bv-askq" autocomplete="off" placeholder="Ask ${esc(d.name)} something…" value=""><button type="button" class="bv-btn primary" id="bv-askgo">${ic('send')}Ask</button>${(d.examples || []).slice(0, 2).map((x) => `<button type="button" class="bv-tryq sm" data-ex="${esc(x)}">${esc(x)}</button>`).join('')}</section>
        <section class="bv-story2">
          <div class="bv-st bv-tale"><p class="bv-story1">${esc(d.name)}: ${n7 ? `${w.finished || 0} of ${n7} runs OK this week` : 'no runs this week yet'}${d.last && d.last.state === 'failed' && d.lastFailure ? `, failing since ${ago(d.lastFailure.at)}: ${esc(diagnose(d.lastFailure.reason).plain.replace(/\.$/, '').toLowerCase())}.` : d.lastFailure ? `. Last failure ${ago(d.lastFailure.at)}: ${esc(diagnose(d.lastFailure.reason).plain)}` : '.'}</p>
            ${d.lastFailure ? `<span class="bv-fixrow"><button type="button" class="bv-btn sm" data-fix="${diagnose(d.lastFailure.reason).fix}" data-ft="${esc(d.lastFailure.thread)}">${esc(diagnose(d.lastFailure.reason).fixW)}</button><button type="button" class="bv-link" data-thread="${esc(d.lastFailure.thread)}" title="${esc(d.lastFailure.reason)}">See the exact error</button></span>` : ''}
            <span class="bv-k" style="margin-top:10px">The story so far · oldest first${all.length > 3 ? ` · <button type="button" class="bv-link" id="bv-tlall">${st.tlAll ? 'show the latest 3' : 'show all ' + all.length}</button>` : ''}</span>
            <ol class="bv-timeline">${runs.map((r) => `<li class="${r.state}"><button type="button" data-thread="${esc(r.thread)}"><i></i><span class="when">${ago(r.at)}</span><span class="q">${r.state === 'failed' ? (r.n > 1 ? `Failed ${r.n} times: ` : 'Failed: ') + esc(diagnose(r.err).plain) : r.said ? esc(r.said) : 'Finished, no answer text saved.'}</span><span class="a ask">You asked: “${esc(r.ask || cleanTitle(r.title))}”</span><span class="m">${fmt(r.tokens)} tokens · ${(r.ms / 1000).toFixed(0)} s</span></button></li>`).join('') || '<li class="none"><em>No runs yet. Ask it something above.</em></li>'}</ol>
            ${made.length ? `<span class="bv-k" style="margin-top:10px">What it made</span><div class="bv-madeRow">${made.join('')}</div>` : ''}</div>
        </section>`; })()}
      <div class="bv-tabs" role="tablist">${[['usage', 'Usage'], ['threads', 'Threads · ' + d.threads], ['runs', 'Runs · ' + d.runs], ['outputs', 'Outputs'], ['rules', 'Rules'], ['edit', 'Edit']].map(([k, w]) => `<button role="tab" data-t="${k}" aria-selected="${st.tab === k}">${w}</button>`).join('')}</div>
      <p class="bv-tabcap">${({ usage: 'How much this bot has worked, day by day.', threads: 'Each conversation you have had with it.', runs: 'Each answer it gave: how long it took and how many tokens.', outputs: 'Pages it saved and files it wrote.', rules: 'What it may do, what it asks first, what it never does, where it runs and what it costs.', edit: 'Change what it is told and what it may do. The preview answers as you edit.' })[st.tab] || ''}</p><div id="bv-pane" role="tabpanel"></div></div>`;
    paintIcons(root()); $('#bv-back').onclick = gallery; $('#bv-talk').onclick = () => talk(d.id);
    $$('.bv-tabs [data-t]').forEach((b) => b.onclick = () => { st.tab = b.dataset.t; if (st.tab !== 'edit') cleanupTry(); drawDetail(); });
    const chg = $('#bv-chg'); if (chg) chg.onclick = () => { st.tab = 'edit'; drawDetail(); const w = $('.bv-adv'); if (w) { w.open = true; w.scrollIntoView({ block: 'center' }); $('#f-root').focus(); } };
    const am = $('#bv-askmake'); if (am) am.onclick = () => { talk(d.id); setTimeout(() => { const ta = $('#bv-talk-d textarea'); if (ta) ta.value = 'Save a one-page summary of what you can do for me, as a page.'; }, 50); };
    const askgo = () => { const v = $('#bv-askq').value.trim(); if (v) talk(d.id, v); }; $('#bv-askgo').onclick = askgo; $('#bv-askq').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); askgo(); } }; $$('.bv-ask [data-ex]').forEach((k) => k.onclick = () => { $('#bv-askq').value = k.dataset.ex; $('#bv-askq').focus(); });
    $$('[data-goedit]').forEach((k) => k.onclick = () => { st.tab = 'edit'; drawDetail(); }); $$('[data-gorules]').forEach((k) => k.onclick = () => { st.tab = 'rules'; drawDetail(); $('.bv-tabs').scrollIntoView({ block: 'start' }); }); const tla = $('#bv-tlall'); if (tla) tla.onclick = () => { st.tlAll = !st.tlAll; drawDetail(); }; $$('.bv-sum [data-thread]').forEach((e) => e.onclick = () => openRun(e.dataset.thread)); $$('.bv-sum [data-art]').forEach((e) => e.onclick = async () => { await setView('artifacts'); PAGES.artifacts({ id: e.dataset.art }); });
    $$('.bv-story2 [data-fix]').forEach((k) => k.onclick = () => { if (k.dataset.fix === 'new') talk(d.id); else if (k.dataset.fix === 'edit') { st.tab = 'edit'; drawDetail(); } else openRun(k.dataset.ft); });
    $$('.bv-story2 [data-thread]').forEach((e) => e.onclick = () => openRun(e.dataset.thread)); $$('.bv-story2 [data-art]').forEach((e) => e.onclick = async () => { await setView('artifacts'); PAGES.artifacts({ id: e.dataset.art }); });
    $$('.bv-dhead [data-cap]').forEach((k) => k.onclick = () => toggleCap(d, k.dataset.cap));
    if (st.tab === 'edit') editForm($('#bv-pane'), d.bot, d.id, d); else { $('#bv-pane').innerHTML = pane(d); wirePane(d); }
  }
  function wirePane() {
    $$('#bv-pane [data-goedit]').forEach((k) => k.onclick = () => { st.tab = 'edit'; drawDetail(); });
    $$('#bv-pane [data-thread]').forEach((e) => e.onclick = () => openRun(e.dataset.thread));
    $$('#bv-pane [data-art]').forEach((e) => e.onclick = async () => { await setView('artifacts'); PAGES.artifacts({ id: e.dataset.art }); });
  }

  // ---------- create: describe it, or pick a template, or start blank. Edit: form left, live chat (using your unsaved edits) right ----------
  async function ensureTools() { if (!st.tools.length) try { st.tools = await api('/api/bots/tools'); } catch (e) { st.err = e.message; } }
  async function ensureTpls() { if (!st.tpls) try { st.tpls = await api('/api/bots/templates'); } catch { st.tpls = []; } }
  function floorLine() {
    const f = (S.health.engine || {}).floor;
    return f ? (f.ok ? '<b class="ok">Active right now.</b>' : `<b class="bad">Not active on the running OpenCode:</b> ${esc(f.missing.join('; '))}.`) : 'Checked each time a run starts.';
  }
  addEventListener('pagehide', () => { const id = st.tryId; if (id) { try { fetch('/api/bots/' + encodeURIComponent(id) + '/try', { method: 'DELETE', keepalive: true }); } catch {} } });
  const cleanupTry = () => { const id = st.tryId; st.tryId = null; if (id) fetch('/api/bots/' + encodeURIComponent(id) + '/try', { method: 'DELETE' }).catch(() => {}); };
  const uniqueName = (n) => { const have = new Set(S.bots.map((x) => String(x.name).toLowerCase())); let k = n, i = 2; while (have.has(k.toLowerCase())) k = n + ' ' + i++; return k; };
  const tplCard = (t) => `<button class="bv-tpl" data-tpl="${esc(t.id)}"><span class="bv-tplh">${medal({ ...t, route: 'home' })}<span class="bv-nm"><b>${esc(t.name)}</b></span></span><span class="bv-tplp">${esc(t.purpose)}</span><span class="bv-abil">${abilChips(t.tools)}</span><span class="bv-tplgo">Use this ${ic('send')}</span></button>`;
  async function fromTemplate(t) {
    try {
      const r = await api('/api/bots', 'POST', { name: uniqueName(t.name), emoji: t.emoji, purpose: t.purpose, instructions: t.instructions, tools: t.tools, examples: t.examples, route: 'home', options: { temperature: 0.4 } });
      S.bots = await api('/api/bots'); toast(`${r.name} is ready. Say hi in the preview.`); await load(); st.creating = false; st.id = r.id; st.tab = 'edit'; st.detail = await api('/api/bots/' + r.id + '/detail'); drawDetail();
    } catch (x) { toast(x.message); }
  }
  async function create(draft) {
    stop(); cleanupTry(); st.id = null; st.creating = true; await ensureTpls();
    if (draft === 'blank' || (draft && draft.name !== undefined)) {
      root().innerHTML = `<div class="bv"><button class="bv-link" id="bv-back">${ic('back')} All bots</button><header class="bv-head"><div><p class="bv-eyebrow">The bench</p><h1>New bot</h1><p class="bv-lede">${draft === 'blank' ? 'Fill in the form. The preview on the right talks to what you typed, before you save.' : 'Drafted by the home model from your description. Change anything, test it on the right, then create it.'}</p></div></header><div id="bv-pane"></div></div>`;
      paintIcons(root()); $('#bv-back').onclick = gallery; await editForm($('#bv-pane'), draft === 'blank' ? null : draft, null); $('#f-name').focus(); return;
    }
    root().innerHTML = `<div class="bv"><button class="bv-link" id="bv-back">${ic('back')} All bots</button><header class="bv-head"><div><p class="bv-eyebrow">The bench</p><h1>New bot</h1><p class="bv-lede">Say what you want, or pick a starting point. It answers as soon as it exists.</p></div></header>
      <section class="bv-desc"><label for="d-text" class="bv-h" style="margin-top:0">Describe the bot you want</label><textarea id="d-text" rows="3" placeholder="For example: a bot that reads a code folder and writes me a one-page summary"></textarea>
        <div class="bv-descrow"><button class="bv-btn primary" id="d-go">${ic('send')}Draft it</button><span class="bv-samples">${['Summarise a repo and save a one-page report', 'Keep notes and remind me what I told it', 'Review my writing and tighten it'].map((s) => `<button type="button" class="bv-f">${esc(s)}</button>`).join('')}</span></div><p class="bv-err" id="d-err" role="alert" hidden></p></section>
      <p class="bv-h">Or start from a template. One click makes a working bot.</p><div class="bv-tpls">${(st.tpls || []).map(tplCard).join('')}</div>
      <p style="margin-top:18px"><button class="bv-link" id="d-blank">Start with a blank form</button></p></div>`;
    paintIcons(root()); $('#bv-back').onclick = gallery; $('#d-blank').onclick = () => create('blank');
    $$('.bv-tpl').forEach((e) => e.onclick = () => fromTemplate(st.tpls.find((t) => t.id === e.dataset.tpl)));
    $$('.bv-samples .bv-f').forEach((e) => e.onclick = () => { $('#d-text').value = e.textContent; $('#d-go').click(); });
    $('#d-go').onclick = async () => {
      const txt = $('#d-text').value.trim(), err = $('#d-err'); err.hidden = true; if (txt.length < 5) { err.textContent = 'Say a little more about what it should do.'; err.hidden = false; return; }
      const btn = $('#d-go'); btn.disabled = true; btn.lastChild.textContent = 'Drafting…';
      try { const d = await api('/api/bots/draft', 'POST', { description: txt }); create({ ...d, name: uniqueName(d.name || 'New bot'), _desc: txt }); } catch (x) { err.textContent = x.message; err.hidden = false; btn.disabled = false; btn.lastChild.textContent = 'Draft it'; }
    };
    $('#d-text').focus();
  }

  async function editForm(host, b, id) {
    await ensureTools();
    const isNew = !id; b = b || {};
    const models = [...new Set([b.model || S.settings.model || 'habaneropowder', 'habaneropowder', ...(S.models || []).filter((m) => /^habaneropowder/i.test(m))])];
    const temp = (b.options && b.options.temperature) ?? 0.4, tword = (v) => v < 0.3 ? 'Precise' : v < 0.8 ? 'Balanced' : 'Loose';
    host.innerHTML = `<div class="bv-split"><form class="bv-form" id="bv-form" novalidate>
      <button type="button" class="bv-btn bv-testjump" id="f-test">${ic('send')}Test it</button>
      ${isNew && b._desc ? '<div class="bv-refine"><label for="f-chg">Not quite right? Tell it what to change</label><div><input id="f-chg" autocomplete="off" placeholder="Make it shorter, and let it save pages"><button type="button" class="bv-btn" id="f-chgo">Change it</button></div></div>' : ''}
      <div class="bv-two"><label>Name<input id="f-name" maxlength="40" required autocomplete="off" value="${esc(b.name || '')}" ${isNew ? '' : 'disabled'} placeholder="Repo summariser"></label><label>Icon <span class="d">optional</span><input id="f-emoji" maxlength="4" autocomplete="off" value="${esc(/\p{Extended_Pictographic}/u.test(b.emoji || '') ? b.emoji : '')}" placeholder="🤖"><span class="bv-emojis">${['🤖', '📖', '✍️', '🛠️', '🗂️', '📝', '💬', '🔎', '📊', '🎷', '🌶️', '🧭'].map((e) => `<button type="button" class="bv-em" data-em="${e}" aria-label="Use ${e}" title="Use ${e} as its icon">${e}</button>`).join('')}</span></label></div>
      <label>What is it for? <span class="d">One line. Shown on its card.</span><input id="f-purpose" maxlength="160" autocomplete="off" value="${esc(b.purpose || '')}" placeholder="Answers questions about my notes"></label>
      <fieldset id="f-caps"><legend>What it can do</legend><div class="bv-tools-grid">${st.tools.map((t) => { const c = CAP[t.name] || { w: t.name.replace(/_/g, ' '), d: t.description, risk: t.asks ? 'asks' : 'safe' }; return `<label class="bv-tool ${c.risk}"><input type="checkbox" value="${esc(t.name)}" ${(b.tools || ['read_file', 'list_dir']).includes(t.name) ? 'checked' : ''}><span><b>${esc(c.w)}</b><em>${esc(c.d)}</em><i class="${c.risk}">${c.risk === 'asks' || t.asks ? 'Stops and asks you first' : 'Safe: no prompt needed'}</i></span></label>`; }).join('')}</div>
        <p class="bv-floor">${ic('shield')}<span><b>House rules, always on.</b> No bot can edit Studio, its harness or its memory, or read your secrets. A bot cannot loosen this. ${floorLine()}</span></p></fieldset>
      <label>How should it behave? <span class="d">Tell it who it is and how to answer, in plain sentences.</span><textarea id="f-ins" rows="6">${esc(b.instructions || '')}</textarea></label>
      ${isNew ? '' : '<details class="bv-hist"><summary>Earlier versions <span id="f-hn"></span></summary><div id="f-hist" class="bv-histlist">Loading…</div></details>'}
      <label>Example prompts <span class="d">One per line, up to 6. They appear as one-click tests in the preview.</span><textarea id="f-ex" rows="3" placeholder="Summarise this repo in five lines.">${esc((b.examples || []).join('\n'))}</textarea></label>
      <fieldset><legend>Where it runs</legend><div class="bv-routes" role="radiogroup" aria-label="Where it runs">
        <label class="bv-rc home on"><input type="radio" name="route" value="home" checked><b>Home</b><span>Your Mac Studio. Private. Costs nothing per message.</span></label>
        <label class="bv-rc off" title="No frontier model is connected yet"><input type="radio" name="route" value="frontier" disabled><b>Frontier</b><span>Not connected yet.</span></label></div>
        <div class="bv-two"><label>Model<select id="f-model">${models.map((m) => `<option ${m === b.model ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select></label>
        <label>Creativity <span class="d" id="f-tv">${tword(temp)}</span><input id="f-temp" type="range" min="0" max="1.5" step="0.1" value="${temp}"></label></div></fieldset>
      <fieldset id="f-files"><legend>Files it knows</legend><p class="bv-fd">The folder this bot reads from. It can only look inside this folder, never outside it.</p><select id="f-rootsel" aria-label="Folder it reads from"><option value="">Loading your projects…</option></select><input id="f-root" autocomplete="off" hidden value="${esc(b.root || '')}" placeholder="${esc((S.settings.baseFolders || [])[0] || '')}" aria-label="Other folder path"></fieldset>
      <p class="bv-err" id="f-err" role="alert" hidden></p>
      <div class="bv-acts"><span class="bv-unsaved" ${isNew ? '' : 'hidden'}>${isNew ? 'Test it in the preview, then' : 'Unsaved changes'}</span><button class="bv-btn primary" type="submit" id="f-save">${isNew ? 'Create bot' : 'Save changes'}</button>${isNew ? '<button class="bv-btn" type="button" id="f-cancel">Cancel</button>' : '<span class="grow"></span><button class="bv-btn" type="button" id="f-dup">Duplicate</button><button class="bv-btn danger" type="button" id="f-del">Delete bot</button>'}</div>
      ${isNew ? '' : '<section class="bv-mem"><p class="bv-h">Memory</p><div id="f-mem" class="bv-memlist">Loading…</div></section>'}
    </form><aside class="bv-prev" id="bv-prev" aria-label="Preview"></aside></div>`;
    paintIcons(host);
    const fillRoots = async () => {
      const sel = $('#f-rootsel'), inp = $('#f-root'); let favs = [], git = [];
      try { const p = await api('/api/projects'); favs = p.favourites || []; git = p.git || []; } catch {}
      const seen = new Set(), items = [...favs, ...git].filter((x) => x && x.path && !seen.has(x.path) && seen.add(x.path)).slice(0, 40), cur = inp.value.trim();
      sel.innerHTML = '<option value="">Studio default folder</option>' + items.map((x) => `<option value="${esc(x.path)}" title="${esc(x.path)}">${esc(x.name || base(x.path))}</option>`).join('') + (cur && !seen.has(cur) ? `<option value="${esc(cur)}">${esc(base(cur))}</option>` : '') + '<option value="__other">Another folder…</option>';
      sel.value = cur ? cur : ''; if (sel.value !== (cur || '')) sel.value = '__other';
      sel.onchange = () => { if (sel.value === '__other') { inp.hidden = false; inp.focus(); } else { inp.hidden = true; inp.value = sel.value; } host.dispatchEvent(new Event('input')); };
    };
    fillRoots();
    const err = (t) => { const e = $('#f-err'); e.textContent = t || ''; e.hidden = !t; };
    const vals = () => ({ name: $('#f-name').value.trim() || 'Draft', emoji: $('#f-emoji').value.trim() || '🤖', purpose: $('#f-purpose').value.trim(), instructions: $('#f-ins').value, route: 'home', model: $('#f-model').value, options: { temperature: Number($('#f-temp').value) }, tools: $$('.bv-tool input:checked', host).map((c) => c.value), root: $('#f-root').value.trim(), examples: $('#f-ex').value.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 6) });
    const prev = $('#bv-prev'), tid = 'zz-try-' + (id || 'new'); let dirty = false;
    const drawDraft = () => { const el = $('#bv-miniccard'); if (!el) return; const v = vals(); el.innerHTML = card({ id: 'draft', ...v, name: $('#f-name').value.trim() || 'Your bot', purpose: v.purpose || 'What it is for shows here.', route: 'home', status: 'idle', last: null, today: { tokens: 0, calls: 0, cost: { usd: 0, note: 'home model: no metered cost' } }, week: Array.from({ length: 7 }, () => ({ day: '', tokens: 0 })), threads: 0 }, 1).replace('<article', '<article inert'); paintIcons(el); };
    prev.innerHTML = `<div class="bv-phead"><span class="bv-h" style="margin:0">Preview</span><span class="bv-pn">${esc(b.name || 'Your bot')}</span>${route('home')}<button type="button" class="bv-link" id="bv-reset">Reset</button></div><div class="bv-pact">${isNew ? '<span class="bv-tested" id="bv-tested">Step 1 of 2: test</span>' : '<span class="bv-tested ok">Saved version</span>'}<span class="bv-pgo"><button type="button" class="bv-btn primary" id="bv-psave" ${isNew ? 'data-mode="test" title="Sends its first example prompt; when it answers, this button creates the bot"' : ''}>${isNew ? ic('send') + 'Test it now' : 'Save changes'}</button>${isNew ? '<button type="button" class="bv-link" id="bv-skip">create without testing</button>' : ''}</span></div>
      <p class="bv-live" id="bv-livebadge"><i></i><span>${isNew ? 'Testing your draft. Nothing is saved yet.' : 'Testing the saved version'}</span></p>${isNew ? '<p class="bv-next" id="bv-next">Press Test it now: it sends its first example prompt. When it answers, the same button creates the bot.</p>' : ''}${isNew ? '<div id="bv-miniccard" class="bv-mini"></div>' : ''}<div class="bv-chat"></div>`;
    let chat = null;
    const startChat = () => { cleanupTry(); st.tryId = tid; chat = mountChat($('.bv-chat', prev), { id: tid, name: vals().name }, { inline: true, starters: () => { const e = vals().examples; return e.length ? e : ['What can you do?', 'Say hello in four words.']; }, resolve: async () => { if (id && !dirty) return id; /* saved and unchanged: talk to the real bot, so the chat counts in its threads and usage */ await api('/api/bots/' + (id || 'new') + '/try', 'POST', vals()); return tid; } }); };
    startChat(); $('#bv-reset').onclick = startChat; const qt = $('#bv-qtest'); if (qt) qt.onclick = () => { const ta = $('.bv-chat textarea', prev); if (!ta) return; ta.value = vals().examples[0] || 'Say hello and tell me in one line what you do.'; $('.bv-chat .bv-tf', prev).requestSubmit(); qt.disabled = true; }; $('#bv-psave').onclick = () => { const ps = $('#bv-psave'); if (ps.dataset.mode === 'test') { if (qt && !qt.disabled) qt.click(); else { const ta = $('.bv-chat textarea', prev); ta.value = vals().examples[0] || 'Say hello and tell me in one line what you do.'; $('.bv-chat .bv-tf', prev).requestSubmit(); } ps.disabled = true; ps.textContent = 'Testing…'; return; } $('#bv-form').requestSubmit(); }; const sk = $('#bv-skip'); if (sk) sk.onclick = () => $('#bv-form').requestSubmit();
    if (isNew) { drawDraft(); host.addEventListener('input', drawDraft); host.addEventListener('change', drawDraft); }
    host.addEventListener('input', () => { if (!dirty && id) { dirty = true; startChat(); const lb = $('#bv-livebadge'); if (lb) { lb.classList.add('dirty'); lb.lastChild.textContent = 'Testing your unsaved changes'; } } dirty = true; const ac = $('.bv-acts', host); if (ac) { ac.classList.add('dirty'); $('.bv-unsaved', ac).hidden = false; } const t = $('.bv-tabs [data-t=edit]'); if (!isNew && t && !t.querySelector('.bv-dirtydot')) t.insertAdjacentHTML('beforeend', ' <i class="bv-dirtydot" title="Unsaved changes"></i>'); });
    const chgo = $('#f-chgo'); if (chgo) chgo.onclick = async () => { const w = $('#f-chg').value.trim(); if (!w) return; chgo.disabled = true; chgo.textContent = 'Changing…'; try { const cur = vals(); const d = await api('/api/bots/draft', 'POST', { description: b._desc, current: { name: cur.name, purpose: cur.purpose, instructions: cur.instructions, tools: cur.tools, examples: cur.examples }, change: w }); create({ ...d, name: cur.name, _desc: b._desc }); } catch (x) { err(x.message); chgo.disabled = false; chgo.textContent = 'Change it'; } };
    $$('.bv-em', host).forEach((k) => k.onclick = () => { $('#f-emoji').value = k.dataset.em; host.dispatchEvent(new Event('input')); });
    $('#f-test').onclick = () => { prev.scrollIntoView({ behavior: 'smooth', block: 'start' }); const ta = $('.bv-chat textarea', prev); if (ta) setTimeout(() => ta.focus(), 400); };
    $('#f-temp').oninput = (e) => { $('#f-tv').textContent = tword(Number(e.target.value)); };
    if (isNew) $('#f-cancel').onclick = gallery;
    $('#bv-form').onsubmit = async (e) => {
      e.preventDefault(); err('');
      const o = vals(); if (!$('#f-name').value.trim()) return err('Give the bot a name.'); o.name = $('#f-name').value.trim();
      $('#f-save').disabled = true;
      try {
        const r = isNew ? await api('/api/bots', 'POST', o) : await api('/api/bots/' + id, 'PUT', o);
        S.bots = await api('/api/bots'); toast(isNew ? `${o.name} is ready. Say hi in the preview.` : 'Saved');
        cleanupTry(); await load(); st.creating = false; st.id = r.id; if (isNew) st.tab = 'edit'; st.detail = await api('/api/bots/' + r.id + '/detail'); drawDetail();
      } catch (x) { err(x.message); $('#f-save').disabled = false; }
    };
    if (!isNew) {
      $('#f-dup').onclick = async () => { try { const o = vals(); o.name = uniqueName(b.name + ' copy'); const r = await api('/api/bots', 'POST', o); S.bots = await api('/api/bots'); toast(o.name + ' created'); cleanupTry(); await load(); st.id = r.id; st.tab = 'edit'; st.detail = await api('/api/bots/' + r.id + '/detail'); drawDetail(); } catch (x) { err(x.message); } };
      $('#f-del').onclick = async () => { if (!confirm(`Delete ${b.name}? Its threads stay on disk. This cannot be undone.`)) return; try { await api('/api/bots/' + id, 'DELETE'); cleanupTry(); S.bots = await api('/api/bots'); stop(); st.id = null; st.detail = null; await load(); toast('Deleted ' + b.name); gallery(); } catch (x) { err(x.message); } };
      const mem = async () => { try { const m = await api('/api/memory/' + id); ($('#f-mem') || {}).innerHTML = b.provider === 'habanero' && !m.length ? '<p class="bv-none">This bot is pinned to the home model and keeps no memories.</p>' : m.map((x) => `<div><span>${esc(x.fact)}</span><button type="button" class="bv-link" data-f="${esc(x.id)}">Forget</button></div>`).join('') || '<p class="bv-none">Nothing remembered yet.</p>'; $$('[data-f]', host).forEach((k) => k.onclick = async () => { await api(`/api/memory/${id}?id=${k.dataset.f}`, 'DELETE'); mem(); }); } catch (x) { ($('#f-mem') || {}).innerHTML = `<p class="bv-none">Memory is unavailable: ${esc(x.message)}</p>`; } };
      mem();
      // earlier versions of what this bot is told: every save keeps the previous one (data/bot-history). Restore only fills the form; Save makes it real.
      api('/api/bots/' + id + '/history').then((h) => {
        $('#f-hn').textContent = h.length ? `(${h.length})` : '';
        $('#f-hist').innerHTML = h.length ? h.map((v, i) => { const nx = i === 0 ? null : h[i - 1], what = (x, y) => y ? ['instructions', 'purpose', 'model'].filter((k) => String(x[k] || '') !== String(y[k] || '')).concat(JSON.stringify(x.tools || []) !== JSON.stringify(y.tools || []) ? ['abilities'] : []) : []; const ch = what(v, nx || { instructions: $('#f-ins').value, purpose: $('#f-purpose').value, model: $('#f-model').value, tools: $$('.bv-tool input:checked', host).map((c) => c.value) }); return `<div class="bv-hv"><span class="bv-hvt" title="${esc(new Date(v.ts).toLocaleString())}">${ago(v.ts)}<br><small>${ch.length ? 'then changed: ' + esc(ch.join(', ')) : 'same as next'}</small></span><span class="bv-hvs">${esc(String(v.instructions || '').slice(0, 90))}${String(v.instructions || '').length > 90 ? '…' : ''}</span><button type="button" class="bv-link" data-hv="${i}">Restore</button></div>`; }).join('') : '<p class="bv-none">No earlier versions yet. Each save keeps the one before it.</p>';
        $$('[data-hv]', host).forEach((k) => k.onclick = () => { const v = h[Number(k.dataset.hv)]; $('#f-purpose').value = v.purpose || ''; $('#f-ins').value = v.instructions || ''; $('#f-ex').value = (v.examples || []).join('\n'); $('#f-temp').value = (v.options && v.options.temperature) ?? 0.4; $$('.bv-tool input', host).forEach((c) => c.checked = (v.tools || []).includes(c.value)); host.dispatchEvent(new Event('input')); toast('Restored into the form. Press Save to keep it.'); });
      }).catch(() => { const e = $('#f-hist'); if (e) e.textContent = 'Could not load earlier versions.'; });
    }
  }

  // ---------- talk: one chat, mounted in a drawer (Talk button) or inline beside the editor ----------
  function mountChat(host, b, { inline, starters, resolve } = {}) {
    const t = { id: b.id, thread: null, ac: null, busy: false, resolve };
    if (typeof starters === 'function') starters = starters();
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
  async function talk(id, ask, fillOnly) {
    const b = st.data.find((x) => x.id === id) || (st.detail && st.detail.id === id && st.detail) || { id, name: id, route: 'home' };
    closeTalk();
    const el = document.createElement('aside'); el.id = 'bv-talk-d'; el.className = 'bv-drawer'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Talk to ' + b.name);
    el.innerHTML = `<header>${medal(b)}<div class="bv-nm"><h3>${esc(b.name)}</h3><div class="bv-chips">${route(b.route)}<span class="bv-chip">${esc(b.model || '')}</span></div></div><button class="bv-x" aria-label="Close">${ic('x')}</button></header><div class="bv-chat"></div>`;
    document.body.append(el); paintIcons(el); requestAnimationFrame(() => el.classList.add('on'));
    st.talk = mountChat($('.bv-chat', el), b); const ta0 = $('textarea', el); ta0.focus(); if (ask) { ta0.value = ask; if (!fillOnly) $('.bv-tf', el).requestSubmit(); }
    $('.bv-x', el).onclick = closeTalk;
  }
  function closeTalk() { const o = $('#bv-talk-d'); if (st.talk && st.talk.ac) st.talk.ac.abort(); if (o) o.remove(); st.talk = null; }
  async function say(t, el, b, text) {
    const box = $('.bv-msgs', el); $('.bv-hint', box)?.remove(); $('.bv-starters', box)?.remove(); t.busy = true; $('.bv-ts', el).hidden = true; $('.bv-tx', el).hidden = false;
    const add = (cls, html) => { const d = document.createElement('div'); d.className = 'bv-m ' + cls; d.innerHTML = html; box.append(d); box.scrollTop = box.scrollHeight; return d; };
    try { localStorage.setItem('studio.bots.talked', '1'); const s0 = $('#bv-steps'); if (s0) s0.remove(); } catch {}
    const meEl = add('me', esc(text)); const out = add('bot', '<span class="bv-think"><i></i><i></i><i></i></span>'); let raw = '', usedRow = null; const used = {}; out.insertAdjacentHTML('beforeend', ' <span class="bv-wait"></span>'); const w0 = Date.now(), wt = setInterval(() => { const w = $('.bv-wait', out); if (w) w.textContent = 'Working… ' + Math.round((Date.now() - w0) / 1000) + ' s'; }, 1000);
    t.ac = new AbortController();
    try {
      const bid = t.resolve ? await t.resolve() : b.id;
      if (!t.thread) { t.thread = await api('/api/threads', 'POST', { bot: bid }); const a = $('.bv-thread', el); a.hidden = false; a.onclick = (ev) => { ev.preventDefault(); const id = t.thread.id; closeTalk(); openRun(id); }; }
      const r = await fetch(`/api/threads/${t.thread.id}/chat`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message: text }), signal: t.ac.signal });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '';
      for (;;) {
        const { value, done } = await rd.read(); if (done) break; buf += dec.decode(value, { stream: true }); let i;
        while ((i = buf.indexOf('\n\n')) >= 0) {
          const chunk = buf.slice(0, i); buf = buf.slice(i + 2);
          const ev = (chunk.match(/^event: (.*)$/m) || [])[1]; let d = {}; try { d = JSON.parse((chunk.match(/^data: (.*)$/m) || [, '{}'])[1]); } catch {}
          if (ev === 'delta') { raw += d.text || ''; out.innerHTML = renderMarkdown(raw); box.scrollTop = box.scrollHeight; }
          else if (ev === 'tool_call') { used[capW(d.name)] = (used[capW(d.name)] || 0) + 1; const txt = Object.entries(used).map(([k, n]) => k + (n > 1 ? ' ×' + n : '')).join(', '); if (!usedRow) usedRow = add('step', ''); usedRow.innerHTML = `${ic('tool')} Used: ${esc(txt)}`; paintIcons(usedRow); box.append(out); }
          else if (ev === 'approval_request') { const a = add('ask', `${ic('shield')} Waiting on you: ${esc(capW(d.name))} <button class="bv-btn sm primary" data-d="once">Allow once</button> <button class="bv-btn sm" data-d="reject">Reject</button>`); paintIcons(a); $$('[data-d]', a).forEach((k) => k.onclick = async () => { try { await api('/api/approvals/' + d.id, 'POST', { decision: k.dataset.d }); a.innerHTML = k.dataset.d === 'reject' ? 'Rejected.' : 'Allowed once.'; } catch (x) { toast(x.message); } }); }
          else if (ev === 'error') add('err', esc(d.message || 'Run failed'));
        }
      }
      if (!raw) out.innerHTML = '<em class="dim">No text came back.</em>';
    } catch (e) { if (e.name === 'AbortError') { out.insertAdjacentHTML('beforeend', '<em class="dim"> Stopped.</em>'); } else if (/network|fetch|failed|load failed|HTTP 404|HTTP 502|HTTP 503/i.test(e.message) && !raw && !t.retried) {
        if (/HTTP 404/.test(e.message)) t.thread = null;
        // Studio restarted mid-answer (its run ended with it). Wait for it to come back, then ask once more, in the same thread.
        t.retried = true; out.innerHTML = '<em class="dim">Studio restarted while it was answering. Waiting for it, then asking again…</em>';
        for (let i = 0; i < 30; i++) { try { const r = await fetch('/api/health', { cache: 'no-store' }); if (r.ok) break; } catch {} await new Promise((r) => setTimeout(r, 1000)); }
        clearInterval(wt); out.remove(); meEl.remove(); if (usedRow) usedRow.remove(); t.busy = false; t.ac = null; return say(t, el, b, text);
      } else { out.remove(); add('err', /network|fetch|failed|load failed/i.test(e.message) ? 'The connection to Studio dropped twice. Press Send to try again.' : esc(e.message)); } }
    t.retried = false;
    clearInterval(wt); t.busy = false; t.ac = null; if (!raw) { const ps = $('#bv-psave'); if (ps && ps.dataset.mode === 'test') { ps.disabled = false; ps.innerHTML = 'Test it again'; } } if (raw) { const ps = $('#bv-psave'), nx = $('#bv-next'); if (ps && nx) { ps.disabled = false; ps.removeAttribute('title'); delete ps.dataset.mode; ps.innerHTML = 'Create bot'; const sk = $('#bv-skip'); if (sk) sk.remove(); ps.classList.add('ready'); nx.textContent = 'It answered. If you like it, press Create bot.'; const tb = $('#bv-tested'); if (tb) { tb.textContent = 'Step 2 of 2: create'; tb.classList.add('ok'); } } } const s = $('.bv-ts', el); if (s) { s.hidden = false; $('.bv-tx', el).hidden = true; $('textarea', el).focus(); }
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
