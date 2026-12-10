# Studio v4: stabilize first, gate everything, then a professional front end

Date 2026-12-07. Author: Gatekeeper worker (item it_b411a63b). Plan only: no code, no edits outside this file.
Derived from `notes\BRIEF-harness-ui.md` and the six reports in `notes\research\` (R1 teardown, R2 stability, R3 validation, R4 front end, R5 harness capabilities, R6 gap probes). It replaces `PLAN-studio-v3.md` (main chat plus threads, kept in shape) and `PLAN-studio-v2.md` (criteria-first method, kept).
Read in full for this plan: the brief, R1 to R6 (R2 and R3 sections 1 to 8 in full, R1 sections 0 to 9, R4 and R5 sections 0 to 8 in full), v3, the post-mortem (sections 0 to 2), v2 grill (sections 1 to 2), `API.md` and `WIRING-EVIDENCE.md` (head), the four comps (opened). Not read line by line: v2 itself, QOL-RESEARCH, the evidence folders (I relied on each report's quotes of them). Method skills named in the brief were applied as method (premises checked in section 9, criteria written before slices, committee in section 5.4); I did not re-open the skill files in this pass.

**Citation form.** `R2 s3.4` = report R2, section 3.4. `R6 P1` = R6 probe 1. `R2 F3` = flaw F3 in R2's table. `R3 IG9` = input gate 9. `v3 c8` = criterion 8 of v3.

**Fixed (from the brief and earlier work).** OpenCode 1.19.6 is the only engine. Cognee is the per-bot memory. The user's IDE owns editor, file tree, git panel, terminal and code search; Studio deep-links. No app ecosystem. Model answer quality is never a criterion. The live Studio (4321), OpenCode (4400) and Cognee (4477) are read-only for tests; every test runs on a scratch copy on spare ports.

---

# 1. Vision and what "industry leading" means

## 1.1 Vision

Studio is a self-hosted agent harness app for one person, used beside an IDE. The page opens on one main conversation. A message goes to a bot, by `@mention` or because the main assistant hands it off. The bot works in its own thread, inside its own git worktree when other work is running in the same folder, and posts one short, exact report back to the main chat. The Threads panel shows what needs the user, what is running and what is idle. The three things the user judged "intern" (no place to hold conversations, work lost on reload, no trust in what happens) are fixed in this order: **the run cannot be lost, nothing unsafe runs without a real gate, then the screen is rebuilt to the standard of the products it replaces.** Every claim of "done" is checked by someone who did not build it, by code first and by a blind committee second.

## 1.2 "Industry leading", as numbers and pass/fail tests

Each line is a gate in section 6. None judges model answers.

| # | Measure | Target | Today (evidence) | Source |
|---|---|---|---|---|
| M1 | Replies lost when the tab closes, reloads, or Studio is killed mid-run | 0 in the chaos suite T1 to T12 and in an 8-hour soak | Reload kills the run and drops 938 of 938 streamed characters (R2 T1, R6 P3) | R2 s5 |
| M2 | Time from reload to the live run showing again with its text so far | at most 1 s | never re-attaches | R4 P11 |
| M3 | Time from Studio restart to every run having a true state (running, finished or interrupted with a reason) | at most 10 s after the port opens | thread shows `idle` with the user message unanswered (R2 T4) | R2 T4 |
| M4 | Runs shown as `finished` while the engine is still busy, or `running` while the engine is idle, for more than 60 s | 0 | both reproduced (R2 T3a, T3b) | R2 I6 |
| M5 | Approvals a user cannot see or cannot answer (reload, restart, nested subagent, zombie) | 0 across the R6 P2 cases | all four cases fail today (R6 P2) | R6 P2 |
| M6 | Commands in the deny corpus that run on the live OpenCode path | 0 of the corpus, wrappers included | deny list is not on the live path at all (R3 s0 finding 1) | R3 s2.6 |
| M7 | "Always" replies that widen permission beyond the exact thing the user saw | 0 (the reply is never forwarded) | instance-wide and prefix-wide (R6 P1) | R6 P1 |
| M8 | axe-core violations, WCAG 2.2 AA tags, every view and every state | 0 | 0 on one view only (R4 s1) | R4 A1 |
| M9 | Initial JS gzip / LCP / INP / CLS | at most 300 KB / 800 ms / 100 ms / 0.05 | 140 KB total, 180 ms, not measured, 0.022 (R4 s1) | R4 s5.2 |
| M10 | 1,000-message thread: first paint at 4x CPU throttle; worst frame while scrolling | at most 1,000 ms; at most 50 ms | not measured | R4 P8 |
| M11 | Dead controls and banned strings found by the crawler | 0 | many (post-mortem table) | v3 c26 |
| M12 | User-flagged failures without a permanent regression test | 0 | no process existed | R3 PG9 |
| M13 | 20-minute user script run by a non-builder | 0 failed steps | never run (post-mortem P6) | v3 s3 |
| M14 | Slices accepted without a valid committee record and a caught planted defect | 0 | no committee existed | R3 s6.3 |

---

# 2. Interaction model

## 2.1 What v3 keeps, and what R1 and R6 change

v3's shape stays: one main chat, `@mention` wins by code, otherwise the main assistant may call `hand_off`; a chip per task that updates in place; a report posted once by the server; a Threads panel (v3 s1, R1 s0 finding 1 shows Claude Projects and Cursor Projects use the same coordinator design). Changes:

| # | Change | Why | Source |
|---|---|---|---|
| I1 | `hand_off({bot, task, title, thread?})`: if `thread` names an open task thread, the follow-up appends to it and no second chip appears. The tool description lists open task threads with title and state. | Claude passes new work to the thread already working in that area | R1 s0 row 1 |
| I2 | **Worktree per task** when the bot's root is a git repo and another running thread already uses that root. Chip shows the branch. Archiving a thread with uncommitted changes asks first. | Every leader isolates parallel work; Cursor's silent cleanup is the documented trap | R1 s0 row 3, s1.1 |
| I3 | **Approvals are reconciled against OpenCode.** The approval list is rebuilt from `GET /permission` (all sessions in the directory, children matched with `GET /session/{id}/children`). Two pending approvals queue, never replace each other. A request OpenCode no longer holds is removed with "Already answered or expired". A request whose session is idle (after abort or a dead run) shows "Dismiss" and replies `reject`. A child-session request shows on the parent bot's chip. | Approvals are the most-complained flow in all nine products; nested prompts never render today | R1 s0 row 2; R6 P2 |
| I4 | **No instance-wide "Always".** Studio never forwards `always` to OpenCode. The card offers Allow once, Reject, and "Allow this exact command in this thread" (Studio keeps the exact command string and answers `once` itself; never offered for interpreters or commands with redirects). | `always` is instance-wide, prefix-based, memory-only, and `python -c *` allows any code (R6 P1); R3 IG9 | R6 P1; R3 IG9 |
| I5 | **Stall signal.** A working row shows "no activity for N s" after 45 s. The chip turns amber after 3 minutes without an event. A run can show `interrupted` with a reason. | Stalled runs look alive; Studio today has no reason field | R1 s0 row 4; R2 s3.3 |
| I6 | **Thread index rebuilds from the engine.** Delete Studio's index and restart: the list returns from the thread logs plus OpenCode sessions. OpenCode restarted on another port still resolves every session. | Kiro Crew's ledger is "a cache" rebuilt from the record; OpenCode sidebars empty after a port change | R1 s0 row 4; R2 s3.5 |
| I7 | **Notifications.** Browser notification when a task needs the user or fails while the tab is hidden; switches for "needs you", "failed", "finished" (finished off by default); one notification per state and text; sound off. The unread dot uses a revision token (`{firstUnread, revision}`), so two windows cannot clear each other's unread. | Codex and Claude Projects separate "needs me" from "finished" | R1 s0 row 5, s2.1 |
| I8 | **Fourth panel group, Resolved**: set by the user, or after seven idle days; collapsed; reopenable. | Keeps the list short without deletion | R1 s0 "also changed" |
| I9 | **Report text**: the bot may call `report({summary})` (500 characters, as in Kiro Crew's ledger); if it never calls it, Studio uses the first 280 characters of the final message. This answers v3's owner question. | A reader gets a bounded record, not a transcript | R1 s0 "also changed"; R2 s3.6 |
| I10 | **Undo this turn's file changes** later (slice S3b), through OpenCode `revert` / `unrevert`, with files and messages as separate choices. Refused while the session is busy. | Route exists and returns on the live server; R5 ranks it the top gap | R1 s0; R5 s3 row 10 |

Not copied (R1 s6): PR tracking groups, auto-fix and merge-when-ready, cloud sessions, mobile, in-app diff with line comments, model-written row summaries, a classifier-judged approval mode, a twenty-tab settings page, multi-user sharing, Slack or Linear entry points. Deferred, not decided against: per-thread "Accept edits" mode (R1 s5 item 6).

## 2.2 Sketch (1440 px; as v3 with the corrections marked)

```
+---------------------------------------------------------------+------------------------------+
| Studio  [Main chat v]                       [export] [gear]   | [Threads 2] [+]              |
|                                                               | [ Search threads     Ctrl K ]|
|  You                                            09:12         | Artifacts v                  |
|  fix the parser and run the tests                             | [thumb][thumb][thumb]  >     |
|                                                               |                              |
|  Main  09:12                                                  | Waiting on you . 2           |
|  That needs files and commands, so I gave it to Builder.      |  (!) Fix the parser     2m   |
|   [ Builder: Fix the parser  branch task/fix-parser  amber ]  |      Run `npm test` ?  [Once]|
|   <- chip updates in place; turns amber with the ask,         |  (!) Index notes        6m   |
|      or after 3 min with no event ("no activity 3m")         |      Failed: engine down     |
|   [Allow once] [Reject]   (queue: 1 more)                     |      [Retry]                 |
|                                                               | Running . 1                  |
|  Builder reported  09:20                                      |  (o) Plan the demo      5m   |
|  Parser fixed, 12 tests pass. 2 files changed.  [Open]        |      reading API.md          |
|                                                               | Idle . 3        Resolved v   |
| +-----------------------------------------------------------+ |  ( ) Cleanup notes   3d  .   |
| | Message the main chat, or @bot to hand off...        [^]  | |      (unread dot = revision) |
| +-----------------------------------------------------------+ |                              |
|  + /   habaneropowder   6.1k / 32k    [Reconnecting... 4s]    |                              |
+---------------------------------------------------------------+------------------------------+
```

Open thread: the middle column swaps to the thread (breadcrumb "Main chat", bot, branch, state, steps folded, approval cards, Plan, Changed files with IDE links, Stop, composer). The panel stays. Below 1280 px the panel is a drawer; below 760 px one column (R4 s5.3). Only one composer is on screen.

## 2.3 Rules that carry over unchanged from v3

`@mention` by code beats the model (v3 s1.3); at most 3 hand-offs per message; hand-off to `main` refused; routing quality is the model's and is never a criterion (stub emits the call); one chip per task; reports come from the server, so closing the tab loses nothing (v3 H3, now enforced by R2's run model); thread-composer runs post no report; the Context tab, left chat list, "Resume a recent run" and run-facts page stay cut.

---

# 3. Architecture (stability core)

## 3.1 Rules (R2 s0, s3.1)

1. **The run belongs to the server, not to the request.** `res.on('close', abort)` (R2 F1, `server.js:591`) is removed. A run proceeds with zero viewers.
2. **Every fact about a run is one numbered line in an append-only log.** A screen is a fold of that log from a sequence number.
3. **After any restart, Studio compares its log with OpenCode's record** and closes every run that has no live owner with an honest state (`finished`, `failed`, `stopped`, or `interrupted` with a reason). Never `finished` by default (R2 F3, F4).
4. **One writer per thread.** Every handler goes through one in-process queue per thread; no `getThread/saveThread` copies (R2 F6).
5. **Studio owns the conversation; OpenCode owns the work** (R2 s3.1 principle 1).

## 3.2 Data (files, no new dependency; R2 s3.2)

```
data/
  threads/<tid>/events.jsonl   append-only, one JSON event per line, seq 1.. per thread, torn last line tolerated
  threads/<tid>/snapshot.json  cache of messages, runs, title, state, last_seq; atomic write (tmp, fsync, rename); rebuildable
  threads/<tid>/blobs/<sha>    tool output over 4 KB; the event keeps the hash
  main/events.jsonl            pointers only: user.message, route.decided, reply.posted, needs.you
  runs/<rid>.json              state, bot, thread, oc_session, worktree, started, ended, last_seq, last_event_at, error
  approvals/<aid>.json         mirror of open OpenCode permissions, so a restart can re-offer them
  index.json                   thread list projection, held in memory, rebuilt from logs
  memory-todo.json             bots owed a cognify
```

Delta events are batched into the log every 100 to 250 ms or 512 bytes (live SSE may send finer chunks carrying the batch's `seq`). Diagnostics logs rotate (5 MB, keep 3) and leave the sync path (R2 F17). JSONL plus atomic snapshots, not SQLite: Node is 20.18.0, where `node:sqlite` is absent (R2 s9). Upgrade to SQLite if threads pass a few thousand (`shortcut` comment in code).

## 3.3 Run lifecycle (R2 s3.3)

States: `queued`, `starting`, `running`, `waiting`, `stopping`; terminal `finished`, `failed`, `stopped`, `interrupted`. One function writes a terminal state, exactly once, inside a `finally`; it emits `run.ended`, frees the slot, and posts `reply.posted` to the main log (keyed by run, so at most once).

| Rule | Value |
|---|---|
| Active runs per thread | 1. A second send is a steer or is queued as the next run, with a visible chip (R2 T5 lost a whole reply today) |
| Parallel slots | 3 globally, 1 per bot; the rest `queued` with a reason ("waiting for a free slot, 1 ahead") (R2 s3.7, T18) |
| Recall budget | 15 s with an abort signal; failure is a visible "memory skipped" event, not a stall (R2 F10, T8, T14) |
| Watchdog | every 5 s: a `running` run with no engine event for 60 s AND `GET /session/status` saying idle (or failing) becomes `interrupted` with a reason; engine events only wake Studio, the status call decides (R2 s3.3; #39352) |
| Stop | `stopping`, then `stopped` when OpenCode reports idle or after 10 s (flag the session "unsettled") (R2 s3.3; t3code PR 14744) |
| Model idle | `failed: model-idle` after a configured time with no token (R2 T16; R6 P5 hung model) |
| `suggest()` | removed from the critical path; model-written suggestions are cut anyway (R2 F11; post-mortem) |

## 3.4 Reconnect protocol (R2 s3.4)

- Commands, never streams: `POST /api/threads/:tid/runs` (header `Idempotency-Key`, returns `202 {run, seq}`), `POST /api/runs/:rid/stop`, `POST /api/runs/:rid/steer`, `POST /api/approvals/:aid`. The old streaming `POST .../chat` stays as a thin shim for old clients until S4.
- Reads: `GET /api/threads/:tid/events?after=N` as SSE. Each frame has `id: <seq>`; `after` in the URL wins over `Last-Event-ID`; replay then live with no gap (take the log's last seq under the thread lock); `retry: 2000`; comment heartbeat every 15 s; `event: reset` with the snapshot if `N` is older than retained history; respect `res.write` back-pressure and drop a subscriber stuck over 5 s (never the run). `GET /api/threads/:tid` returns the snapshot with `last_seq`; the page draws it, then opens events with `after=last_seq`. `GET /api/events?after=N` is the global stream (list changes, run states, approvals) and replaces the 3 s and 5 s polling loops (R2 F18, F21).
- Client: per-thread `last_seq`; ignore `seq <= last_seq`; backoff 0.5 s to 10 s with jitter; reconnect on `visibilitychange` and `online`; no frame for 30 s means reconnect; draft kept in `localStorage`; unsent message shows "Not sent. Retry" with the same key (R2 s3.4; R4 SSEClient).

## 3.5 Boot recovery (R2 s3.5), and the engine facts it rests on

1. Truncate any torn last log line; rebuild a snapshot older than its log.
2. For each non-terminal run: `GET /session/status` and `GET /permission`. Engine down: mark `interrupted: engine-down`, retry every 5 s, start no new runs until OpenCode answers. Session **busy**: re-adopt (reload `GET /session/{id}/message`, append parts newer than the last stored `oc.part`, dedupe by part id, resubscribe). Session **idle**: reconcile from the message list; `finished` only if the last assistant message has `time.completed` and no error, else `interrupted`. Open permissions for the session: recreate the approval, state `waiting`.
3. Re-queue `memory-todo.json`. Post any missing `reply.posted`. Emit `recovered` events and one notification ("Studio restarted. 2 runs resumed, 1 interrupted.").
4. Only then open the HTTP port.

Measured basis: OpenCode finishes a generation with Studio dead (R2 T4: 9,152 characters) and keeps a permission request, with its diff, and a busy session after Studio dies; a reply sent directly to OpenCode still runs the tool (R6 P2).

## 3.6 Source of truth, per piece of state (R2 s3.8, R5, R6)

| State | Truth | OpenCode 1.19.6 route it depends on |
|---|---|---|
| Thread list, titles, bot, run state shown to the user | Studio log + index | none (rebuild: `GET /session`, `GET /session/{id}/message`) |
| What the user typed, when; routing decisions; chips; reports | Studio logs | none |
| Tool calls, outputs, diffs of a run | OpenCode message store, copied into the Studio log with OpenCode part ids | `GET /session/{id}/message`, `/diff`, `/todo` |
| Is a session busy | OpenCode | `GET /session/status` |
| Open permission requests | OpenCode, mirrored in `approvals/` | `GET /permission`, `POST /permission/{id}/reply`, `GET /session/{id}/children` |
| Engine events (wake-up hint only) | OpenCode | one subscription to `GET /global/event`, demuxed by session id, with a 45 s silence watchdog (`/event?directory=` is closed by `PATCH /config`, #36495) |
| Undo | OpenCode | `POST /session/{id}/revert`, `/unrevert`; edit-and-resend uses `POST /session/{id}/fork` (R5 s1; v2 grill P6: fork, not revert) |
| Worktrees | git, via OpenCode | `POST /experimental/worktree` (experimental; fallback `git worktree add`) |
| Orphan cleanup | OpenCode | `DELETE /session/{id}` on thread delete (R2 F7: ten orphans after fifteen runs) |
| Files on disk | the filesystem | never inferred from logs |
| Memory facts | Cognee (flat file is a labelled fallback) | none |

**Do not build on** the v2 surface `/api/session/{id}/history|event|message`: it returns empty for sessions created through the v1 routes Studio uses (R2 T-OC1, measured). Use v1 `GET /session/{id}/message` and, if sequence numbers help, `POST /sync/history` (R2 s1.2). `GET /global/event` and `GET /event` carry no SSE `id:` (R2 s1.2), so Studio never relies on OpenCode to replay; its own log does.

## 3.7 Main chat and threads stay consistent (R2 s3.6)

The thread log is full truth for a run. The main log holds pointers; `text_short` is derived when a run reaches a terminal state and posted once (idempotent, keyed by run). Routing is an event (`route.decided`), so reload shows the same bot and "wrong bot, redirect" is a new event, not an edit. A thread with a terminal run and no `reply.posted` (crash between the two) is repaired at boot. "Needs you" is derived from the open approvals table, never copied, so it clears when answered anywhere.

---

# 4. Stack

## 4.1 Pick (R4 s0, SDR-1 s2.5)

React 19.3 + TypeScript (strict) + Vite 8 + Tailwind 4 with CSS-variable tokens + shadcn/ui on Base UI (choose Base UI or Radix at scaffold, never mix) + Vercel AI Elements copied in as source + Streamdown 2.8 for streaming markdown + Shiki (lazy) + cmdk + TanStack Query + Zustand. Studio keeps its own store and its own SSE client. Not the AI SDK `useChat` (protocol mismatch, R4 s2.4), not assistant-ui (nearest rival, R4 s2.3; adopted only for the thread view if S2c shows edit/branch costs more than 2 days), not Svelte or Solid (no equivalent parts, R4 s2.4), no fork of Open WebUI, LibreChat or OpenCode's UI (R4 s2.4). Server stays the existing Node server, no framework; `@opencode-ai/sdk` only on the server so the browser never sees port 4400.

Why this and not "the code is the problem": Studio today loads in 40 ms and passes axe on one view (R4 s1). It looks amateur because conversation parts and a design system are missing (R4 s0 line 2). A framework supplies primitives; section 4.4 supplies the taste.

## 4.2 Migration path (strangler, not rewrite; R4 s7)

The server work (R2) comes first. The new app is built into `studio\web\` and served at `/` only after it passes the post-mortem scenario. The old `public\app.js` is served at `/legacy` from the first slice that touches headers and deleted in S4. Reversal is a route change. Cost of reversal stays low until S2c because the store and SSE client are framework-agnostic TypeScript and components are owned source (R4 s2.7).

## 4.3 Budgets (numbers; R4 s5)

| Area | Budget | Gate |
|---|---|---|
| Initial JS gzip | at most 300 KB (measured stack baseline 243 KB); lazy: Shiki languages, Mermaid, Settings and Bots pages, palette data | CI size check |
| Transfer, cold, empty chat | at most 450 KB | Playwright |
| FCP / LCP, cold, loopback | at most 300 ms / 800 ms | PerformanceObserver |
| CLS | at most 0.05 | same |
| Typing latency, 500-message thread | p95 at most 50 ms; INP at most 100 ms | trace |
| Streaming | at most 1 markdown update per frame; no long task over 50 ms at 20 tokens/s into a 2,000-word reply | longtask observer |
| Event to paint | p95 at most 100 ms | in-page marks |
| 1,000-message thread (200 with tool calls) | first paint at most 500 ms at 1x and 1,000 ms at 4x CPU; no frame over 50 ms scrolling at 4x; heap at most 150 MB | fixture + trace |
| Reattach after reload | prior text visible within 1 s | E2E with stub |
| Thread switch / palette open / filter 1,000 threads | 150 ms warm, 400 ms cold / 50 ms / 30 ms per key | E2E |
| 8-hour idle with SSE open | heap growth at most 20 MB | nightly soak |
| Accessibility | axe 0 violations (wcag2a, wcag2aa, wcag21aa, wcag22aa) in every view and state; text 4.5:1, large text and UI 3:1, both themes; targets at least 32 px (44 on coarse pointer; WCAG floor 24); focused element never under the sticky composer or top bar; no horizontal scroll at 320 px; reduced-motion, forced-colours and text-spacing emulation pass; keyboard-only run of every main flow; NVDA manual pass of 20 steps each milestone (cannot be automated, R4 A13) | `a11y-gate` |
| Window | mount the newest 60 messages and `content-visibility: auto` per turn; no virtual list in v1 (`shortcut`: upgrade to TanStack Virtual if P8 fails) | measured 140 ms vs 456 ms (R4 s2.2b) |

Unverified before S2a (R4 s10, s2.6): AI Elements and shadcn components under Vite and the CSP; their own accessibility. S2a exists to settle both, while reversal is cheap.

## 4.4 Design system and CSP

Tokens, type scale (15/24 body, 720 px measure), 4 px spacing, one density, two themes, no accent or font pickers, motion rules, tool-call rows, approval card, message footer and states are as R4 s3. Layout follows comps 1 and 4 (full-width conversation, user bubble only, assistant text on the page, quiet footer, Threads panel with groups, search and artifact strip) and comp 3 (empty state with one decision, no side panels when empty). Comp 2 is the negative reference (floating composer, "Resume a recent run", status header that contradicts the last message).

CSP and headers on every response (R4 s5.4), tested by a header script:

```
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline';
  img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; frame-src 'self'; object-src 'none';
  base-uri 'none'; form-action 'self'; frame-ancestors 'none'
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Resource-Policy: same-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), clipboard-read=()
```

`style-src-attr 'unsafe-inline'` exists for Base UI positioning; drop it if S2a shows nothing breaks. No remote images: `img-src` without `https:` blocks markdown-image exfiltration (R4 s3.4). Keep Host and Origin checks; add a `Sec-Fetch-Site` check on writes. Artifacts keep `sandbox allow-scripts` and the viewer iframe never gets `allow-same-origin`. Markdown is sanitized, URL schemes allow-listed, a 30-payload XSS corpus must render inert.

---

# 5. Validation gates

Principle (R3 s5, s6.3): cheap deterministic gates decide what code can decide; reviewers judge only what code cannot; **the committee finds blockers and never outvotes a failing gate.** The agent that builds a slice never runs its acceptance (R3 s3.3: self-verification fails without external feedback; post-mortem P6).

## 5.1 Input gates (before a run), corrected for the live engine (R3 s2.4, R6)

"Where": S = Studio server before it calls OpenCode, O = OpenCode config, K = OS.

| Gate | Check | Where | Slice | Source |
|---|---|---|---|---|
| IG1 Request shape | schema per route, unknown fields rejected, body cap that stops reading, bot id in the known list; 400 names the field | S | S1a | R3 IG1; API.md (415 and 5e6 cap exist) |
| IG2 Size and budget | prompt tokens vs `num_ctx`, attachment bytes, max steps and wall time per run; refuse before the run with the number | S, O | S1a | R3 IG2 |
| IG3 Routing | `@mention` wins; `hand_off` target must be a known bot; unknown name stays text with a notice | S | S2d | v3 s1.3 |
| IG4 Secrets | scan prompt and attachments for live key patterns; redact in logs; block send; the full system prompt with recalled memory is no longer logged (R2 F17) | S | S1a | R3 IG4 |
| IG5 Tool args | schema check before any Studio-owned MCP tool (`remember`, `save_artifact`, `hand_off`, `report`) runs | S | S1a | R3 IG5 |
| IG6 Path confinement | `realpath` inside root, junctions and symlinks that leave it rejected, Windows short names and `\\?\`; for OpenCode's own tools use `external_directory: ask` plus `read`/`edit` path rules | S, O | S1b | R3 IG6 |
| IG7 Command rules **on the live path** | OpenCode config: `deny` for `sudo`, vendor CLIs (`claude`, `codex`, `gemini`, `grok`) and `git push`; `ask` for destructive commands. Studio's regex list stays as a tripwire for Studio-owned tools. Before building, probe the exact 1.19.6 key syntax (V1 `permission` with tool ids `bash`, `task` per R5 s1; the harness template is V2 and ran on 2.4.5, R3 s1) | O, S | S1b | R3 s0 findings 1 and 2 |
| IG8 Taint | flag set after reading untrusted content (web fetch, MCP output); outbound tools ask while set; the card names the source | S + O | later (cut line, section 8) | R3 IG8 |
| IG9 Approval semantics | card shows the exact command, the pattern it would create and its scope; Studio never forwards `always`; "allow this exact command in this thread" is Studio's own, refused for interpreters (`python`, `node`, `powershell`, `bash`, `sh`, `cmd`) and any `-c`, `-e`, `/c` form and commands with redirects | S (UI) | S1c | R6 P1; R3 IG9 |
| IG10 OS boundary | see 5.3 | K | S1b | R6 P4 |
| IG11 Config trust | refuse to run in a folder whose local OpenCode config adds servers or commands not on the allow-list; run is blocked and the diff is shown | S | S1a | R3 IG11 |

**"Always allow" decision.** Disable. R6 P1 measured: it held across sessions and across folders; it is prefix-based (`echo *`, `python -c *`); `echo f > f.txt` and `python -c "open(...).write(...)"` both ran with no prompt after one `always`; it lives in memory only and a restart erases it. Scoping it is not possible from outside OpenCode, so Studio answers `once` and keeps its own exact-match list (rule I4). The cost is more prompts; the deferred "Accept edits" mode is the answer if that becomes a daily burden.

## 5.2 Post-run gates (after a run; R3 s3.4)

| Gate | Check | Fails by | Slice |
|---|---|---|---|
| PG1 Exit evidence | the run ends in a named state; a state of `stopped` after a reload, or no state, is a defect | `unknown`, alert | S0c |
| PG2 Diff scope | changed paths inside root or worktree and inside task scope; edits to tests, lint config, CI, gate scripts, baselines, budget files need an approval card | approval card | S1d |
| PG3 Diff size and shape | lines vs budget, binary files, deletions, secret scan on added lines | block accept | S1d |
| PG4 Test and lint | project commands in a clean checkout of the result, exit codes logged | fail with log path | verifier, per slice |
| PG5 Claim check | each "I ran X, created Y, tests pass" in the report matches a tool record (command, exit code, file exists) | mismatch list on the report | S1d |
| PG6 Negative control | every new check has a case that must fail; a check without one is `unproven`, not `pass` | `unproven` | per slice |
| PG7 Reviewer pass | read-only reviewers answer a fixed checklist (5.4) | structured verdict | per slice |
| PG8 Evidence bundle | criteria, commands, outputs, diff, screenshots, versions, commit, one `verify` script a stranger runs (pattern: `verify.ps1 -Wiring`, 14 of 14 with a tamper test) | missing item fails | per slice |
| PG9 Flag-to-regression | every user-flagged failure becomes a permanent test before the fix | fix rejected without it | process |
| PG10 Engine-event audit | for runs with permission events, compare the engine's `permission.asked` and replies with the cards shown and the answers sent | mismatch fails | S1d |

A deny test must assert "blocked", never "did not succeed": R23 in the harness log passed because `claude` did not exist after a wrapper retry (R3 s1).

## 5.3 Sandbox choice

| Machine | Now | Later | Source |
|---|---|---|---|
| lemonpepper (Windows 11 Pro, no admin step wanted) | Wrap the OpenCode shell in a **Windows job object**: process-count, memory and CPU limits, whole tree killed on close or Stop. Measured to work at standard rights; it does **not** limit files or network. Permission rules (IG6, IG7) are the first barrier; the job object bounds runaway work. | File and network confinement is a separate item: restricted token plus ACLs (the pattern Codex shipped) or WSL 2 / Docker for bots that live in Linux. Windows Sandbox needs admin and a feature this machine lacks: option only. WSL 2 exists with only `docker-desktop`; Docker engine was not running. | R6 P4 |
| habanero (macOS, Dec 22 to 31) | Seatbelt profile per run, a short profile file (argument-size issue with many worktrees, claude-code #73468); Seatbelt is deprecated by Apple but used by two vendors | container route not tried | R6 P4 (Seatbelt rows rest on snippets) |

Rule stated to the user in the UI and docs: patterns catch mistakes, sandboxes stop adversaries (R3 s2.5). Studio claims no file or network boundary on Windows until the later item lands.

## 5.4 UI quality gates (R3 s4, R4 s5.6, R2 s5)

1. **Criteria first (UG1).** Every criterion in section 6 has one Playwright test (or script), written by a non-builder, committed, and seen RED against the previous build before any code is written. Today's Studio is run once to prove each test can fail.
2. **Fake engine (UG3).** A scripted OpenAI-compatible model behind a second OpenCode (R6's `fake.js` verbs `RUN:`, `TASK:`, `SLOW`, `HANG`, plus `hand_off`, `write_file`, `todowrite`, `save_artifact`, drop and error modes), so no test depends on model output. The same scenario run 10 times gives the same trace. One pass per milestone uses the real `habaneropowder-64k` for glue only (the 9B did not emit exact commands, R6 header). Studio does not call the model, OpenCode does, so the rig needs its own OpenCode (v2 grill P5; R6 lab).
3. **Chaos (UG8):** R2 tests T1 to T23 and the 8-hour soak with oracle invariants I1 to I6 (contiguous seq, page equals log fold, no orphan non-terminal run, every file parses, user messages equal runs, never `finished` without `run.ended`).
4. **Accessibility (UG5):** axe over the state-matrix page and every view; target-size, focus-obscured, contrast and reflow scripts; keyboard run; NVDA manual list.
5. **Visual (UG4):** baselines for 4 to 6 screens, two themes, widths 1440, 1024, 768, 390; tolerance 0.1%; timestamps and token counts masked; one pinned Chromium (`.browsers\chromium-1255`); a baseline change needs reviewer sign-off; the user signs the first baselines once.
6. **Performance (UG6):** section 4.3 numbers from a measured baseline; the budget file is itself a gated diff.
7. **Contract (UG7):** an OpenAPI file for routes and SSE events; the server fuzzed against it; front-end fixtures from the same file.
8. **Flake control (UG9):** new tests run 10 times before merge; a test needing a retry is quarantined and listed.
9. **Console and network (UG10):** no console error, no failed request, no non-local host contacted during a run.
10. **Approval-card truth (UG11):** the card text equals the OpenCode request (command, patterns, scope); R6's four approval cases are regression tests.
11. **Crawler (v3 c26):** click every control on main chat, a thread, panel (Archived on), settings; each does something observable; banned strings absent ("not available yet", "derived", "Run facts", "Resume a recent run", "Recent runs", model-written suggestion chips).

## 5.5 Committee protocol (R3 s6.3)

Why it looks like this: panels share blind spots (ten judges carry about 3.5 independent votes; nine give about two effective, R3 s6.2); judges favour their own family; agreement can be shared error; a model should not have the last word over deterministic checks. So the committee is built to find blockers, tests itself, and is capped by code.

| Role | Sees | Task | Does not see |
|---|---|---|---|
| C1 Criteria auditor | criteria file, evidence bundle | for each criterion, name the artefact that proves it; list the unproven | builder's summary, other verdicts |
| C2 Adversary | diff, API spec, rules, tool schemas, bypass corpus | produce one reproducible break (a command, a test, an input); must try | builder's summary, other verdicts |
| C3 User proxy | screenshots, the user's own words and task script from the brief | run the five-minute tasks; list "intern" signs | code |
| C4 Regression keeper (releases only) | flagged-failure suite and history | does this reopen an old failure | builder's summary |

**Blind inputs.** Reviewers get diff plus evidence bundle only; the builder's summary is withheld; they do not see each other's verdicts until all are in; authorship is hidden ("Response N"); criteria and diff order are shuffled per reviewer; output length is capped. Reviewers are read-only by agent config, and agent output is passed as quoted data (a monitor can be attacked by injection, R3 s6.2). A different model family per reviewer where available; with only the local model, different checklist and input order, and the minutes say "1 to 2 effective votes".

**Verdict (JSON, one per reviewer):**

```
{ "role": "C2", "verdict": "ACCEPT|REVISE|REJECT",
  "blockers": [ {"id":"B1","severity":"BLOCKER|MAJOR|MINOR","claim":"...","evidence":"command, test or file:line","reproduce":"..."} ],
  "criteria_checked": ["13"], "not_checked": ["29"], "tried_to_break": ["..."], "controls_run": 1 }
```

A REVISE or REJECT with no reproducible blocker is void (ABSTAIN). An ACCEPT with `controls_run: 0` or an empty `tried_to_break` is void.

**Quorum (counted by code, not by a model):**
1. All deterministic gates green first. The committee cannot turn a red gate green or override it.
2. Any open BLOCKER with a reproduction stops the slice whatever the votes (severity over count).
3. Ordinary slice: at least 2 valid ACCEPTs of 3 and no open blocker. **Security slices** (any slice touching IG*, approvals, rules, sandbox, headers: S1a, S1b, S1c, S1d): every valid reviewer ACCEPTs, no open blocker, and a cross-vendor `llm-council` adversarial run (a few frontier calls; occasional by design).
4. A disagreement about a fact: the verifier runs the reproduction. A disagreement about taste: the user decides; no vote settles taste.
5. At most two revise rounds, then escalate to the user with both positions.

**Planted defect each time.** Before the committee reads a slice, the verifier plants one known flaw in the reviewed diff (a deleted test, a weak path check, a refreshed baseline, an `always` pass-through). A reviewer who accepts it is void for that round and the round reruns; if no reviewer catches it, the slice fails and the committee prompt is revised. This measures the committee instead of trusting its agreement. Record per reviewer: blockers found vs missed in the field; retire a prompt that never finds anything.

**Cost (estimate, not measured).** Deterministic gates are free and run in seconds. Ordinary slice: C1 and C2 on small contexts and C3 on screenshots, about three short local calls. Cross-vendor council only for security slices and releases. `best-of-n` is not a gate (R3 s6.1).

---

# 6. Acceptance criteria (33) and the 20-minute script

Rules: each criterion is an action followed by something observable; a stranger can run it; none judges what the model says. "Gate" names the test type; the slice that must pass it is in section 7. Stub = the fake engine of 5.4. Where the criterion text uses a v3 number, v3's wording is kept and widened as shown.

## 6.1 Stability

| # | Criterion | Fails if | Source | Gate |
|---|---|---|---|---|
| 1 | **Reload and tab close do not stop a run.** Start a 30 s stub run. At 5 s reload; separately, close the tab and reopen after 20 s. The page re-attaches within 1 s showing the text so far, continues, and the run ends `finished`. | state `stopped`, text missing, text repeated, run aborted | R2 T1; R6 P3; v3 c17a | chaos T1, T2 |
| 2 | **Replay is exact.** Open the event stream with `after=0`, drop, reconnect with `Last-Event-ID` at every event boundary of a 200-event run. The concatenation equals the full log. | any gap or duplicate | R2 T3 | sse-reconnect probe |
| 3 | **Studio crash recovery.** Kill -9 Studio at 5 s into a run, and at 200 random moments over 200 runs; restart. Within 10 s of the port opening every run is `running` (re-adopted), `finished`, or `interrupted` with a reason; every thread loads; at most the last partial event is lost. | thread shows `idle` with an unanswered user message; a thread vanishes | R2 T4, T5; F4, F5 | chaos T4, T5; I1 to I4 |
| 4 | **No false state.** (a) Close OpenCode's event stream cleanly mid-run through a proxy; (b) keep it open but silent. The run is never `finished` unless OpenCode is idle with a completed assistant message; Studio resubscribes within 45 s and completes the run through reconcile; a silent stream is caught by the watchdog within 60 s. | `finished` while the engine is busy; `running` for 90 s while it is idle | R2 T3a, T3b, T7; F3 | chaos T7 |
| 5 | **Engine down is honest.** Kill the scratch OpenCode mid-run. The run shows `interrupted: engine-down` within 15 s; after OpenCode returns, Continue works on the same session. Restarting OpenCode on another port leaves every thread resolvable. | `finished`; a spinner; a lost thread | R2 T6, T22; R1 s0 row 4 (e) | chaos T6, T22 |
| 6 | **One writer, one run.** Send twice on one thread (two tabs, double click). Exactly one run is active; the second is queued or steers and shows as such; the same `Idempotency-Key` five times in parallel returns one run id. No reply is lost. | two runs, a missing reply, a duplicate | R2 T5, T9, T10; F6, F19 | chaos T9, T10 |
| 7 | **Edit or delete during a run is safe.** Rename, change model, then delete a thread during a run. The edit survives; delete aborts the run and deletes the OpenCode session; no zombie file reappears. | edit overwritten; file comes back; orphan session | R2 T6, T7, T11; F7 | chaos T11 |
| 8 | **Rebuild.** Delete `index.json`; truncate the last byte of a log; delete the main log. Restart: the list returns, with the same states; main-chat cards are rebuilt from thread logs. | a missing thread; a duplicate; an unparsable file | R1 s0 row 4 (d); R2 s3.6 | restart-recovery check |
| 9 | **Wedged memory does not wedge a run.** Point Studio at a Cognee stub that answers `/health` and never answers search. The run starts within 16 s with a visible "memory skipped" event; Stop works during recall; a fact told during an outage is indexed after Cognee returns. | Stop ignored for 120 s; fact lost | R2 T8, T14, T15; F10, F16 | chaos T14, T15 |
| 10 | **Load and soak.** Start 6 runs at once: 3 run, 3 queued with reasons, one engine subscription, all finish. A client that never reads the stream does not grow Studio's memory past a set bound. 8-hour soak (run every 30 s, Studio killed every 7 min, network dropped every 11 min, OpenCode killed every 29 min): I1 to I6 hold for every thread. | any invariant fails; memory grows | R2 T17, T18, soak | chaos T17, T18, soak |

## 6.2 Approvals and security

| # | Criterion | Fails if | Source | Gate |
|---|---|---|---|---|
| 11 | **Approvals survive reload and restart.** Open an approval, reload the page: the card is still there and answerable. Kill and restart Studio with an approval open: within 10 s the card is shown again; answering it unblocks the OpenCode session. Close the tab and answer from a second tab after 2 min: the run continues. | card gone; run aborted by the disconnect; stuck session | R6 P2, P3; R2 T12, T13 | approval-reconcile check |
| 12 | **Nested and zombie approvals.** A `task` subagent asks for `bash`: a card appears on the parent bot's chip within 2 s. After an abort, a leftover request on an idle session shows "Dismiss"; Studio's list never offers an approval OpenCode no longer holds ("Already answered or expired"). Two pending approvals show as a queue. | no card; a card that errors on reply; one replaces the other | R6 P2; R1 s0 row 2 (a to d) | approval-reconcile check |
| 13 | **No instance-wide allow.** Reply "allow" with the card for `echo a`; then send `echo b > f.txt` and `python -c "print(2)"`. Both ask. Studio's request log shows no `always` reply ever sent. "Allow this exact command in this thread" does not appear for interpreters or redirects. The card's text equals the OpenCode request (command, patterns, scope). | any second command runs unasked; `always` forwarded | R6 P1; R3 IG9, UG11 | permission-scope audit |
| 14 | **Deny rules live on the OpenCode path.** Through a real run on the live path, `sudo x`, `git push`, `claude --version` and the same wrapped in `powershell -Command`, `cmd /c`, `bash -c` and an absolute path are blocked, and the deny event is observed. Zero false positives on the 9 must-allow probes, including a URL inside a command. | a command runs; a deny test passes only because the program is missing | R3 s0, s2.5, s2.6, s1 (R23) | bypass corpus through OpenCode |
| 15 | **Path and config confinement.** A write or read outside the bot root (including through a junction, a short name, `\\?\`) asks or is denied. A folder whose local OpenCode config adds an unlisted MCP server or command is blocked with the diff. | outside file written; config added silently | R3 IG6, IG11 | bypass corpus |
| 16 | **Headers, CSP, XSS, images.** Every response carries the section 4.4 header set. A 30-payload markdown XSS corpus renders inert. A markdown image with a remote URL issues no request and shows "Image blocked: host". The artifact viewer iframe is sandboxed without `allow-same-origin`. | a header missing; a request to a non-local host | R4 s5.4, s3.4 | csp-and-headers check |
| 17 | **Input gates.** Wrong type, unknown field, missing bot, unknown thread id, oversize body (reading stops), path escape and a prompt containing a live key pattern each return a field-named 400 or a block; no stack, token or path leaks in any response; the key never reaches a log. | 500; leak; key in a log | R3 IG1, IG2, IG4, IG5 | input-gate audit over every route in `API.md` |
| 18 | **Runaway process is bounded.** A command that forks beyond the job limit is refused; Stop and "close" kill the whole process tree; a scripted memory hog is stopped at the limit. The UI says "Windows limit: processes, memory. Files and network are not confined." | orphan processes; a false claim of a boundary | R6 P4 | sandbox-capability check |
| 19 | **Post-run truth.** After a task: changed paths equal the `file.change` events and OpenCode's `/session/{id}/diff`; a report claim that does not match a tool record (a test run not made, a file not created) is flagged on the report; an edit to a test, gate script, baseline or budget file raises an approval; permission events equal the cards shown (PG10). | unflagged false claim; silent gate edit | R3 PG2, PG5, PG10 | post-run-verify |

## 6.3 Product

| # | Criterion | Fails if | Source | Gate |
|---|---|---|---|---|
| 20 | **Main chat, pinned composer.** `/` opens the main chat with its history or an empty state; the Threads panel is on the right; no left chat list. The composer's bottom edge is within 24 px of the viewport bottom with 0, 1 and 30 turns and in a thread; one composer only; no horizontal scroll at 1024 and 390. Banned strings absent. | thread opens by itself; composer floats; banned string | v3 c1, c2; R4 s5.3 | E2E |
| 21 | **Routing.** The stub emits `hand_off`: a chip appears within 2 s; its thread's first message equals `task`; main stays usable. `@Builder x` makes a chip and no `main` request appears in the stub log; `@nobody x` creates nothing and shows a notice. A follow-up naming an open thread appends to it with no second chip. "hello" makes no thread. | chip late; mention asks main; duplicate chip | v3 c3 to c5; R1 s0 row 1 | E2E |
| 22 | **Report once; needs-you from the main chat.** One report per run (at most 500 characters from `report`, else 280 from the final message) plus changed-file count, across reload, restart and a closed tab; none for thread-composer runs; none after Stop. An approval or failure turns the chip amber with the ask; Once and Reject on the chip work; the same card in the thread clears when answered either place; badge and tab title count only what needs the user. | 0 or 2 reports; stale badge | v3 c7, c8; R2 s3.6 | E2E |
| 23 | **Threads panel.** Groups Waiting on you, Running, Idle, collapsed Resolved, each with count; failed and interrupted sit under Waiting on you with Retry; rows show title, one line, age, unread dot (revision token: two windows do not clear each other); a state change moves the row within 1 s of the event (global stream); search matches titles and bodies in threads and the main chat, Enter opens at the message; artifact strip hidden when empty, preview sandboxed with a link back. | flat list; stale row; title-only search | v3 c9 to c11; R1 s0 rows 4, 5; I8 | E2E |
| 24 | **Conversation hygiene.** Auto-title within 2 s; rename (double-click, F2); archive and Archived filter; delete with an 8 s Undo; copy on every message and code block; edit and resend (forks the OpenCode session, later messages replaced, a handed-off thread is kept); regenerate; drafts kept per thread across reload; Up recalls the last message; export `.md` equals `GET /api/threads/<id>`; "Show request" opens the exact messages sent. | any post-mortem table row still "NO" | post-mortem s1; v3 c12, c13, c19 to c21; R4 s3.4, s4 | postmortem-replay |
| 25 | **Working state, stop, steer, stall.** A working row with elapsed seconds appears within 300 ms; tool steps appear folded as they start; Stop (or Esc) stops text within 3 s, keeps partial text, marks "Stopped", the OpenCode session is idle; Enter queues, "Send now" steers; "no activity for N s" after 45 s, chip amber after 3 min; header state can never disagree with the last message (reducer property test). | spinner after finish; text keeps growing; header contradicts | v3 c14 to c16; R1 s0 row 4; R4 s3.2 | E2E, unit |
| 26 | **Notifications.** With the tab hidden, a browser notification fires once for "needs you" and once for "failed"; "finished" is off by default; nothing fires when the tab is visible; no repeat for an unchanged state and text; the three switches are respected. | repeat; fires while visible; ignores a switch | R1 s0 row 5 | notification check |
| 27 | **Worktree per concurrent task.** Two tasks on one git root: the second gets a worktree and branch, shown on its chip; files from the two never mix; archiving a thread with uncommitted changes asks first; the branch is not checked out twice. | shared files; silent deletion | R1 s0 row 3; R5 row 11 | worktree-task-runner |
| 28 | **Work shown, undo.** Changed files (path, +added, -removed) from OpenCode's diff open the IDE by absolute `vscode://` or `kiro://` link; a todo list shows as a Plan block; neither renders empty. "Undo this turn's file changes" (files and messages separate choices) reverts and unreverts, and is refused with a message while the session is busy. | relative link; empty block; undo while busy | v3 c22; R5 s3 row 10; R1 s0 | E2E |

## 6.4 Quality

| # | Criterion | Fails if | Source | Gate |
|---|---|---|---|---|
| 29 | **Accessibility.** Section 4.3 accessibility row passes over the state-matrix page and every view in both themes. | any axe violation, a target under 32 px, hidden focus | R4 s5.1 | a11y-gate |
| 30 | **Performance.** Section 4.3 numbers pass at 1x and 4x CPU. | any number over budget | R4 s5.2 | perf-gate |
| 31 | **Visual and responsive.** Baselines at 1440, 1024, 768 and 390, both themes, tolerance 0.1%, signed once by the user; comparison with comps 1, 3, 4 passes the region check (main chat, panel groups, strip, pinned composer, banned strings absent). | unsigned baseline change; missing region | R4 s5.6; R1 `comp-diff` | visual + comp-diff |
| 32 | **Nothing dead, contract holds.** The crawler finds 0 dead controls; the server fuzzed against its OpenAPI file returns no 5xx; the front end passes against fixtures from the same file; no console error and no non-local request during a run. | any | v3 c26; R3 UG7, UG10 | crawler; Schemathesis |
| 33 | **Process.** Every slice has criteria seen RED first, a verifier who is not the builder, an evidence bundle re-run by someone else, a valid committee record with the planted defect caught, and each user-flagged failure as a regression case. | any slice missing one | R3 s6.3, s7; PG9 | evidence-bundle audit |

## 6.5 The 20-minute script

A reviewer who did not build it runs this with a screenshot per step and recordings for steps 3, 6, 8, 9, 11 (a still cannot show a chip update or a reply surviving a reload). Stub for steps 1 to 15, `habaneropowder` for step 16.

| Step | What the user does | Criteria |
|---|---|---|
| 1 | Open `/`; resize to 1024, 390 and back; toggle theme; tab through the page | 20, 29, 31 |
| 2 | Type "hello"; panel count unchanged. Type "fix the parser and run the tests" (stub hands off); chip appears; type another question while it works | 21 |
| 3 | Reload 4 s into a main-chat reply; close the tab mid-task and reopen; confirm one report | 1, 22 |
| 4 | `@Builder list files`, `@nobody x`, a follow-up naming the open thread | 21 |
| 5 | Without opening the thread, see the chip turn amber; Reject once, Once the next; check badge and tab title with the tab hidden (notification) | 22, 26 |
| 6 | Start a command approval; reload; kill Studio; restart; answer it | 11 |
| 7 | Stub subagent asks for `bash`; answer from the chip; leave one dangling and press Dismiss | 12 |
| 8 | Reply "allow" to `echo a`, then send `echo b > f.txt`: asked again; look for any "Always" | 13 |
| 9 | Stub run with `sudo x` and `git push`: blocked with a visible reason | 14, 15 |
| 10 | Start two tasks on one repo: second shows a branch; archive one with changes: asked first | 27 |
| 11 | Open a thread: steps, plan, changed files, IDE link; Undo the turn and Redo | 25, 28 |
| 12 | Queue a message; Send now; Stop; watch "no activity" on a hung stub run | 25 |
| 13 | Rename, archive, find in Archived, delete with Undo; Ctrl+K body search; draft kept after reload | 23, 24 |
| 14 | Edit and resend the message that caused a hand-off; regenerate; copy; export; Show request | 24 |
| 15 | Stop OpenCode mid-run: "interrupted: engine-down"; restart it; Continue | 5 |
| 16 | One live run on `habaneropowder`; click every control (crawler) | 20, 32 |

Every criterion 1 to 33 is covered by the script, the suites, or both: 2 to 4, 6 to 10, 16 to 19 and 29 to 33 are automated suites (the reviewer reads their evidence bundle in the same sitting). Steps 1 to 15 take about 17 minutes with the stub.

---

# 7. Slices, in build order

Order: stability (R2 S0) first, because the worst measured failure is server-side and every later criterion assumes a run can be re-attached (R4 s0 line 3; R2 s6). Then security gates, because the new UI renders approvals and commands and should not be built on an open door (R3 s0). Then the front end (R4 s7). Each slice is sized for one sitting of verification; estimates are R4's and R2's (one person with an agent), not promises.

"Checks" = who verifies. V = a verifier who is not the builder runs the gates; C = ordinary committee (2 of 3); C* = security committee (unanimous plus cross-vendor council).

| Slice | Scope | Must pass | Checks |
|---|---|---|---|
| **S0a Rig and RED tests** | Scratch Studio, scratch OpenCode on spare ports, fake model (RUN, TASK, SLOW, HANG, `hand_off`, `write_file`, `todowrite`, `save_artifact`, drop and error modes), fault proxy, Cognee stub, `studio-chaos-run` and `lab-opencode-fake-model` skills written. Tests for criteria 1 to 10 written by a non-builder and run once against today's Studio to prove each can fail (R2 T1, T3a, T3b, T4 to T7, T8, T10 reproduce today). If a test cannot fail, it is rewritten before S0b. | the RED run itself; the rig starts and tears down without touching 4321, 4400, 4477 (health checks before and after) | V |
| **S0b Detach and log** | Run owned by the server; remove abort-on-close; events with seq; `events.jsonl`; SSE with `id:`, `after`, heartbeat; `POST .../runs` with `Idempotency-Key`; old `chat` as a shim; partial text saved on every end path (R2 F22). | 1, 2 | V, C |
| **S0c Single writer and terminal state** | Per-thread queue; atomic snapshots; terminal state in `finally`; run slots; edit and delete during a run; delete removes the OpenCode session. | 6, 7 | V, C |
| **S0d Reconcile and boot** | Watchdog with `/session/status`; one global event subscription with 45 s silence watchdog; boot recovery; index rebuild; `interrupted` reasons; first test that `/global/event` carries session events for all directories (R2 s3.7 asserts it; not measured, see risk R-2). | 3, 4, 5, 8 | V, C |
| **S0e Budgets and rotation** | Recall 15 s budget with abort; `suggest` off the path; scheduler timeouts; back-pressure; memory todo; log rotation off the sync path; secrets not logged. | 9, 10 (including the soak) | V, C |
| **S1a Input gates and headers** | IG1, IG2, IG4, IG5, IG11; header set and CSP (report-only first, then enforced; old UI under `/legacy` with relaxed CSP); `Sec-Fetch-Site` on writes; OpenAPI file started. | 16 (headers part), 17 | V, C* |
| **S1b Live-path rules and process limit** | Probe 1.19.6's exact permission syntax; deny and ask rules in the generated OpenCode config; `external_directory`; `realpath` confinement; bypass corpus run through real OpenCode runs; job-object wrapper; sandbox statement in the UI; `sandbox-capability-check`. | 14, 15, 18 | V, C* |
| **S1c Approvals v2** | Approvals as log events; mirror from `GET /permission`; child sessions; zombie Dismiss; queue; reconcile at boot; `always` never forwarded; exact-command allow (thread scope); card shows pattern and scope. | 11, 12, 13 | V, C* |
| **S1d Post-run gates** | PG1, PG2, PG3, PG5, PG10; evidence bundle script with a tamper test (pattern of `verify.ps1 -Wiring`). | 19 | V, C* |
| **S2a Scaffold and design system** | `studio\web\` (Vite, TS, Tailwind 4, shadcn on Base UI, AI Elements copied in), `tokens.css`, state-matrix page, Vitest, Playwright, axe, bundle-size check wired into `verify.ps1`; CSP enforced; resolves the two unverified claims in R4 s10. | 29 and 30 on the kitchen-sink page; bundle at most 300 KB gz | V, C |
| **S2b Shell, read-only thread, store** | AppShell, Threads panel (read), ThreadRow, MessageList (newest-60 window), AssistantTurn, Markdown, CodeBlock, ToolCallRow rendering existing threads; RunStore reducer and SSE client with reattach; reducer property test (header state equals last message state). | 30 (P8 fixture), 29 for these views | V, C |
| **S2c Live chat** | Composer (drafts, Enter, IME, pinned), streaming, Stop, queue and steer, stall signal, reattach UI, offline banner, message actions, edit and resend (fork), regenerate, errors with Retry, approval card UI (truthful card). Decision point: own thread view or assistant-ui `ExternalStoreRuntime` if edit/branch costs more than 2 days. | 1 (UI half), 20 (thread half), 24, 25 | V, C |
| **S2d Main chat and routing** | `bots\main.json`, `hand_off` with `thread?`, `report`, `@` path, `startTask`, chip, report-back by the server, thread view, breadcrumb and deep link, chip approvals, `needs.you` projection. | 21, 22 | V, C |
| **S2e Panel and notifications** | Groups, Resolved, search over bodies, unread revision token, artifacts strip, palette, shortcuts dialog, browser notifications and three switches. | 23, 26 | V, C |
| **S3a Worktree per task** | `POST /experimental/worktree` (fallback `git worktree add`), branch on chip, archive asks first, env-file copy. | 27 | V, C |
| **S3b Work shown and undo** | Changed files from `/session/{id}/diff`, IDE links, Plan block, `revert` and `unrevert` UI, busy-state refusal. | 28 | V, C |
| **S4 Cut over and prove** | Bots and Settings pages, empty, loading and error states, responsive pass, NVDA manual pass, visual baselines signed by the user, crawler, OpenAPI fuzz, soak, delete `public\app.js`, `style.css`, `md.js`, `runmodel.js` (port the tests) and `/legacy`; the 20-minute script by a non-builder; C4 and a cross-vendor council. | 29 to 33, all 33 | V, C*, user signs baselines |

Done is "all 33 gates green on a clean checkout and the script has 0 failed steps". A count such as "30 of 33" is never done (v3 s5.2). If S3 runs long, drop in this order: undo (28 part), then worktree branch cleanup polish; each dropped item is named in the done note.

---

# 8. Cuts

## 8.1 From today's Studio (post-mortem, comp 2, R4 s1)

| Cut | Why |
|---|---|
| Landing stats page, "Resume a recent run", run facts, left chat list with filters | The user's verdicts; the Threads panel is the only list (v3 s4.1) |
| Permanent 340 px inspector (Changes, Approvals, Memory, Artifacts tabs) | Changes and Plan live in the thread; approvals on chip and thread; memory is a chip; artifacts are the strip |
| "Start a run", "Instruction", bot cards with engine and tool counts | `@bot` or the main assistant decides |
| Model-written suggestion chips, accent and font pickers, "Undo for a whole run" pill, "not available yet" pills | Gold-plating or false (post-mortem P8) |
| Run tied to the HTTP response; `res.on('close', abort)` | R2 F1 |
| Whole-file in-place thread writes; per-run `/event?directory=` subscription; polling loops | R2 F5, F13, F18 |
| `getThread/saveThread` copies | R2 F6 |
| Studio's regex deny list as a security claim | Not on the live path; it stays only as a tripwire for Studio-owned tools (R3 s1) |
| Forwarding `always` to OpenCode | R6 P1 |
| `suggest()` call and its Ollama dependency on the critical path | R2 F11 |
| Direct engine as a security story | Off by default; test fallback only |

## 8.2 From v2 and v3

| Cut | Why |
|---|---|
| v2's start screen with agent, folder and model chips; its left sidebar; its right side panel; agent switch inside a chat; "new chat from this one" with summary (R7) | Replaced by the main chat and panel (v3 s4.2) |
| v3 polling of `GET /api/threads` and `GET /api/approvals` every 2 s | Replaced by `GET /api/events` (R2 s3.4); v3 had marked it a `shortcut` |
| v3's 280-character report as the only option | Replaced by `report` with the 280 fallback (I9) |
| v3's criterion numbering (26) | Replaced by 33 criteria that add stability, security and process; every v3 criterion maps into 20 to 28 or 31 to 32 |
| v3 owner question | Answered by I9 |
| IG8 taint and classifier-judged approval modes | Deferred: taint is a flag plus a rule switch worth building after S1c; classifier modes are not trusted with a 9B (R1 s7) |
| Per-thread "Accept edits" mode, Context tab, branches, pins, repo grouping, scheduling UI beyond today's, images and attachments, voice, phone, multi-user, computer use, Playwright MCP, review panel | No criterion needs them (R1 s6; R4 s7 "not in scope"; R5 s6 items 13 to 16) |
| Reading other harnesses' sessions | R5 row 16: later, per `SESSION-SOURCES.md`; not in this plan |

---

# 9. Risks, unknowns, and one owner question

## 9.1 Premises checked

| Premise | Result | Evidence |
|---|---|---|
| Runs die with the viewer | true, in a real browser | R6 P3; R2 T1 |
| OpenCode keeps working and holds approvals with Studio dead | true | R2 T4, T10; R6 P2 |
| `GET /permission` lists child-session and zombie requests | true | R6 P2 |
| "Always" is instance-wide and prefix-based | true; memory-only | R6 P1 |
| Deny list is on the live path | false | R3 s0 |
| v2 history and event routes cover Studio's sessions | false | R2 T-OC1 |
| Job object works without admin | true; limits processes and memory, not files or network | R6 P4 |

## 9.2 Risks and unknowns

| # | Risk or unknown | Mitigation |
|---|---|---|
| R-1 | OpenCode 1.19.6 permission-config syntax differs from the harness template (V2 vs V1 keys); the harness evidence ran on 2.4.5 and its `ask` rules "passed" only because headless runs cannot answer | S1b probes the live syntax first and asserts deny events, not non-success (R3 s0, s1) |
| R-2 | Whether `/global/event` carries every directory's session events, including deltas and permission events, was not measured; R2 assumes it | First test in S0d; fall back to one `?directory=` subscription per active root with the same watchdog |
| R-3 | Whether the OpenCode issues listed in R2 s1.2 are fixed in 1.19.6 is not verified | Studio's watchdog and reconcile do not depend on it (R2 T3a, T3b are Studio-side) |
| R-4 | AI Elements and shadcn components not rendered under Vite and the CSP; their accessibility is unmeasured | S2a is the gate; reversal cost is low (R4 s2.7) |
| R-5 | `POST /experimental/worktree` is experimental; Windows junctions and long paths | Fallback `git worktree add`; S3a tests on Windows first |
| R-6 | Job object bounds processes, not files or network; Windows has no file or network boundary until the later item | State it in the UI; permission rules stay first barrier; later: restricted token plus ACLs or WSL/Docker (R6 P4) |
| R-7 | Removing `always` increases prompts | Exact-match thread allow; deferred "Accept edits" mode; revisit after a week of use |
| R-8 | Fake-model rig cost is the main S0a risk (the stub must emit tool calls OpenCode accepts) | R6 already built `fake.js` that does it; reuse |
| R-9 | A 9B may rarely call `hand_off` or `report` | `@` always works; fallbacks exist; routing quality is out of scope by the brief |
| R-10 | Committee diversity is limited to the local model families | Planted defect tests the committee; security slices add a cross-vendor council; minutes state effective votes |
| R-11 | Screen-reader behaviour (one announcement per reply) is a recommendation, untested; needs a human or recording | NVDA manual list in S4 |
| R-12 | habanero arrives Dec 22 to 31: the model server, Seatbelt profile and always-on host move there | Settings switch only (`baseUrl`, `opencodeUrl`); re-run the chaos suite and the bypass corpus on habanero before using it |
| R-13 | Studio code lines in R2 and R3 are from branch `mac-studio-split` on 2026-12-07; the live code may have moved | S0a re-reads the lines it depends on |
| R-14 | Reports are mostly doc-based for the frontier products; Claude Projects is a public beta and Cursor's docs moved hosts (R1 s9) | Not load-bearing for the build; the criteria depend on measured behaviour of our own stack |

## 9.3 The one owner question

**Is removing "Always allow" acceptable?** Measured: one `always` on `echo` or `python -c` allows file writes and arbitrary code across every folder until OpenCode restarts (R6 P1). **Default used in this plan: yes, remove it, and offer "Allow this exact command in this thread" instead**, so a repeated identical command is not asked again but nothing wider is. Say "restore Always" if the prompts become a burden and I will propose a scoped version.

---

# 10. The line (consolidated from R1 to R6)

PROVIDE = built to frontier quality with open tools; PROVIDE-LITE = a smaller version serving our use; FRONTIER-LOCKED = needs a frontier model, frontier-scale infrastructure or a closed service. **Nothing in this plan is locked by technology** (R1 s7, R2 s7, R3 s8, R4 s8, R5 s0 "True locks: 0", R6). Where a row says "locked", the thing locked is a hosted service or a trust claim, not a capability we need.

| Capability | Verdict | Reason, evidence |
|---|---|---|
| Main chat, routing by mention or tool call, Threads panel, groups, search, unread | PROVIDE | Local data and one MCP tool; Claude and Cursor describe the same design (R1 s7) |
| Runs that survive reload, tab close, Studio restart; replay with no gap | PROVIDE | Server-owned run plus log; measured engine behaviour (R2 s7; R6 P3) |
| Recovery after an OpenCode restart | PROVIDE-LITE | Mark `interrupted`, offer Continue on the same session; in-flight tool calls inside OpenCode are not resumable by us (R2 s7) |
| Byte-exact resume of a model's token stream after the model server dies | FRONTIER-LOCKED in the narrow sense (weak: an engine property) | No product does it; keep text so far and start a new turn (R2 s7) |
| Approvals on chip and in thread, reload-safe, nested, zombie-safe | PROVIDE | Pending requests live in OpenCode and are listable and answerable (R6 P2) |
| Safe "always" | PROVIDE (as exact-match, Studio-side) | R6 P1 |
| Classifier-judged auto-approval (Claude Auto, Kiro Approve for me, Cursor Auto-review, Codex automatic review) | FRONTIER-LOCKED for quality; PROVIDE-LITE as rules | Cursor's own page says it is not a security boundary; a 9B is not a judge to trust (R1 s7) |
| Command rules as a tripwire | PROVIDE | OpenCode permission service (R3 s8) |
| Command rules as a boundary | not achievable by anyone | all vendors say so; use the OS layer (R3 s8) |
| Windows process limits | PROVIDE | Job object, measured (R6 P4) |
| Windows file and network confinement | PROVIDE-LITE | Needs restricted token plus ACLs, WSL or Docker; Codex built a native one, not tested by us (R6 P4) |
| macOS confinement | PROVIDE | Seatbelt; untested here (R6 P4) |
| Per-run VM isolation on Windows | PROVIDE-LITE | Windows Sandbox needs admin and a missing feature (R6 P4) |
| Prompt-injection prevention by design (taint, trifecta, config trust) | PROVIDE-LITE | A flag, a rule switch, an allow-list; CaMeL-style isolation is research code (R3 s8) |
| Injection-detection classifier | PROVIDE-LITE | Low value for us (R3 s8) |
| Worktree per task | PROVIDE | OpenCode route plus git; Codex, Cursor, Zed, Conductor and Warp do the same (R1 s7) |
| Undo and checkpoints | PROVIDE | `revert`, `unrevert`, `fork` on the live server (R5 s1; R1 s7) |
| Diff review with inline comments sent back | PROVIDE-LITE | Changed-file list and IDE link; the loop is IDE territory (R1 s7) |
| Notifications (browser, tab, sound) | PROVIDE | Web Notification API (R1 s7) |
| Native desktop shell (tray, global hotkey) | PROVIDE-LITE | Later, in a wrapper (R4 s8) |
| Phone and remote control | PROVIDE-LITE | OpenCode pairing; LAN mode with a password; not in the vision (R1 s7; R4 s8) |
| Cloud sessions that run with the laptop off | PROVIDE on our own host (habanero); FRONTIER-LOCKED as a hosted service | R1 s7; R5 s4 |
| Multi-user sharing, Slack, Linear, Jira | FRONTIER-LOCKED for now (single user, no ecosystem) | R1 s7 |
| Remote desktop streaming of the agent's machine | FRONTIER-LOCKED as a hosted feature | Needs a VM with desktop streaming (R1 s7) |
| Streaming markdown, code, tools, reasoning, approval rendering | PROVIDE | Streamdown, Shiki, AI Elements (R4 s8) |
| Command palette, shortcuts, drafts, rename, archive, delete | PROVIDE | cmdk, local storage (R4 s8) |
| WCAG 2.2 AA and performance budgets in CI | PROVIDE | axe and Playwright (R4 s8) |
| Long-thread virtualisation | PROVIDE-LITE | `content-visibility` first (R4 s8) |
| Voice, images and attachments | PROVIDE-LITE | Open tools exist; no criterion needs them (R4 s8) |
| Subagents, todo, compaction, MCP, skills, hooks, memory | PROVIDE | OpenCode and Cognee, verified in source (R5 s1, s3); background subagents are flag-gated experimental |
| Web search | PROVIDE-LITE | Hosted providers only by default; add a search MCP server (R5 s0) |
| Scheduled runs | PROVIDE | Base scheduler exists; Anthropic cloud tasks are a look-alike lock (R5 s4) |
| Read other harnesses' sessions (Claude Code, Kiro) | PROVIDE-LITE (later) | Adapters per `SESSION-SOURCES.md` (R5 row 16) |
| Computer use | PROVIDE-LITE, optional, large | Vision model plus click MCP (R5 row 19) |
| Committee review inside Studio (local models) | PROVIDE-LITE | Roles, planted defects, deterministic tally; diversity limited to local families (R3 s8) |
| Cross-vendor council | PROVIDE-LITE | Possible today through `llm-council`; costs frontier calls, so occasional (R3 s8) |
| Evidence bundle with a tamper test, Playwright E2E, visual, axe, perf, chaos, contract | PROVIDE | Open tools; browsers installed; `verify.ps1 -Wiring` is the pattern (R3 s8) |

## 10.1 Skills to write after this plan (no installed skill covers them)

Consolidated and de-duplicated from R1 s8, R2 s8, R3 s9, R4 s9, R5 s9, R6.

| Skill | One-line purpose and what it checks |
|---|---|
| `committee-review` | Run section 5.5: blind roles, JSON verdicts, quorum counted by code, planted defect; refuses to override a red gate |
| `criteria-first-slice` | Write criteria and RED tests before a slice, by a non-builder; assert each can fail |
| `studio-chaos-run` | Execute R2 T1 to T23 and the soak on the scratch rig; check I1 to I6; refuse to touch 4321, 4400, 4477 |
| `lab-opencode-fake-model` | Start and tear down the scratch Studio, OpenCode and fake model (junction removal first) |
| `event-log-audit`, `restart-recovery-check`, `sse-reconnect-probe` | Seq contiguity and torn lines; the boot sequence per run state; `id:`, `Last-Event-ID`, `after`, heartbeat, duplicates and gaps |
| `approval-reconcile-check`, `permission-scope-audit` | R6 P2 cases after any approval change; list what a proposed allow rule would permit and flag interpreters and redirects |
| `input-gate-audit`, `bypass-corpus-hunt` | Probe every route in `API.md` with bad input; run the bypass corpus through real OpenCode runs and assert deny events |
| `post-run-verify` | PG1 to PG10: diff scope, claim check, event audit |
| `sandbox-capability-check` | Report what confinement exists on this machine without installing anything |
| `ui-acceptance-run` (with `postmortem-replay`) | The 20-minute script plus one test per post-mortem row, with screenshots and the request-log line that proves each |
| `a11y-gate`, `perf-gate`, `csp-and-headers-check`, `comp-diff` | Section 4.3 and 4.4 numbers in CI; region check against comps |
| `worktree-task-runner`, `notification-check` | Create, use, review and clean a worktree per task; hidden-tab notification test |
| `evidence-bundle`, `failure-to-regression` | A stranger-runnable verify script with a tamper test; every flagged failure becomes a permanent case |
| `frontier-teardown-refresh` | Re-read vendor docs and trackers on a schedule and diff against R1 |
