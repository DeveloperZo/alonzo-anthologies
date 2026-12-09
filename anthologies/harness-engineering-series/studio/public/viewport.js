'use strict';
// Viewport: a live picture of the token lifecycle. Data comes only from /api/viewport/stream (see viewport.js on the server).
// HTML cards carry the text (selectable, themed, readable by a screen reader); one canvas behind them draws the links and the
// token dots. A dot is a measured quantity: 1 dot = 6 generated tokens or 150 prompt tokens. Nothing moves that is not in the data.
window.Viewport = (() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const n0 = (n) => n == null ? 'n/a' : Math.round(n).toLocaleString('en-US');
  const kfmt = (n) => n == null ? 'n/a' : n >= 1e6 ? (n / 1e6).toFixed(2) + ' M' : n >= 1e4 ? (n / 1e3).toFixed(0) + ' k' : n >= 1e3 ? (n / 1e3).toFixed(1) + ' k' : String(Math.round(n));
  const ctxk = (n) => n ? Math.round(n / 1024) + 'k' : 'n/a';   // llama.cpp context sizes are powers of two: 65536 = 64k
  const clock = (iso) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' });
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DOT_GEN = 6, DOT_PROMPT = 150;
  const PHASE = { idle: 'Idle', prompt: 'Reading prompt', generating: 'Writing' };
  // write HTML only when it changed, so a focused button is not replaced twice a second
  const setIf = (sel, html) => { const e = $(sel); if (e && e.dataset.h !== html) { e.innerHTML = html; e.dataset.h = html; } };
  let showAll = false;
  let root, es, snap = null, raf = 0, poll = 0, lastFrame = 0, particles = [], anchors = null, cv, cx, cv2, cx2, W = 0, H = 0, dpr = 1, lastEnd = '', packets = [], fps = { n: 0, t: 0, v: 0 }, ro, carry = {};
  const kindOf = (name) => /factory/i.test(name || '') ? 'factory' : /studio/i.test(name || '') ? 'studio' : 'other';

  const TEMPLATE = `
  <section class="vp" aria-label="Viewport: live token lifecycle">
    <header class="vp-head">
      <div><h1>Viewport</h1><p class="lede">Follow a request from the caller to the model and out to where it landed. Real readings from habanero, refreshed twice a second.</p></div>
      <div class="vp-src" id="vp-src" aria-label="Data sources"></div>
    </header>
    <div class="vp-vitals" id="vp-vitals" role="group" aria-label="Vital signs"></div>
    <p class="sr" id="vp-live" aria-live="polite"></p>
    <section class="vp-card vp-rp" id="vp-rp" aria-label="Replay the day"></section>
    <div class="vp-stage" id="vp-stage">
      <div class="vp-fail" id="vp-fail" role="alert" hidden></div><p class="vp-hwarn" id="vp-hwarn" role="alert" hidden></p><canvas id="vp-fx" aria-hidden="true"></canvas><canvas id="vp-fx2" aria-hidden="true"></canvas><p class="vp-cap" id="vp-cap"></p>
      <div class="vp-col vp-callers"><h2>Callers</h2><div id="vp-callers"></div></div>
      <div class="vp-col vp-relay"><h2>Route</h2><div id="vp-relay"></div></div>
      <div class="vp-col vp-hab"><h2 id="vp-habh">habanero</h2><div id="vp-slots"></div></div>
      <div class="vp-col vp-land"><h2>Landed</h2><div id="vp-land"></div></div>
    </div>
    <p class="vp-legend"><span class="k pr"></span>reading prompt (1 dot = ${DOT_PROMPT} tokens; glass: blue prompt, green written, dashed line = write limit, top label = scale) <span class="k gn"></span>writing (1 dot = ${DOT_GEN} tokens) <span class="k wt"></span>waiting <span class="vp-fps" id="vp-fps"></span></p>
    <!-- The lower panels (last 2 minutes, token totals, landed table, waiting, services, alerts, stories) are off: they did not add
         clarity. Their elements stay in a hidden block only so the render code has somewhere to write until the new design replaces it. -->
    <div class="vp-off" hidden aria-hidden="true">
    <div class="vp-row">
      <section class="vp-card"><h2>Last 2 minutes</h2><canvas id="vp-tl" class="vp-tl" aria-label="Tokens per second and slot occupancy over the last two minutes"></canvas><p class="vp-note">Top: tokens written per second, all slots. Below: one lane per slot (blue reading, green writing, empty idle).</p></section>
      <section class="vp-card"><h2>Tokens</h2><div id="vp-totals"></div></section>
    </div>
    <div class="vp-row">
      <section class="vp-card"><h2>Landed, newest first</h2><div class="vp-scroll"><table class="vp-table" id="vp-recent"><thead><tr><th>Ended</th><th>Slot</th><th>Caller</th><th class="num">Read</th><th class="num">Wrote</th><th class="num">Secs</th><th class="num" title="Seconds from the slot taking the request to its first written token (reading the prompt)">First token</th><th class="num">tok/s</th><th>Landed</th><th>Judged</th></tr></thead><tbody></tbody></table></div></section>
      <section class="vp-card"><h2>Waiting</h2><div id="vp-queue"></div></section>
    </div>
    <div class="vp-row vp-row3">
      <section class="vp-card"><h2>Services</h2><div id="vp-svc"></div></section>
      <section class="vp-card"><h2>Alerts</h2><div id="vp-alerts"></div></section>
      <section class="vp-card"><h2>Factory stories and machines</h2><div id="vp-fac"></div></section>
    </div>
    </div>
    <p class="vp-note" id="vp-build"></p>
  </section>`;

  function mount(el) {
    unmount(); el.innerHTML = TEMPLATE; root = el; cv = $('#vp-fx', el); cx = cv.getContext('2d'); cv2 = $('#vp-fx2', el); cx2 = cv2.getContext('2d');
    ro = new ResizeObserver(() => { layout(); }); ro.observe($('#vp-stage', el));
    el.addEventListener('click', (e) => { if (e.target.closest('#vp-gohealth')) $('#vp-svc').scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth', block: 'center' });
      if (e.target.id === 'vp-almore') { showAll = !showAll; render(); $('#vp-almore') && $('#vp-almore').focus(); } });
    rpInit(); connect(); raf = requestAnimationFrame(frame);
    document.addEventListener('visibilitychange', vis);
  }
  function unmount() {
    rpStop(); if (es) es.close(); es = null; clearInterval(poll); cancelAnimationFrame(raf); raf = 0; if (ro) ro.disconnect(); ro = null;
    document.removeEventListener('visibilitychange', vis); particles = []; packets = []; snap = null; anchors = null; root = null;
  }
  function vis() { if (document.hidden) cancelAnimationFrame(raf); else { lastFrame = 0; raf = requestAnimationFrame(frame); } }
  // No silent blanks: every way the data can fail is turned into one plain sentence, shown where the scene would be.
  // NEEDS_API is the contract number this page needs from Studio's server (server viewport.js API).
  const NEEDS_API = 2;
  let live = null, failMsg = '', diagBusy = false, loadedBuild = '';
  // the build this page was loaded against, read once when the script loads (not when the tab is first opened)
  fetch('/api/viewport', { cache: 'no-store' }).then((r) => r.ok ? r.json() : null).then((j) => { if (j && j.build && !loadedBuild) loadedBuild = j.build; }).catch(() => {});
  async function diagnose(why) {   // ask the plain route what is wrong, so the message names the real cause
    if (diagBusy) return; diagBusy = true;
    try {
      const r = await fetch('/api/viewport', { cache: 'no-store' });
      if (r.status === 404) failMsg = "Studio's server is older than this page. Restart Studio to load the Viewport.";
      else if (r.status === 401 || r.status === 403) failMsg = "Studio did not accept this browser's key. Open Studio's login link again (the file %USERPROFILE%\\.studio\\secrets\\studio-login-4321.url), then come back to the Viewport.";
      else if (!r.ok) failMsg = `Studio's server answered HTTP ${r.status} for the Viewport. ${why || ''}`.trim();
      else { const j = await r.json(); if ((j.api || 0) < NEEDS_API) failMsg = `Studio's server is older than this page (server API ${j.api || 'none'}, page needs ${NEEDS_API}). Restart Studio to load the Viewport.`; else failMsg = ''; }
    } catch (e) { failMsg = `Studio's server did not answer: ${e.message}. Is Studio running?`; }
    diagBusy = false; showFail();
  }
  function showFail() {
    const el = $('#vp-fail'); if (!el) return; let m = failMsg;
    if (!m && live && (live.api || 0) < NEEDS_API) m = `Studio's server is older than this page (server API ${live.api || 'none'}, page needs ${NEEDS_API}). Restart Studio to load the Viewport.`;
    if (!m && live && !live.up && !rp.on) { const h = (live.sources || {}).habanero; m = `habanero not reachable: ${h && h.error || 'no answer yet'}. Nothing below is current until it answers.`; }
    if (!m && live && live.up && !live.slots.length && !rp.on) m = 'habanero answered but reported no slots. Nothing below is real.';
    // a history recorder fault: in replay the scene has nothing true to show, so it covers the scene; live, the scene is still
    // real (it comes from habanero, not the recorder), so a line across the top of the scene says what is off
    if (!m && rp.on && rp.err) m = `The history recorder is not answering, so this replay cannot be shown. ${rp.err.replace(/^History is not available: /, '')}`;
    const hw = $('#vp-hwarn'); if (hw) { const t = !m && rp.err ? `History recorder fault: ${rp.err.replace(/^History is not available: /, '')} Live readings below are still real; replay and day totals are off.` : ''; hw.hidden = !t; hw.textContent = t; }
    el.hidden = !m; el.textContent = m; $('#vp-stage') && $('#vp-stage').classList.toggle('failed', !!m);
    const b = $('#vp-build'); if (b) b.textContent = `Page needs API ${NEEDS_API}. Server: ${live ? `API ${live.api || 'none'}, build ${live.build || 'unknown'}, up since ${new Date(live.started || 0).toLocaleTimeString()}` : 'not heard from yet'}.`;
  }
  function connect() {
    failMsg = ''; fetch('/api/viewport', { cache: 'no-store' }).then((r) => { if (!r.ok) diagnose(); }).catch((e) => diagnose(e.message));
    es = new EventSource('/api/viewport/stream');
    es.addEventListener('snap', (e) => { live = JSON.parse(e.data); failMsg = '';
      // the server restarted with new code (node --watch): reload the page so page and server match; the #viewport route is kept
      if (!loadedBuild) loadedBuild = live.build; else if (live.build && live.build !== loadedBuild) { location.reload(); return; } if (!rp.on) { snap = live; render(); } showFail(); });
    es.onerror = () => { if (live) { live.up = false; live.sources = { ...live.sources, studio: { ok: false, error: "the connection to Studio's server dropped" } }; failMsg = "The connection to Studio's server dropped. Numbers below are the last ones received; reconnecting."; showFail(); } else diagnose('The live stream did not start.'); };
  }

  // ---------------- text parts ----------------
  function render() {
    if (!root || !snap) return; const s = snap;
    const busy = s.slots.filter((x) => x.phase !== 'idle').length, peak = Math.max(0, ...s.slots.map((x) => x.fill));
    const share = s.totals.share, q = s.queue, pq = (q.pipeline || {}).pending || 0;
    const tile = (label, val, sub, cls = '') => `<div class="tile ${cls}"><span class="l">${label}</span><b>${val}</b><span class="s">${sub}</span></div>`;
    $('#vp-vitals').innerHTML =
      tile('Writing speed', `${s.tps.toFixed(0)}<small> tok/s</small>`, `reading ${n0(s.pps)} tok/s`, s.up ? '' : 'down') +
      tile('Slots busy', `${busy}<small> of ${s.nSlots}</small>`, busy === s.nSlots ? 'all in use' : busy ? 'room left' : 'idle', '') +
      tile('Context in use', `${(peak * 100).toFixed(0)}<small> %</small>`, `fullest slot, of ${ctxk(s.ctx)} tokens`) +
      (s.replay ? tile('Waiting', n0(q.deferred), 'at the model (the Factory queue is not kept in history)')
        : tile('Waiting', n0((q.deferred || 0) + pq), `${n0(q.deferred || 0)} at the model, ${n0(pq)} in the Factory queue`)) +
      (s.replay ? tile('Replay of', s.replayDay, `at ${new Date(s.t).toLocaleTimeString('en-US')}`) : tile('Local share today', share ? `${share.pct}<small> %</small>` : 'n/a', share ? `${kfmt(share.local)} local, ${kfmt(share.paid)} paid (Claude Code here)` : 'no tokens counted yet'));
    const fac0 = q.factory || {}, downSvc = (fac0.services || []).filter((x) => !x.up), nBad = (fac0.alerts || []).filter((a) => a.level === 'bad').length;
    setIf('#vp-src', (downSvc.length || nBad ? `<button type="button" class="chip bad" id="vp-gohealth" title="${esc(downSvc.map((x) => x.label + ': ' + x.down_means).join('\n'))}">${downSvc.length ? esc(downSvc.map((x) => x.label).join(', ')) + ' down' : ''}${downSvc.length && nBad ? ' &middot; ' : ''}${nBad ? nBad + ' bad alerts' : ''}</button>` : '') +
      Object.entries(s.sources).map(([k, v]) => `<span class="chip ${v.ok ? 'ok' : 'bad'}" title="${esc(v.ok ? 'reading ok' : v.error)}">${esc(k)}${v.ok ? '' : ' down'}</span>`).join(''));
    $('#vp-habh').innerHTML = `habanero <small>${esc(s.model || '')} &middot; ${s.nSlots} slots &middot; ${ctxk(s.ctx)} context each</small>`;
    $('#vp-live').textContent = s.up ? `${busy} of ${s.nSlots} slots busy, ${s.tps.toFixed(0)} tokens per second written.` : 'habanero is not answering.';

    // callers (who is asking now, and what they did today)
    const by = (s.totals.meter || {}).byCaller || {}, act = new Set(s.slots.filter((x) => x.caller).map((x) => kindOf(x.caller)));
    const pipe = q.pipeline || {}, fac = q.factory || {};
    const cn = (id, name, line, on) => `<div class="node ${on ? 'on' : ''}" data-node="${id}"><b>${name}</b><span>${line}</span></div>`;
    $('#vp-callers').innerHTML =
      cn('studio', 'Studio bots', `${n0(((by.studio || {}).requests) || 0)} ${s.replay ? 'requests so far this day' : 'named requests today'}`, act.has('studio')) +
      (s.replay ? cn('factory', 'Factory pipeline', `${n0((by.factory || {}).requests || 0)} requests so far this day`, act.has('factory')) : cn('factory', 'Factory pipeline', `${pipe.running ? pipe.running + ' jobs running' : 'quiet'}${pipe.stopped ? ', stopped' : ''} &middot; ${n0(pipe.done || 0)} done${fac.active ? ' &middot; ' + fac.active + ' stories' : ''}`, act.has('factory'))) +
      cn('other', 'Direct and manual', 'Claude Code and Kiro offload, or anything not named', act.has('other'));
    $('#vp-relay').innerHTML = cn('relay', 'Relay / OpenCode', 'Factory goes through the relay, Studio through OpenCode', busy > 0);

    // slots
    const host = $('#vp-slots'); if (host.children.length !== s.slots.length) host.innerHTML = s.slots.map((x) => `<article class="slot" data-slot="${x.id}" aria-label="Slot ${x.id}"></article>`).join('');
    for (const x of s.slots) {
      const a = $(`[data-slot="${x.id}"]`, host); const pw = Math.max(x.prompt ? 0.4 : 0, x.prompt / (x.ctx || 65536) * 100), gw = Math.max(x.decoded ? 0.4 : 0, x.decoded / (x.ctx || 65536) * 100);
      a.dataset.phase = x.phase;
      a.innerHTML = `<div class="bay" aria-hidden="true"></div><div class="sbody"><header><b>Slot ${x.id}</b><span class="ph">${PHASE[x.phase]}</span><span class="who" title="The model server does not say who asked. Likely = the only caller with fresh activity in its own records; it is checked when the request lands.">${x.phase === 'idle' ? '' : x.caller ? esc(x.caller) + (x.how === 'exact' ? '' : ' (likely)') + (x.vslot ? ' (slot not recorded)' : '') : x.how === 'several' ? 'several callers active' : 'caller known when it lands'}</span></header>
        <dl><div><dt>Read</dt><dd>${n0(x.prompt)}</dd></div><div><dt>Wrote</dt><dd>${n0(x.decoded)}${x.max ? `<small>/${kfmt(x.max)}</small>` : ''}</dd></div><div><dt>Speed</dt><dd>${x.phase === 'generating' ? (x.tps > 0 ? x.tps.toFixed(0) + '<small> tok/s</small>' : 'starting') : 'n/a'}</dd></div><div><dt>Context</dt><dd>${(x.fill * 100).toFixed(1)}<small> %</small></dd></div><div><dt>Age</dt><dd>${x.phase === 'idle' ? 'n/a' : x.ageS.toFixed(0) + '<small> s</small>'}</dd></div></dl></div>`;
    }
    // landed
    const rec = s.recent, cnt = (f) => rec.filter(f).length;
    const ln = (id, name, line) => `<div class="node" data-node="${id}"><b>${name}</b><span>${line}</span></div>`;
    $('#vp-land').innerHTML = ln('files', 'Factory files', `${cnt((r) => kindOf(r.caller) === 'factory')} of the last ${rec.length} &middot; out\\, checked by script only`) +
      ln('chat', 'Studio threads and replies', `${cnt((r) => kindOf(r.caller) === 'studio')} of the last ${rec.length}`) +
      ln('reply', 'Other replies', `${cnt((r) => kindOf(r.caller) === 'other')} of the last ${rec.length} &middot; caller not traced`) +
      `<div class="node judge"><b>Judged by a frontier model</b><span>no source records this yet</span></div>`;
    // totals
    const t = s.totals, o = t.observed, m = t.meter, tr = (a, b, c) => `<tr><th scope="row">${a}</th><td>${b}</td><td>${c}</td></tr>`;
    if (s.replay) setIf('#vp-totals', `<table class="vp-mini"><thead><tr><th></th><th>Read</th><th>Wrote</th></tr></thead><tbody>${tr('This day, up to this time', n0(t.uptoNow.prompt), n0(t.uptoNow.gen))}${Object.entries(t.uptoNow.byCaller).map(([c, v]) => tr(esc(c), n0(v.prompt), n0(v.gen))).join('')}</tbody></table><p class="vp-note">Summed from the recorded requests that had ended by this time. Range totals are in the replay panel.</p>`);
    else $('#vp-totals').innerHTML = `<table class="vp-mini"><thead><tr><th></th><th>Read</th><th>Wrote</th></tr></thead><tbody>
      ${tr('Seen today', n0(o.today.prompt), n0(o.today.gen))}${tr('Seen, all time', n0(o.all.prompt), n0(o.all.gen))}
      ${m ? tr('Meter today (named callers)', n0(m.today.prompt), n0(m.today.completion)) : tr('Meter', 'down', 'down')}
      ${tr('Server, since restart', n0(t.server.prompt), n0(t.server.gen))}
      ${tr('Paid today (Claude Code here)', n0(t.paid.input), n0(t.paid.output))}</tbody></table>
      <div class="share" role="img" aria-label="Local versus paid share today">${shareBar()}</div>
      <p class="vp-note">Seen = requests this viewport watched finish, kept since ${o.all.since ? clock(o.all.since) + ' ' + new Date(o.all.since).toLocaleDateString() : 'now'}. The meter only names callers that use port 8081; the rest is in the server line.</p>`;
    function shareBar() { const sh = t.share; if (!sh) return '<span class="vp-note">no local or paid tokens counted yet today</span>'; return `<i class="l" style="width:${sh.pct}%"></i><i class="p" style="width:${100 - sh.pct}%"></i><span>${sh.pct}% local &middot; ${(100 - sh.pct).toFixed(1)}% paid</span>`; }
    // recent
    $('#vp-recent tbody').innerHTML = rec.length ? rec.map((r) => `<tr><td>${clock(r.end)}</td><td>${r.slot}</td><td>${esc(r.caller || 'unknown')}${r.how === 'matched' ? '' : ''}</td><td class="num">${n0(r.prompt)}</td><td class="num">${n0(r.gen)}${r.cut ? ' <abbr title="Stopped at the length limit">cut</abbr>' : ''}</td><td class="num" title="${r.partial ? 'Already running when the viewport started watching: at least this long.' : ''}">${r.partial ? '&ge;' : ''}${r.secs}</td><td class="num">${r.ttft == null ? 'n/a' : r.ttft < 0.5 ? '&lt;0.5' : r.ttft}</td><td class="num">${r.tps == null ? 'n/a' : r.tps}</td><td>${esc(r.landed || 'not traced')}</td><td>${esc(r.judged || 'not judged')}</td></tr>`).join('')
      : `<tr><td colspan="10" class="vp-note">No request has finished since the viewport started watching. The first one lands here.</td></tr>`;
    // queue
    const next = (pipe.next || []).map((j) => `<li><span class="kind">${esc(j.kind)}</span> ${esc(j.name)}</li>`).join(''), runj = (pipe.runningJobs || []).map((j) => `<li class="run"><span class="kind">${esc(j.kind)}</span> ${esc(j.name)}</li>`).join('');
    $('#vp-queue').innerHTML = `<p><b>${n0(q.deferred || 0)}</b> waiting at the model &middot; <b>${n0(pipe.pending || 0)}</b> in the Factory queue &middot; ${n0(pipe.failed || 0)} failed</p><ul class="vp-list">${runj}${next}</ul>${pipe.pending > 6 ? `<p class="vp-note">and ${n0(pipe.pending - (pipe.next || []).length)} more</p>` : ''}`;
    // the house (from the old board's collector, board\status.json)
    const ago = (iso) => { if (!iso) return ''; const m = Math.round((Date.now() - Date.parse(iso)) / 60000); return m < 60 ? m + ' min' : m < 2880 ? Math.round(m / 60) + ' h' : Math.round(m / 1440) + ' d'; };
    if (s.replay) { const nk = '<p class="vp-note">Not kept in history. Switch to Live to see this.</p>'; setIf('#vp-svc', nk); setIf('#vp-alerts', nk); setIf('#vp-fac', nk); }
    else if (fac.services) {
      const stale = fac.ageS > 30 ? `<p class="vp-warn">The board collector last wrote ${ago(fac.at)} ago, so these may be old.</p>` : '';
      $('#vp-svc').innerHTML = `${stale}<p><b>${fac.inventory.up}</b> of ${fac.inventory.total} checks up</p><ul class="vp-list">${fac.services.map((x) => `<li class="${x.up ? 'up' : 'down'}" title="${esc(x.up ? '' : x.down_means)}"><span class="dot"></span>${esc(x.label)} <span class="kind">${x.up ? 'up' : 'down'}</span></li>`).join('')}</ul>`;
      const al = fac.alerts || [];
      setIf('#vp-alerts', al.length ? `<ul class="vp-list vp-al">${al.slice(0, showAll ? al.length : 8).map((a) => `<li class="${esc(a.level)}"><span class="kind">${esc(a.level)} &middot; ${ago(a.since)}</span> ${esc(a.text)}</li>`).join('')}</ul>${al.length > 8 ? `<button type="button" class="btn sm" id="vp-almore">${showAll ? 'Show fewer' : `Show all ${al.length}`}</button>` : ''}` : '<p class="vp-note">No alerts.</p>');
      $('#vp-fac').innerHTML = `<ul class="vp-list">${(fac.stories || []).map((x) => `<li class="${x.result === 'fail' ? 'down' : 'up'}"><span class="dot"></span>${esc(x.id)} <span class="kind">${esc(x.step)}${x.item ? ' ' + esc(x.item) : ''} &middot; ${esc(x.result || '')} &middot; ${ago(x.since)}</span></li>`).join('') || '<li>No stories.</li>'}</ul>
        <p class="vp-note">Machines online: ${(fac.machines || []).filter((m) => m.online).map((m) => esc(m.name)).join(', ') || 'none'}</p>
        <p class="vp-note">Offline: ${(fac.machines || []).filter((m) => !m.online).map((m) => esc(m.name) + (m.last_seen ? ' (seen ' + ago(m.last_seen) + ' ago)' : '')).join(', ') || 'none'}</p>`;
    }
    timeline(); layout(false);
    if (rec[0] && rec[0].end !== lastEnd) { if (lastEnd) packets.push({ slot: rec[0].slot, kind: kindOf(rec[0].caller), u: 0 }); lastEnd = rec[0].end; }
  }

  // ---------------- canvas: the scene ----------------
  // One capsule is one request. Real counts drive everything: capsules in the line are the Factory queue and the model's deferred
  // requests (capped at 14, the rest is a number), a capsule in a bay is a slot with a task, the vessel is that slot's context
  // (blue = prompt tokens, green = tokens written, full height = 64k), and tubes march at the measured rate.
  const COL = {}; let colT = 0, ents = new Map(), flash = {};
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  function colors(ts) { if (ts - colT < 1000 && COL.pr) return; colT = ts; for (const [k, v] of [['pr', '--vp-prompt'], ['gn', '--vp-gen'], ['fa', '--vp-factory'], ['st', '--vp-studio'], ['ot', '--vp-other'], ['wt', '--tx3'], ['ln', '--bd2'], ['bd', '--bd'], ['g1', '--vp-ground1'], ['g2', '--vp-ground2'], ['wa', '--warn'], ['bad', '--bad'], ['tx', '--tx']]) COL[k] = css(v); COL.sans = css('--sans'); }
  const KC = (k) => k === 'factory' ? COL.fa : k === 'studio' ? COL.st : COL.ot;
  const LAND = (k) => k === 'factory' ? 'files' : k === 'studio' ? 'chat' : 'reply';
  function layout(resize = true) {
    if (!root) return; const st = $('#vp-stage'); const r = st.getBoundingClientRect(); if (!r.width) return;
    if (resize || r.width !== W || r.height !== H) { W = r.width; H = r.height; dpr = Math.min(2, devicePixelRatio || 1); for (const c of [cv, cv2]) { c.width = W * dpr; c.height = H * dpr; c.style.width = W + 'px'; c.style.height = H + 'px'; } }
    const box = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { l: b.left - r.left, r: b.right - r.left, t: b.top - r.top, b: b.bottom - r.top, cx: (b.left + b.right) / 2 - r.left, cy: (b.top + b.bottom) / 2 - r.top }; };
    const pt = (el, side) => { const b = box(el); return b && { x: side === 'l' ? b.l : b.r, y: b.cy }; };
    anchors = { callers: {}, slots: {}, land: {}, landBox: {}, relay: { l: pt($('[data-node=relay]'), 'l'), r: pt($('[data-node=relay]'), 'r') } };
    for (const k of ['studio', 'factory', 'other']) anchors.callers[k] = pt($(`[data-node=${k}]`), 'r');
    anchors.relayBox = box($('[data-node=relay]'));
    for (const k of ['files', 'chat', 'reply']) { anchors.land[k] = pt($(`[data-node=${k}]`), 'l'); anchors.landBox[k] = box($(`[data-node=${k}]`)); }
    for (const a of $$('.slot')) { const v = box($('.bay', a)); anchors.slots[a.dataset.slot] = { l: pt(a, 'l'), r: pt(a, 'r'), v }; }
  }
  const bez = (a, b, u) => { const mx = (a.x + b.x) / 2, x = (1 - u) ** 3 * a.x + 3 * (1 - u) ** 2 * u * mx + 3 * (1 - u) * u * u * mx + u ** 3 * b.x, y = (1 - u) ** 3 * a.y + 3 * (1 - u) ** 2 * u * a.y + 3 * (1 - u) * u * u * b.y + u ** 3 * b.y; return [x, y]; };
  const ease = (u) => u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
  function tube(a, b, col, w, alpha, dash, off) {
    if (!a || !b) return; cx.beginPath(); const mx = (a.x + b.x) / 2; cx.moveTo(a.x, a.y); cx.bezierCurveTo(mx, a.y, mx, b.y, b.x, b.y); cx.lineCap = 'round';
    cx.setLineDash([]); cx.strokeStyle = COL.bd; cx.globalAlpha = 0.55; cx.lineWidth = w + 6; cx.stroke();
    cx.strokeStyle = COL.g2; cx.globalAlpha = 0.9; cx.lineWidth = w + 2; cx.stroke();
    if (dash) { cx.setLineDash([2, 12]); cx.lineDashOffset = -off; cx.strokeStyle = col; cx.globalAlpha = alpha; cx.lineWidth = Math.max(2, w - 2); cx.stroke(); cx.setLineDash([]); }
    cx.globalAlpha = 1;
  }
  function pill(x, y, col, s = 1, lift = 0) {
    cx.save(); cx.translate(x, y); cx.fillStyle = '#000'; cx.globalAlpha = 0.22; cx.beginPath(); cx.ellipse(2, 9 * s, 13 * s, 4 * s, 0, 0, 6.2832); cx.fill();
    cx.globalAlpha = 1; cx.translate(0, -lift); cx.fillStyle = col; cx.beginPath(); cx.roundRect(-12 * s, -6 * s, 24 * s, 13 * s, 6.5 * s); cx.fill();
    cx.fillStyle = '#fff'; cx.globalAlpha = 0.28; cx.beginPath(); cx.roundRect(-9 * s, -4.5 * s, 14 * s, 3.5 * s, 2 * s); cx.fill(); cx.restore(); cx.globalAlpha = 1;
  }
  function glassCap() {
    const full = snap.ctx || 65536, need = Math.max(0, ...snap.slots.filter((x) => x.phase !== 'idle').map((x) => (x.prompt || 0) + Math.max(x.decoded || 0, x.max || 0)));
    for (const c of [8192, 16384, 32768]) if (need <= c && c < full) return c; return full;
  }
  function vessel(v, x, ts) {   // the slot's context as a glass: bottom blue prompt, then green written, full height = 64k tokens
    // All glasses share one scale: the smallest of 8k/16k/32k/64k that holds every busy slot's prompt plus its write limit,
    // so a 3 % fill of 64k still shows. The top label always says the scale; the border colour still uses the real 64k fill.
    const w = 26, h = Math.max(46, v.b - v.t - 14), L = v.cx - w / 2, T = v.cy - h / 2, calm = reduce(), cap = glassCap();
    cx.save(); cx.beginPath(); cx.roundRect(L, T, w, h, 9); cx.fillStyle = COL.g2; cx.fill(); cx.clip();
    const hp = Math.min(1, (x.prompt || 0) / cap) * h, hg = Math.min(1, (x.decoded || 0) / cap) * h; const minPx = x.phase === 'idle' ? 0 : 3;
    const yP = T + h - Math.max(hp, x.prompt && x.phase !== 'idle' ? minPx : 0), yG = yP - Math.max(hg, x.decoded && x.phase !== 'idle' ? minPx : 0), wob = calm || x.phase === 'idle' ? 0 : Math.sin(ts / 260 + x.id) * 1.4;
    if (x.phase !== 'idle') { cx.fillStyle = COL.pr; cx.fillRect(L, yP, w, T + h - yP); cx.fillStyle = COL.gn; cx.beginPath(); cx.moveTo(L, yP); cx.lineTo(L, yG + wob); for (let i = 0; i <= w; i += 2) cx.lineTo(L + i, yG + wob + (calm ? 0 : Math.sin(i / 4 + ts / 200) * 1.2)); cx.lineTo(L + w, yP); cx.closePath(); cx.fill(); }
    // the dashed mark is how full the slot can get if the request writes all it may (prompt + max tokens)
    if (x.phase !== 'idle' && x.max) { const ry = T + h - Math.min(1, ((x.prompt || 0) + x.max) / cap) * h; cx.setLineDash([3, 3]); cx.strokeStyle = COL.tx; cx.globalAlpha = 0.55; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(L + 2, ry); cx.lineTo(L + w - 2, ry); cx.stroke(); cx.setLineDash([]); cx.globalAlpha = 1; }
    cx.restore(); cx.strokeStyle = x.fill > 0.8 ? COL.bad : x.fill > 0.5 ? COL.wa : COL.ln; cx.lineWidth = 1.5; cx.beginPath(); cx.roundRect(L, T, w, h, 9); cx.stroke();
    cx.fillStyle = COL.wt; cx.font = '10px ' + COL.sans; cx.textAlign = 'left'; cx.fillText(Math.round(cap / 1024) + 'k', L + w + 5, T + 8); cx.fillText('0', L + w + 5, T + h);
    cx.fillStyle = COL.wt; cx.globalAlpha = 0.5; for (const f of [0.25, 0.5, 0.75]) cx.fillRect(L + w - 4, T + h * (1 - f), 4, 1); cx.globalAlpha = 1;
  }
  function frame(ts) {
    raf = requestAnimationFrame(frame); if (!root || !cx) return;
    const dt = lastFrame ? Math.min(0.1, (ts - lastFrame) / 1000) : 0.016; lastFrame = ts;
    fps.n++; if (ts - fps.t > 1000) { fps.v = fps.n; fps.n = 0; fps.t = ts; const e = $('#vp-fps'); if (e) e.textContent = `${fps.v} fps`; }
    if (rp.on) rpTick(dt, ts);
    if (!anchors || !snap) return; colors(ts);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H); const calm = reduce(), R = anchors.relay; if (!R.l) return;
    const gg = cx.createLinearGradient(0, 0, 0, H); gg.addColorStop(0, COL.g1); gg.addColorStop(1, COL.g2); cx.fillStyle = gg; cx.beginPath(); cx.roundRect(0, 0, W, H, 14); cx.fill();
    // entities follow the real tasks: a new task id is a new capsule that travels from the head of the line to its bay
    const live = new Set();
    for (const x of snap.slots) {
      if (x.phase === 'idle') continue; const key = x.id + ':' + x.task; live.add(key); const k = kindOf(x.caller);
      if (!ents.has(key)) ents.set(key, { slot: x.id, kind: k, u: calm || x.ageS > 3 ? 1 : 0 });
      const e = ents.get(key); e.kind = k; e.x = x;
    }
    for (const [, e] of ents) if (!live.has(e.slot + ':' + (e.x && e.x.task)) && !e.out) { e.out = true; e.u = 0; }
    const nIn = Math.max(1, snap.slots.filter((x) => x.phase === 'prompt').length);
    // tubes: the march speed follows the real rate
    for (const x of snap.slots) {
      const A = anchors.slots[x.id]; if (!A) continue; const k = kindOf(x.caller), from = anchors.callers[k] || anchors.callers.other, to = anchors.land[LAND(k)], on = x.phase !== 'idle';
      const inRate = x.phase === 'prompt' ? Math.max(8, snap.pps / DOT_PROMPT / nIn) : 0, outRate = x.phase === 'generating' ? x.tps / DOT_GEN : 0;
      if (!calm) { carry[x.id + 'o'] = (carry[x.id + 'o'] || 0) + (inRate * 6 + (on ? 6 : 0)) * dt; carry[x.id + 'p'] = (carry[x.id + 'p'] || 0) + outRate * 4 * dt; }
      tube(from, R.l, KC(k), 6, on ? 0.55 : 0, on, carry[x.id + 'o'] || 0);
      tube(R.r, A.l, COL.pr, 6, x.phase === 'prompt' ? 0.95 : 0.35, on, carry[x.id + 'o'] || 0);
      tube(A.r, to, COL.gn, 6, outRate ? 0.95 : 0, outRate > 0, carry[x.id + 'p'] || 0);
      if (calm) continue;
      carry[x.id + 'd'] = (carry[x.id + 'd'] || 0) + outRate * dt; carry[x.id + 'e'] = (carry[x.id + 'e'] || 0) + inRate * dt;
      while (carry[x.id + 'd'] >= 1 && particles.length < 300) { carry[x.id + 'd']--; particles.push({ a: A.r, b: to, u: Math.random() * 0.05, col: COL.gn, sp: 0.6 + Math.random() * 0.25 }); }
      while (carry[x.id + 'e'] >= 1 && particles.length < 300) { carry[x.id + 'e']--; particles.push({ a: R.r, b: A.l, u: 0, col: COL.pr, sp: 0.8 }); }
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]; p.u += dt * p.sp; if (p.u >= 1) { particles.splice(i, 1); continue; }
      const [x, y] = bez(p.a, p.b, p.u); cx.fillStyle = p.col; cx.globalAlpha = 0.2; cx.beginPath(); cx.arc(x, y, 6, 0, 6.2832); cx.fill(); cx.globalAlpha = 1; cx.beginPath(); cx.arc(x, y, 2.6, 0, 6.2832); cx.fill();
    }
    // the line: real waiting work (Factory queue plus the model's deferred), at most 14 capsules, the rest is a number
    const qf = ((snap.queue.pipeline || {}).pending || 0), qd = snap.queue.deferred || 0, q = qf + qd, nq = Math.min(14, q);
    // the waiting room sits under the route card: rows of 5, the head of the line nearest the card
    const RB = anchors.relayBox || { l: R.l.x, r: R.r.x, b: R.l.y + 40 }, colW = (RB.r - RB.l) / 5, qy0 = RB.b + 46;
    const seat = (i) => ({ x: RB.l + colW * (i % 5 + 0.5), y: qy0 + Math.floor(i / 5) * 22 });
    cx.fillStyle = COL.wt; cx.font = '600 11px ' + COL.sans; cx.textAlign = 'left';
    cx.fillText(q ? `${n0(q)} waiting` + (q > nq ? ` (${nq} shown)` : '') : 'no one waiting', RB.l, RB.b + 24);
    for (let i = 0; i < nq; i++) { const s = seat(i), bob = calm ? 0 : Math.sin(ts / 500 + i * 0.9) * 1.5; pill(s.x, s.y + bob, i < qd ? COL.ot : COL.fa, 0.62); }
    const from = seat(0);
    // capsules, glasses and landing glows go on the top layer, so a request visibly passes over the cards
    const base = cx; cx = cx2; cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
    for (const [key, e] of ents) {
      const A = anchors.slots[e.slot]; if (!A) continue; const col = KC(e.kind), v = A.v || { cx: A.l.x + 40, cy: A.l.y };
      if (e.out) {
        if (e.u === 0 && e.x) { const rec = snap.recent.find((r) => r.slot === e.slot && r.task === e.x.task); if (rec && rec.caller) e.kind = kindOf(rec.caller); }
        e.u = calm ? 1 : Math.min(1, e.u + dt / 1.3); const to = anchors.land[LAND(e.kind)];
        if (to) { const [px, py] = bez({ x: v.cx, y: v.cy }, to, ease(e.u)); pill(px, py, col, 0.9, Math.sin(e.u * Math.PI) * 10); }
        if (e.u >= 1) { flash[e.kind] = 1; ents.delete(key); }
        continue;
      }
      if (e.u < 1) { e.u = Math.min(1, e.u + dt / 1.5); const [px, py] = e.u < 0.5 ? bez(from, R.r, ease(e.u * 2)) : bez(R.r, { x: v.cx, y: v.cy }, ease(e.u * 2 - 1)); pill(px, py, col, 0.9, Math.sin(e.u * Math.PI) * 8); }
      else pill(v.cx, v.t - 2, col, 0.7, calm ? 0 : Math.sin(ts / 400 + e.slot) * 1.5);
    }
    for (const x of snap.slots) { const A = anchors.slots[x.id]; if (A && A.v) vessel(A.v, x, ts); }
    for (const k of Object.keys(flash)) { if (flash[k] > 0) { const b = anchors.landBox[LAND(k)]; if (b) { cx.strokeStyle = COL.gn; cx.globalAlpha = flash[k]; cx.lineWidth = 2; cx.beginPath(); cx.roundRect(b.l - 2, b.t - 2, b.r - b.l + 4, b.b - b.t + 4, 10); cx.stroke(); cx.globalAlpha = 1; } } flash[k] = calm ? 0 : flash[k] - dt * 0.8; }
    cx = base;
    const cap = $('#vp-cap'); if (cap) { const s = sentence(); if (cap.textContent !== s) cap.textContent = s; }
  }
  function sentence() {
    if (snap.note) return snap.note;
    if (!snap.up) return 'habanero is not answering.';
    const w = snap.slots.filter((x) => x.phase === 'generating'), r = snap.slots.filter((x) => x.phase === 'prompt'), q = ((snap.queue.pipeline || {}).pending || 0) + (snap.queue.deferred || 0);
    if (!w.length && !r.length) return q ? `habanero is idle with ${n0(q)} jobs waiting. Nothing is feeding it.` : 'habanero is idle. Nothing is waiting.';
    const parts = []; if (w.length) parts.push(`${w.length} writing at ${snap.tps.toFixed(0)} tokens a second in all`); if (r.length) parts.push(`${r.length} reading a prompt of ${n0(Math.max(...r.map((x) => x.prompt)))} tokens`);
    return parts.join(', ') + (w.length + r.length === snap.nSlots ? '. Every slot is taken' : '') + (q ? `, and ${n0(q)} wait in line.` : '.');
  }

  // ---------------- timeline ----------------
  function timeline() {
    const c = $('#vp-tl'); if (!c || !snap) return; const w = c.clientWidth, h = c.clientHeight; if (!w) return; const d = Math.min(2, devicePixelRatio || 1);
    if (c.width !== w * d) { c.width = w * d; c.height = h * d; } const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    const hist = snap.hist; if (!hist.length) return; const n = 240, cell = w / n, nS = snap.nSlots || 4, laneH = 10, top = h - nS * (laneH + 3) - 4;
    const max = Math.max(60, ...hist.map((x) => x.tps)) * 1.1; const cGn = css('--vp-gen'), cPr = css('--vp-prompt'), cBd = css('--bd');
    g.strokeStyle = cBd; g.lineWidth = 1; g.beginPath(); g.moveTo(0, top + 0.5); g.lineTo(w, top + 0.5); g.stroke();
    g.fillStyle = css('--tx3'); g.font = '11px ' + css('--sans'); g.fillText(Math.round(max) + ' tok/s', 4, 12);
    g.beginPath(); hist.forEach((x, i) => { const px = w - (hist.length - i) * cell, py = top - (x.tps / max) * (top - 16); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.lineTo(w, top); g.lineTo(w - hist.length * cell, top); g.closePath();
    g.globalAlpha = 0.25; g.fillStyle = cGn; g.fill(); g.globalAlpha = 1; g.strokeStyle = cGn; g.lineWidth = 1.5; g.beginPath(); hist.forEach((x, i) => { const px = w - (hist.length - i) * cell, py = top - (x.tps / max) * (top - 16); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke();
    hist.forEach((x, i) => { const px = w - (hist.length - i) * cell; for (let s = 0; s < nS; s++) { const ch = (x.ph || '')[s]; if (!ch || ch === 'i') continue; g.fillStyle = ch === 'p' ? cPr : cGn; g.fillRect(px, top + 4 + s * (laneH + 3), Math.ceil(cell) + 0.5, laneH); } });
  }
  // ---------------- replay ----------------
  // History comes from Studio's server (/api/viewport/history/*), which reads the recorder. The same scene draws a recorded
  // moment: replay builds a snapshot shaped like the live one from the recorded requests (slot, start, first token, end,
  // tokens) and hands it to the same render and canvas code. Dots run at the recorded rate in recorded seconds; at 10x, 60x
  // and 600x the clock moves faster and the dots do not (they would be a blur).
  const SPEEDS = [1, 10, 60, 600], NS = 4;
  const rp = { on: false, playing: false, speed: 1, day: null, t: 0, data: null, days: null, range: 'day', cf: '00:00:00', ct: '23:59:59', err: '', tot: null, lastRender: 0, hist: [], timer: 0, totTimer: 0, totKey: '', loading: 0 };
  const pad = (n) => String(n).padStart(2, '0');
  const dayStr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const dayStart = (d) => { const [y, m, dd] = d.split('-').map(Number); return new Date(y, m - 1, dd).getTime() / 1000; };
  const hmsV = (t) => { const d = new Date(t * 1000); return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };
  const hmsOf = (v) => { const [h, m, s] = String(v).split(':').map(Number); return (h || 0) * 3600 + (m || 0) * 60 + (s || 0); };
  const CN = (c) => c === 'factory' ? 'Factory pipeline' : c === 'studio' ? 'Studio bot' : c === 'direct' || !c ? 'direct (not via 8081)' : 'meter: ' + c;
  const dayCap = () => Math.min(dayStart(rp.day) + 86400, Date.now() / 1000);
  async function hget(p) {
    let r; try { r = await fetch(p, { cache: 'no-store' }); } catch (e) { throw new Error(`Studio's server did not answer: ${e.message}`); }
    if (r.status === 404) throw new Error("Studio's server is older than this page. Restart Studio to load the Viewport history.");
    if (r.status === 401 || r.status === 403) throw new Error("Studio did not accept this browser's key. Open Studio's login link again.");
    let j = null; try { j = await r.json(); } catch {}
    if (!r.ok) throw new Error((j && j.error) || `Studio's server answered HTTP ${r.status}`);
    return j;
  }
  function prep(d) {   // order the requests, give each a lane; a request with no recorded slot (backfill) gets a lane that is free, marked as such
    const reqs = d.requests.slice().sort((a, b) => a.t0 - b.t0), lanes = new Array(NS).fill(0); let maxDur = 0;
    for (const r of reqs) {
      maxDur = Math.max(maxDur, r.t1 - r.t0);
      if (r.slot != null && r.slot < NS) { r._lane = r.slot; lanes[r.slot] = Math.max(lanes[r.slot], r.t1); }
      else { const k = lanes.findIndex((e) => e <= r.t0); r._lane = k; r._v = true; if (k >= 0) lanes[k] = r.t1; }
    }
    d._reqs = reqs; d._maxDur = maxDur; return d;
  }
  function activeAt(t) {
    const R = rp.data._reqs; let lo = 0, hi = R.length; const from = t - rp.data._maxDur - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (R[m].t0 < from) lo = m + 1; else hi = m; }
    const out = []; for (let i = lo; i < R.length && R[i].t0 <= t; i++) if (R[i].t1 > t) out.push(R[i]); return out;
  }
  function covered(t) { const c = rp.data.coverage; if (!c.from || t < c.from - 5 || t > c.to + 5) return false; return !c.gaps.some((g) => t > g[0] && t < g[1]); }
  function slotAt(id, act, t) {
    const r = act.find((x) => x._lane === id);
    if (!r) return { id, phase: 'idle', task: null, prompt: 0, processed: 0, decoded: 0, max: null, ctx: 65536, fill: 0, tps: 0, ageS: 0, caller: null, how: null };
    const tf = r.tf && r.tf > r.t0 && r.tf < r.t1 ? r.tf : null, gen = tf && t >= tf ? Math.round(r.gen * (t - tf) / (r.t1 - tf)) : !tf ? Math.round(r.gen * (t - r.t0) / Math.max(0.1, r.t1 - r.t0)) : 0;
    const phase = tf && t < tf ? 'prompt' : 'generating', ctx = (live && live.ctx) || 65536;
    return { id, phase, task: r.id, prompt: r.prompt, processed: phase === 'prompt' ? Math.round(r.prompt * (t - r.t0) / (tf - r.t0)) : r.prompt, decoded: gen, max: null, ctx,
      fill: (r.prompt + gen) / ctx, tps: phase === 'generating' ? Math.round(r.gen / Math.max(0.1, r.t1 - (tf || r.t0)) * 10) / 10 : 0, ageS: Math.round((t - r.t0) * 10) / 10,
      caller: CN(r.caller), how: 'exact', vslot: !!r._v };
  }
  function queueAt(t) {
    const S = rp.data.samples; let lo = 0, hi = S.length; while (lo < hi) { const m = (lo + hi) >> 1; if (S[m][0] < t) lo = m + 1; else hi = m; }
    const s = S[Math.min(lo, S.length - 1)]; return s && Math.abs(s[0] - t) < 30 ? s[2] : null;
  }
  function buildHist(t) {
    const out = []; for (let i = 0; i < 240; i++) { const tt = t - (239 - i) * 0.5, act = activeAt(tt); let tps = 0, ph = '';
      for (let id = 0; id < NS; id++) { const x = slotAt(id, act, tt); tps += x.phase === 'generating' ? x.tps : 0; ph += x.phase === 'idle' ? 'i' : x.phase === 'prompt' ? 'p' : 'g'; } out.push({ t: tt * 1000, tps: Math.round(tps * 10) / 10, ph }); }
    return out;
  }
  function buildSnap(t) {
    const D = rp.data, act = activeAt(t), slots = []; for (let id = 0; id < NS; id++) slots.push(slotAt(id, act, t));
    let pps = 0; for (const x of slots) if (x.phase === 'prompt') { const r = act.find((q) => q._lane === x.id); pps += r.prompt / Math.max(0.1, r.tf - r.t0); }
    const done = D._reqs.filter((r) => r.t1 <= t), upto = { requests: 0, prompt: 0, gen: 0, byCaller: {} };
    for (const r of done) { const c = r.caller || 'unknown', b = upto.byCaller[c] || (upto.byCaller[c] = { requests: 0, prompt: 0, gen: 0 }); upto.requests++; upto.prompt += r.prompt; upto.gen += r.gen; b.requests++; b.prompt += r.prompt; b.gen += r.gen; }
    const recent = done.sort((a, b) => b.t1 - a.t1).slice(0, 30).map((r) => ({ end: new Date(r.t1 * 1000).toISOString(), slot: r.slot == null ? '-' : r.slot, task: r.id, prompt: r.prompt, gen: r.gen, secs: Math.round((r.t1 - r.t0) * 10) / 10,
      ttft: r.tf ? Math.round((r.tf - r.t0) * 10) / 10 : null, tps: r.tps != null ? r.tps : r.tf && r.t1 - r.tf > 1 ? Math.round(r.gen / (r.t1 - r.tf) * 10) / 10 : null, caller: CN(r.caller), how: 'matched',
      landed: r.landed || 'not traced', judged: r.judged || null, partial: !!r.partial, cut: null }));
    const cov = covered(t), anyAct = act.length;
    return { replay: true, replayDay: rp.day, api: NEEDS_API, up: true, model: live && live.model || 'habanero', nSlots: NS, ctx: (live && live.ctx) || 65536, t: t * 1000,
      note: !cov ? (act.length || D.coverage.backfilled ? 'The recorder was not watching at this time. Only requests from the Factory and Studio logs were kept, so slots are placed from their start and end times.' : 'The recorder was not watching at this time and nothing was kept.') : '',
      tps: Math.round(slots.reduce((a, x) => a + (x.phase === 'generating' ? x.tps : 0), 0) * 10) / 10, pps: Math.round(pps), slots, hist: rp.hist, recent,
      queue: { deferred: queueAt(t), processing: null, pipeline: null, factory: null },
      totals: { server: {}, observed: { today: {}, all: {} }, meter: { byCaller: upto.byCaller }, paid: {}, share: null, uptoNow: upto }, sources: { history: { ok: true } } };
  }
  async function rpLoad(day, quiet) {
    rp.loading++; try { const d = await hget('/api/viewport/history/day?day=' + day); rp.data = prep(d); rp.err = ''; if (day !== rp.day) rp.day = day; }
    catch (e) { rp.err = e.message; rp.data = rp.data && rp.data.day === day ? rp.data : null; }
    rp.loading--; rpUi(true); return !!rp.data;
  }
  function clearAnims() { ents.clear(); particles = []; packets = []; flash = {}; carry = {}; lastEnd = ''; }
  async function rpGo(t, day) {
    day = day || rp.day || dayStr(); if (!rp.data || rp.data.day !== day) { rp.day = day; if (!(await rpLoad(day))) { rpUi(true); return; } }
    rp.day = day; rp.on = true; rp.t = Math.max(dayStart(day), Math.min(t, dayCap())); rp.hist = buildHist(rp.t); clearAnims(); snap = buildSnap(rp.t); snap.hist = rp.hist; render(); showFail(); rpUi(true); rpTotals();
  }
  function rpLive() { rp.on = false; rp.playing = false; clearAnims(); snap = live; if (snap) render(); showFail(); rpUi(true); rpTotals(); }
  function rpTick(dt, ts) {
    if (!rp.data) return;
    const real = Math.min(2, (ts - (rp.pts || ts)) / 1000); rp.pts = ts;   // wall-clock time, not the animation step: a slow frame must not slow the replay clock
    if (rp.playing) { rp.t += real * rp.speed; const cap = dayCap(); if (rp.t >= cap) { rp.t = cap; rp.playing = false; } }
    const slow = ts - rp.lastRender > 250; if (slow) { rp.hist = buildHist(rp.t); }
    snap = buildSnap(rp.t); snap.hist = rp.hist;
    if (slow) { rp.lastRender = ts; render(); rpUi(); if (rp.playing && rp.range === 'hour') rpTotals(); }
  }
  const rpRange = () => {
    const d = rp.day || dayStr(), a = dayStart(d), ref = rp.on ? rp.t : Date.now() / 1000;
    if (rp.range === 'hour') return [ref - 3600, ref + 0.001, 'Last hour' + (rp.on ? ' before the cursor' : '')];
    if (rp.range === 'custom') return [a + hmsOf(rp.cf), a + hmsOf(rp.ct) + 1, `${rp.cf} to ${rp.ct}`];
    return [a, a + 86400, d === dayStr() ? 'Today' : d];
  };
  function rpTotals() { clearTimeout(rp.totTimer); rp.totTimer = setTimeout(async () => {
    if (!rp.data) return; const [from, to, label] = rpRange(), key = [rp.day, from.toFixed(1), to.toFixed(1)].join('|');
    try { const r = await hget(`/api/viewport/history/totals?day=${rp.day}&from=${from}&to=${to}`);
      // the same sum, done again here from the requests on screen: the two must agree to the token
      let n = 0, p = 0, g = 0; for (const q of rp.data.requests) if (q.t1 >= from && q.t1 < to) { n++; p += q.prompt; g += q.gen; }
      const ok = n === r.requests && p === r.prompt && g === r.gen;
      // a request can land between the two reads (the page's copy of the day is up to 10 s old): reload once and compare again before calling it a failure
      if (!ok && (rp.retries || 0) < 2) { rp.retries = (rp.retries || 0) + 1; await rpLoad(rp.day); return rpTotals(); }
      rp.retries = 0;
      rp.tot = { ...r, label, check: { n, p, g, ok } }; rp.totKey = key; } catch (e) { rp.tot = { error: e.message + ' Trying again in 3 s (Studio may be restarting).' }; clearTimeout(rp.retryTimer); rp.retryTimer = setTimeout(rpTotals, 3000); }
    rpTot(); }, 150); }
  function rpTot() {
    const el = $('#rp-tot'); if (!el) return; const t = rp.tot; if (!t) { el.innerHTML = ''; return; } if (t.error) { el.innerHTML = `<p class="vp-warn">Range totals failed: ${esc(t.error)}</p>`; return; }
    const rows = Object.entries(t.byCaller).sort((a, b) => b[1].gen - a[1].gen).map(([c, v]) => `<tr><th scope="row">${esc(CN(c))}</th><td>${n0(v.requests)}</td><td>${n0(v.prompt)}</td><td>${n0(v.gen)}</td></tr>`).join('');
    const cov = t.coverage || {}, wrote = t.server && t.server.samples > 1 ? t.server.gen : null;
    el.innerHTML = `<table class="vp-mini"><caption>${esc(t.label)}: ${new Date(t.from * 1000).toLocaleTimeString('en-US')} to ${new Date(Math.min(t.to, Date.now() / 1000) * 1000).toLocaleTimeString('en-US')}</caption><thead><tr><th>Caller</th><th>Requests</th><th>Read</th><th>Wrote</th></tr></thead><tbody>${rows}
      <tr class="tot"><th scope="row">All</th><td>${n0(t.requests)}</td><td>${n0(t.prompt)}</td><td>${n0(t.gen)}</td></tr></tbody></table>
      <p class="vp-note">${t.check.ok ? 'Check passed: summed again from the recorded requests on this page, the same ' + n0(t.requests) + ' requests, ' + n0(t.prompt) + ' read, ' + n0(t.gen) + ' written.' : `<b class="vp-bad">Check failed: this page sums ${n0(t.check.n)} requests, ${n0(t.check.p)} read, ${n0(t.check.g)} written.</b>`}
      A request counts in the range its end falls in.${t.backfilled ? ` ${n0(t.backfilled)} of these came from the Factory and Studio logs (backfill, before the recorder ran).` : ''}${wrote != null ? ` For the part of this range the recorder was watching, the model server's own counter moved ${n0(wrote)} written tokens and the records for that same part add up to ${n0(t.server.recorded)}. The counter only moves when a request ends, so the two differ by the requests that straddle the edges.` : ''}</p>`;
  }
  function rpUi(force) {
    const el = $('#vp-rp'); if (!el) return;
    if (!el.dataset.built) { rpBuild(el); }
    const q = (s) => $(s, el), live0 = !rp.on, cap = rp.day ? dayCap() : Date.now() / 1000, a = rp.day ? dayStart(rp.day) : 0;
    q('#rp-live').setAttribute('aria-pressed', String(live0)); q('#rp-live').classList.toggle('on', live0);
    q('#rp-play').textContent = rp.playing ? 'Pause' : 'Play'; q('#rp-play').setAttribute('aria-pressed', String(rp.playing));
    for (const b of $$('[data-sp]', el)) b.setAttribute('aria-pressed', String(Number(b.dataset.sp) === rp.speed));
    q('#rp-clock').textContent = rp.on ? `Replay ${new Date(rp.t * 1000).toLocaleTimeString('en-US')} on ${rp.day}` : 'Live';
    const sc = q('#rp-scrub'); if (rp.day) { sc.max = String(Math.round(cap - a)); if (rp.on && document.activeElement !== sc) sc.value = String(Math.round(rp.t - a)); } sc.disabled = !rp.day || !rp.data;
    const ti = q('#rp-time'); if (rp.on && document.activeElement !== ti) ti.value = hmsV(rp.t);
    const msg = q('#rp-msg'); msg.textContent = rp.err; msg.hidden = !rp.err;
    if (force || !rp.on || ts0 % 2 === 0) rpTimeline();
    ts0++;
  }
  let ts0 = 0;
  function rpBuild(el) {
    el.dataset.built = '1';
    el.innerHTML = `<h2>Replay the day</h2><div class="rp-bar"><button type="button" class="btn" id="rp-live" aria-pressed="true">Live</button><button type="button" class="btn" id="rp-play" aria-pressed="false">Play</button>
      <span class="rp-sp" role="group" aria-label="Replay speed">${SPEEDS.map((s) => `<button type="button" class="btn sm" data-sp="${s}" aria-pressed="${s === 1}">${s}x</button>`).join('')}</span>
      <label>Day <select id="rp-day"></select></label><label>Jump to <input type="time" step="1" id="rp-time"></label><b id="rp-clock" aria-live="off"></b></div>
      <input type="range" id="rp-scrub" min="0" max="86400" step="1" value="0" aria-label="Time of day: drag to replay that moment" disabled>
      <canvas id="rp-tl" class="vp-tl rp-tl" aria-label="The day: tokens written per minute, stacked by caller. Click to jump to a time."></canvas>
      <div class="rp-key" id="rp-key"></div>
      <p class="vp-warn" id="rp-msg" role="alert" hidden></p>
      <div class="rp-range"><span id="rp-rb" role="group" aria-label="Totals range"><button type="button" class="btn sm" data-rg="day" aria-pressed="true">Whole day</button><button type="button" class="btn sm" data-rg="hour" aria-pressed="false">Last hour</button><button type="button" class="btn sm" data-rg="custom" aria-pressed="false">Custom</button></span>
      <label class="rp-c" hidden>From <input type="time" step="1" id="rp-cf" value="00:00:00"></label><label class="rp-c" hidden>to <input type="time" step="1" id="rp-ct" value="23:59:59"></label></div><div id="rp-tot"></div>`;
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (b) {
        if (b.id === 'rp-live') return rpLive();
        if (b.id === 'rp-play') { if (rp.playing) { rp.playing = false; return rpUi(true); }
          const go = () => { if (rp.t >= dayCap() - 1) rp.t = dayStart(rp.day); rp.playing = true; rpUi(true); };
          if (!rp.on) { const d = rp.day || dayStr(), c = rp.data && rp.data.coverage.from; return rpGo(d === dayStr() && !(c && Date.now() / 1000 - c < 600) ? Date.now() / 1000 - 600 : c || dayStart(d), d).then(go); } return go(); }
        if (b.dataset.sp) { rp.speed = Number(b.dataset.sp); return rpUi(true); }
        if (b.dataset.rg) { rp.range = b.dataset.rg; for (const x of $$('[data-rg]', el)) x.setAttribute('aria-pressed', String(x === b)); for (const c of $$('.rp-c', el)) c.hidden = rp.range !== 'custom'; return rpTotals(); } }
      const cv = e.target.closest('#rp-tl'); if (cv && rp.day) { const r = cv.getBoundingClientRect(), a = dayStart(rp.day); rpGo(a + Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * 86400); }
    });
    el.addEventListener('input', (e) => { if (e.target.id === 'rp-scrub') rpGo(dayStart(rp.day || dayStr()) + Number(e.target.value)); });
    el.addEventListener('change', async (e) => {
      if (e.target.id === 'rp-time' && e.target.value) rpGo(dayStart(rp.day || dayStr()) + hmsOf(e.target.value));
      if (e.target.id === 'rp-day') { const d = e.target.value; rp.day = d; rp.data = null; if (await rpLoad(d)) rpGo(d === dayStr() ? Date.now() / 1000 - 600 : (rp.data.coverage.from || dayStart(d) + 3600), d); }
      if (e.target.id === 'rp-cf') { rp.cf = e.target.value || '00:00:00'; rpTotals(); } if (e.target.id === 'rp-ct') { rp.ct = e.target.value || '23:59:59'; rpTotals(); } });
    $('#rp-key', el).innerHTML = [['factory', 'Factory'], ['studio', 'Studio'], ['named', 'Other via 8081'], ['direct', 'Direct (not via 8081)']].map(([k, n]) => `<span><i class="k ${k}"></i>${n}</span>`).join('') + '<span><i class="k nr"></i>not recorded (backfill only)</span>';
  }
  const KIND = (c) => c === 'factory' ? 'factory' : c === 'studio' ? 'studio' : c === 'direct' || c === 'unknown' ? 'direct' : 'named';
  function rpTimeline() {
    const c = $('#rp-tl'); if (!c) return; const w = c.clientWidth, h = c.clientHeight; if (!w) return; const d = Math.min(2, devicePixelRatio || 1);
    if (c.width !== w * d || c.height !== h * d) { c.width = w * d; c.height = h * d; } const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    if (!COL.pr) colors(performance.now()); const D = rp.data; g.font = '11px ' + COL.sans; g.fillStyle = COL.wt;
    if (!D) { g.fillText(rp.err ? 'History is not available: ' + rp.err : 'Loading the day...', 8, 20); return; }
    const a = dayStart(D.day), top = 14, base = h - 20, per = w / 1440, max = Math.max(500, ...D.minutes.map((m) => Object.values(m || {}).reduce((x, y) => x + y, 0))) * 1.1;
    const col = { factory: COL.fa, studio: COL.st, named: COL.pr, direct: COL.ot };
    // not-recorded stretches (before the recorder started, and gaps): shaded
    const cv = D.coverage, shade = (x0, x1) => { g.fillStyle = COL.bd; g.globalAlpha = 0.45; g.fillRect(x0, top, Math.max(0, x1 - x0), base - top); g.globalAlpha = 1; };
    const X = (t) => (t - a) / 86400 * w;
    if (!cv.from) shade(0, X(Math.min(dayCap(), a + 86400))); else { shade(0, X(cv.from)); for (const gp of cv.gaps) shade(X(gp[0]), X(gp[1])); }
    D.minutes.forEach((m, i) => { if (!m) return; let y = base; for (const k of ['factory', 'studio', 'named', 'direct']) { let v = 0; for (const [cn, n] of Object.entries(m)) if (KIND(cn) === k) v += n; if (!v) continue; const hh = v / max * (base - top); g.fillStyle = col[k]; g.fillRect(i * per, y - hh, Math.max(1, per), hh); y -= hh; } });
    g.strokeStyle = COL.bd; g.lineWidth = 1; g.beginPath(); g.moveTo(0, base + 0.5); g.lineTo(w, base + 0.5); g.stroke(); g.fillStyle = COL.wt;
    for (let hr = 0; hr <= 24; hr += 3) { const x = hr / 24 * w; g.textAlign = hr === 0 ? 'left' : hr === 24 ? 'right' : 'center'; g.fillText(hr === 24 ? '24:00' : pad(hr) + ':00', hr === 0 ? 2 : hr === 24 ? w - 2 : x, h - 5); }
    g.textAlign = 'left'; g.fillText(Math.round(max).toLocaleString('en-US') + ' tokens written per minute', 4, 11);
    if (rp.range !== 'day') { const [f, t] = rpRange(); g.fillStyle = COL.tx; g.globalAlpha = 0.12; g.fillRect(X(f), top, Math.max(2, X(t) - X(f)), base - top); g.globalAlpha = 1; }
    const cur = rp.on ? rp.t : Date.now() / 1000; if (cur >= a && cur <= a + 86400) { g.strokeStyle = rp.on ? COL.tx : COL.gn; g.lineWidth = 2; g.beginPath(); g.moveTo(X(cur), top - 4); g.lineTo(X(cur), base); g.stroke(); }
  }
  async function rpInit() {
    rp.day = rp.day || dayStr(); rpUi(true);
    try { const j = await hget('/api/viewport/history/days'); rp.days = j; rp.err = ''; const sel = $('#rp-day'); if (sel) { const ds = [...new Set([...(j.days || []), j.today])].sort().reverse(); sel.innerHTML = ds.map((d) => `<option ${d === rp.day ? 'selected' : ''}>${d}</option>`).join(''); } } catch (e) { rp.err = 'History is not available: ' + e.message; }
    await rpLoad(rp.day); rpTotals();
    rp.timer = setInterval(async () => { if (document.hidden) return; if (rp.day === dayStr()) { await rpLoad(rp.day); rpTotals(); } }, 10000);
  }
  function rpStop() { clearInterval(rp.timer); clearTimeout(rp.totTimer); rp.on = false; rp.playing = false; rp.data = null; rp.tot = null; const el = $('#vp-rp'); if (el) delete el.dataset.built; }

  return { mount, unmount, _dbg: () => ({ snap, particles: particles.length, fps: fps.v, rp: { on: rp.on, t: rp.t, day: rp.day, n: rp.data && rp.data.requests.length } }), _rp: { go: rpGo, live: rpLive, state: rp } };
})();
