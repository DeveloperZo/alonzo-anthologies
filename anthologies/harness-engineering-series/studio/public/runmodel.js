// RunModel: the one shape the run view reads. Pure; no DOM.
// shortcut: neither engine emits plan, step or file-change events yet (GRILL-IHE-design.md P9), so steps,
// changes and state are DERIVED from saved messages (user, assistant text, tool_calls, tool results).
// When the backend emits the events asked for in UI-NEEDS.md #1, replace deriveRun's body, keep its output.
(function (root) {
  const KIND = [
    [/^(write_file|write|create_file)$/, 'write'], [/^(read_file|read|view)$/, 'read'], [/^(list_dir|list|ls|glob)$/, 'list'],
    [/^(run_command|bash|shell|exec)$/, 'cmd'], [/^(edit|edit_file|patch|multiedit|apply_patch)$/, 'edit'], [/^(grep|search|find)$/, 'search'],
    [/^(studio_[\w-]+_)?remember$/, 'mem'], [/^(studio_[\w-]+_)?save_artifact$/, 'art'], [/^(webfetch|fetch|web_fetch)$/, 'web'],
  ];
  const kindOf = (n) => (KIND.find(([r]) => r.test(n)) || [, 'tool'])[1];
  const base = (p) => String(p || '').split(/[\\/]/).filter(Boolean).pop() || String(p || '');
  const bytes = (n) => n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`;
  const lines = (s) => (s ? String(s).replace(/\n$/, '').split('\n').length : 0);
  const parse = (s) => { if (s && typeof s === 'object') return s; try { return JSON.parse(s); } catch { return { ok: true, output: String(s || '') }; } };
  const diffCount = (d) => { let a = 0, r = 0; for (const l of String(d || '').split('\n')) { if (l[0] === '+' && !l.startsWith('+++')) a++; else if (l[0] === '-' && !l.startsWith('---')) r++; } return { a, r }; };
  const clip = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

  // One tool call -> a human sentence. Fields: kind, verb, target (shown in code), out (outcome), bad, live, path.
  function describe(name, args, res) {
    const k = kindOf(name); args = args || {}; const path = args.path || args.filePath || args.file_path || (res && res.path) || '';
    const d = { kind: k, name, path, verb: '', target: '', out: '', bad: false, live: !res };
    const fail = res && res.ok === false;
    if (k === 'write') { const c = res && res.diff ? diffCount(res.diff) : null; d.verb = !res ? 'Writing' : (res.output !== undefined ? res.created : !(c && c.r)) ? 'Created' : 'Updated'; /* OpenCode flags only new files (created:true); Studio's own loop has no flag, so a diff with removed lines means Updated */ d.target = base(path);
      if (res && !fail) d.out = c && c.r ? `+${c.a} −${c.r}` : bytes(res.bytes != null ? res.bytes : String(args.content || '').length); }
    else if (k === 'read') { d.verb = 'Read'; d.target = base(path); if (res && !fail) d.out = res.content != null ? `${lines(res.content)} lines` : res.bytes != null ? bytes(res.bytes) : ''; }
    else if (k === 'list') { d.verb = 'Listed'; d.target = base(path) || '.'; if (res && !fail) { const e = res.entries || res.files; d.out = e ? `${e.length} entries` : res.output ? `${lines(res.output)} entries` : ''; } }
    else if (k === 'cmd') { d.verb = 'Ran'; d.target = clip(String(args.command || args.cmd || ''), 80);
      if (res) { const o = String(res.output || res.stdout || '') + String(res.stderr || ''); const p = o.match(/(\d+)\s+(passed|passing)/i), f = o.match(/(\d+)\s+(failed|failing)/i);
        d.out = p || f ? [p && `${p[1]} passed`, f && `${f[1]} failed`].filter(Boolean).join(', ') : res.exit != null ? `exit ${res.exit}` : fail ? '' : 'done';
        if (f && +f[1] > 0) d.bad = true; } }
    else if (k === 'edit') { d.verb = res ? 'Edited' : 'Editing'; d.target = base(path); if (res && !fail) { const c = diffCount(res.diff || res.output); d.out = c.a || c.r ? `+${c.a} −${c.r}` : 'saved'; } }
    else if (k === 'search') { d.verb = 'Searched for'; d.target = clip(String(args.pattern || args.query || ''), 60); }
    else if (k === 'mem') { d.verb = 'Remembered'; d.target = clip(String(args.fact || ''), 90); d.quote = true; }
    else if (k === 'art') { // OpenCode hands the tool's JSON back as text in res.output; Studio's own loop gives the fields directly
      const r2 = res && res.id ? res : res && typeof res.output === 'string' ? (() => { try { return JSON.parse(res.output); } catch { return null; } })() : null;
      d.verb = 'Saved artifact'; d.target = String(args.title || (r2 && r2.id) || ''); d.quote = true; if (r2 && r2.version) d.out = `v${r2.version}`; d.artifact = r2 && r2.id ? { id: r2.id, version: r2.version } : null; }
    else if (k === 'web') { d.verb = 'Fetched'; d.target = clip(String(args.url || ''), 70); }
    else { d.verb = 'Used'; d.target = name; }
    if (fail) { d.bad = true; d.out = res.denied ? 'rejected' : clip(String(res.error || 'failed'), 70); }
    return d;
  }

  // messages -> { turns, steps, changes, commands, state, started, ended, model }
  function deriveRun(messages) {
    const turns = [], steps = [], pending = [];
    let bot = null, sid = 0;
    for (const m of messages || []) {
      if (m.role === 'user') { bot = null; turns.push({ who: 'you', ts: m.ts, blocks: [{ type: 'text', text: m.content }] }); continue; }
      if (m.role === 'assistant') {
        if (!bot) { bot = { who: 'bot', ts: m.ts, model: m.model, blocks: [] }; turns.push(bot); }
        if (m.model) bot.model = m.model;
        if (m.content) bot.blocks.push({ type: 'text', text: m.content });
        for (const c of m.tool_calls || []) {
          const f = c.function || c; const s = { id: 's' + (++sid), name: f.name, args: typeof f.arguments === 'string' ? parse(f.arguments) : f.arguments || {}, res: null, ts: m.ts };
          let blk = bot.blocks[bot.blocks.length - 1]; if (!blk || blk.type !== 'steps') { blk = { type: 'steps', steps: [] }; bot.blocks.push(blk); }
          blk.steps.push(s); steps.push(s); pending.push(s);
        }
        continue;
      }
      if (m.role === 'tool') { const i = pending.findIndex((s) => s.name === m.tool_name); const s = pending.splice(i < 0 ? 0 : i, 1)[0]; if (s) { s.res = parse(m.content); s.done = m.ts; } }
    }
    for (const s of steps) s.d = describe(s.name, s.args, s.res);
    // group consecutive reads in a block: "Read 3 files"
    for (const t of turns) for (const b of t.blocks) if (b.type === 'steps') {
      const out = []; for (const s of b.steps) { const last = out[out.length - 1];
        if (s.d.kind === 'read' && last && (last.group ? last.items[0].d.kind === 'read' : last.d.kind === 'read')) { if (!last.group) out[out.length - 1] = { group: true, id: last.id + 'g', items: [last, s] }; else last.items.push(s); }
        else out.push(s); }
      b.items = out;
    }
    const changes = [], seen = new Map();
    for (const s of steps) if ((s.d.kind === 'write' || s.d.kind === 'edit') && s.d.path && !s.d.bad && s.res) {
      const prev = seen.get(s.d.path); const c = { path: s.d.path, verb: prev ? 'Updated' : s.d.verb, out: s.d.out, step: s.id };
      if (prev) Object.assign(prev, c); else { seen.set(s.d.path, c); changes.push(c); } }
    const commands = steps.filter((s) => s.d.kind === 'cmd').map((s) => ({ cmd: s.d.target, out: s.d.out, bad: s.d.bad, live: s.d.live }));
    const last = (messages || [])[messages.length - 1];
    const state = !messages || !messages.length ? 'new' : pending.length ? 'interrupted' : steps.some((s) => s.d.bad) && last && last.role !== 'assistant' ? 'failed' : last.role === 'user' ? 'interrupted' : 'finished';
    const models = [...new Set((messages || []).map((m) => m.model).filter(Boolean))];
    return { turns, steps, changes, commands, state, started: messages && messages[0] && messages[0].ts, ended: last && last.ts, models };
  }
  const api = { deriveRun, describe, kindOf, bytes };
  if (typeof module !== 'undefined') module.exports = api; else root.RunModel = api;
})(this);
