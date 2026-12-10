# Studio v3: one main chat, bots as threads, a Threads panel

Date 2026-12-07. Author: Gatekeeper worker. Plan only: no code, no edits outside this file.
Builds on `PLAN-studio-v2.md` (26 criteria, 6 slices, 7 routes; its section 7 is the current v2), `GRILL-PLAN-studio-v2.md`, `POSTMORTEM-studio.md`, `QOL-RESEARCH.md`, `studio/qa/QA-REPORT.md`, `studio/API.md`, `studio/WIRING-EVIDENCE.md`, `memory/API.md`.
Studied for the model: comp 4 (Claude: main chat, task chips, Threads panel), comp 1 (Kiro Crew chat), comps 2 and 3, and Kiro Crew's `work-ledger.md` (a front-desk chat hands items to worker sessions; the worker's report comes back as a short record, not its transcript).
Skills applied: `serennovas-plan-grill` (section 7), `serennovas-trivalidate` (section 7), `serennovas-quality` (tests per slice), `serennovas-design` (layout, states).

**Fixed from before:** OpenCode is the only engine, Cognee is the memory (both proven). Studio runs beside an IDE and never builds an editor, diff view or file tree. Model answer quality is never a criterion. Edit and resend discards later messages. Paste and drop images stay out.

**Words.** **Main chat** = the one conversation the page opens on. **Bot** = an agent (`bots\<id>.json`). **Thread** = one conversation with one bot (API: thread). **Task** = a thread that the main chat started. **Turn** = one user message and the reply. The UI says "main chat", "thread", "task", never "run" or "instruction".

---

# 1. The interaction model

## 1.1 In plain words

1. The page opens on the **main chat**. There is one. The user types a message there.
2. The **main assistant** (a bot named `main`) reads it. It either answers in the main chat, or hands the work to one bot. A bot is handed work when the job needs files, commands or a long run.
3. The user can force the choice by typing `@Builder ...`. Then the named bot gets the task and the main assistant is not asked.
4. When a bot takes a task, the main chat shows a **chip**: "Builder started: Fix the parser". The chip shows the bot's state (running, waiting, done) and opens the bot's thread.
5. The bot works in **its own thread**: every step, tool call, approval, changed file and plan item is there. The user can type in that thread to talk to the bot directly.
6. When the bot finishes, a short **report** is posted in the main chat: the first 280 characters of its last message, the number of changed files, and "Open thread".
7. If a bot needs the user (an approval, or it failed), the chip in the main chat turns yellow and says what is asked. The user can answer an approval right there.
8. The **Threads panel** on the right lists every thread in three groups (Waiting on you, Running, Idle), each row with one line of status and its age. It has search and an Artifacts strip.

## 1.2 Sketch (1440 px)

```
+-------------------------------------------------------------+----------------------------+
| Studio  [main chat v]                      [export][gear]    | [Threads 1] [Context] [+]  |
|                                                             | [ Search threads   Ctrl K ]|
|  You                                          09:12         | Artifacts v                |
|  fix the parser and run the tests                           | [thumb][thumb][thumb] >    |
|                                                             |                            |
|  Main  09:12                                                | Waiting on you . 1         |
|  That needs files and commands, so I gave it to Builder.    |  (!) Fix the parser    2m  |
|   [ Builder: Fix the parser   * running  > Open ]  <- chip  |      Allow write a.js?     |
|                                                             | Running . 1                |
|  You                                          09:14         |  (o) Index the notes   5m  |
|  what is a CHUNKS search?                                   |      reading memory/API.md |
|  Main  09:14                                                | Idle . 3                   |
|  It returns the top stored passages, without an LLM call.   |  ( ) Plan the demo     1d  |
|                                                             |      Plan saved; 4 steps   |
|  Builder reported  09:20                                    |      [thumb][thumb]        |
|  Parser fixed and 12 tests pass. 2 files changed.  [Open]   |  ( ) Cleanup notes     3d  |
|   [ Builder: Fix the parser   done  > Open ]                |      Removed 6 stale files |
|                                                             |                            |
| +---------------------------------------------------------+ |                            |
| | Message the main chat, or @bot to hand off...      [^]  | |                            |
| +---------------------------------------------------------+ |                            |
|  + /   habaneropowder   6.1k / 32k                          |                            |
+-------------------------------------------------------------+----------------------------+
```

Open thread (click a chip or a row): the middle column swaps to the thread. The Threads panel stays.

```
+-------------------------------------------------------------+----------------------------+
| < Main chat   Fix the parser . Builder . model . running     | Threads panel (same)       |
|  You: fix the parser and run the tests   (from main chat)   |  the open row is marked    |
|  Builder: Looking at the files...                           |                            |
|   > Listed .  16 entries      > Read parser.js              |                            |
|  [!] Allow write_file a.js?   [Once] [Always] [Reject]      |                            |
|  Plan: [x] read  [ ] edit  [ ] test                         |                            |
|  Changed files: a.js +4 -1 -> (opens in IDE)                |                            |
|  Builder is working... 12s                        [Stop]    |                            |
| +---------------------------------------------------------+ |                            |
| | Message Builder...                                 [^]  | |                            |
| +---------------------------------------------------------+ |                            |
+-------------------------------------------------------------+----------------------------+
```

At 1024 px the panel is closed; a button with the waiting count opens it as a drawer. Only one composer is ever on screen (the main chat's or the open thread's).

## 1.3 The router: how a request is routed

**Rule chosen: two steps, no classifier.**

1. **Mention wins, by code.** If the message contains `@<bot>` and `<bot>` matches an existing bot id or name (case-insensitive), the server starts a task for that bot with the rest of the message as the task text. No model is asked. An `@name` that matches no bot stays plain text and shows a one-line notice, and the message goes to step 2.
2. **Otherwise the main assistant decides, by one tool call.** The main assistant is a normal bot (`bots\main.json`) on the same OpenCode path. Its tools are `remember` and one new Studio MCP tool, `hand_off({ bot, task, title })`. The tool description lists each bot's name and one-line description. Its instructions say: answer yourself when you can; call `hand_off` once when the job needs files, commands or long work; name the best-fit bot. `hand_off` returns at once ("task started in thread T"), so the main assistant never waits for the bot and the main chat stays free.

**Why this and not something else**

| Choice | Verdict | Reason |
|---|---|---|
| Mention by code | kept | Deterministic, testable with no model, and it is the user's override when the model routes badly |
| Main assistant's own tool call | chosen | Reuses the proven path (`studio_<bot>` MCP via `/mcp/<bot>`, `server.js:475`); the hand-off is a visible event the UI can test; no extra model call |
| A separate classifier call on every message | rejected | Adds one 20 to 60 s model call before every reply on habaneropowder, and a second place that can be wrong |
| A keyword rule ("file", "run", "fix") | rejected | Fails silently on plain language; no way to explain a wrong choice |
| Always hand off to a default bot | rejected | Makes every question a thread; the panel fills with noise |

**Known limit** (comment in code: `shortcut: routing quality is the model's; upgrade to a rule table if hand_off is rarely called`): a weak local model may never call `hand_off`. Tests check the mechanism with the stub (the stub emits the call), never whether the model chooses well. The `@` path always works.

**Cap:** at most 3 hand-offs per user message (stops loops). A hand-off to the `main` bot is refused.

## 1.4 What each part shows

| Part | Shows | Never shows |
|---|---|---|
| **Main chat** | User messages, main assistant replies, task chips, reports, working row while the main assistant answers, inline approval buttons on a waiting chip, composer with model chip and context meter | Tool steps of a bot, bot transcripts, "Resume a recent run" |
| **Chip** | Bot, task title, state word (running / waiting: the ask / done / failed / stopped), Open. Updates in place (one chip per task, not one per state) | A second copy on state change |
| **Report** | Bot name, first 280 chars of its final message, changed-file count, Open | A model-written summary (owner question, section 7) |
| **Thread** | Header with breadcrumb "Main chat", title, bot, model, state; messages; folded steps; approval cards; Plan block (only if a todo list exists); Changed files (only if files changed); working row; Stop; composer to talk to the bot | A side panel, an editor, a diff |
| **Threads panel** | Groups, one-line status, age, unread dot, search, Artifacts strip | Main chat (it is the page itself); archived threads unless the Archived filter is on |
| **Context tab** | **Not built.** No criterion needs it. The context meter sits on the composer. The tab and its place stay out until one does (YAGNI). The `+` button is "New main chat" (archives the current one, opens a blank one; memory carries over) | |

**Waiting on you** holds: an open approval, a failed run, an interrupted run. The row's line is the ask ("Allow write a.js?") or the error ("Failed: OpenCode is down. Retry"). The panel badge counts this group only.

---

# 2. Criteria (26)

Rules for every criterion: a stranger runs it on the live page in a real browser at 1440x900 dark (1024x768 where stated). No criterion judges what the model says. Tests run against a stub model (deterministic, Ollama-compatible, can emit `hand_off`, `write_file`, `todowrite`, `save_artifact` calls, can be slow or drop) with its own request log, on a second Studio with its own `STUDIO_DATA`. One live pass on habaneropowder. Source tags: `v2-n` = v2 criterion n (kept or reworded); `NEW` = from comp 4 and the brief.

| # | Criterion (action, then observable result) | Fails if | Source |
|---|---|---|---|
| 1 | **Opens on the main chat.** Load `/`. The main chat shows its history (or an empty state "Message the main chat, or @bot to hand off"). The Threads panel is on the right with a count badge. There is no left chat list and no "new chat" screen. | A thread opens by itself; a left sidebar of chats exists; the strings "Resume a recent run", "Run facts", "Start a run", "Instruction" appear | v2-1 reworded |
| 2 | **Pinned composer.** In the main chat (empty, 1 turn, 30 turns) and in a thread, the composer's bottom edge is within 24 px of the viewport bottom. Nothing overlaps the last message. At 1024x768 there is no horizontal scroll and the panel is closed behind a button. Only one composer is on screen. | Composer rises with short content; overlap; horizontal scroll; two composers | v2-2 |
| 3 | **Main answers itself.** Send "hello" (stub replies in text only). The reply shows in the main chat. The panel's thread count and the thread list do not change. | A thread or chip appears | NEW |
| 4 | **Hand-off by the main assistant.** Send a message for which the stub emits `hand_off({bot:"builder", task, title})`. Within 2 s of the call a chip "Builder: <title>" appears in the main chat and a row appears in the panel (Running). The new thread's first user message equals `task`. The main chat accepts the next message while the task runs. | No chip; chip only after the task ends; main input blocked; task text differs; more than 3 threads from one message | NEW |
| 5 | **@mention forces the bot.** Type `@Builder list files`. A chip appears; the stub's request log shows no request for the `main` bot for that message. The task text is "list files". `@nobody x` creates nothing, shows a notice, and goes to the main assistant. | Main assistant is asked; mention text left in the task; unknown name creates a thread | NEW |
| 6 | **Chip opens the thread; back returns.** Click the chip: the middle column shows the thread with its full steps and a breadcrumb "Main chat". Click it (or Esc): the main chat returns at the same scroll position with the unsent draft intact. Direct URL `/#t/<id>` opens the same thread after reload. | Thread opens in a new page; scroll or draft lost; deep link opens the main chat | NEW |
| 7 | **Report-back once.** When a task's run finishes, within 2 s a report appears in the main chat: at most 280 chars taken from the bot's final message, the changed-file count, "Open". The chip becomes "done". The panel row moves to Idle with the same first line and an unread dot. Reloading, or the browser being closed at the time, gives exactly one report. A run the user started by typing inside the thread posts no report. | No report; two reports; report longer than 280 chars; report written only if the page was open; thread-composer runs report | NEW |
| 8 | **Waiting on you, from the main chat.** A task's stub calls `write_file` (agent has it on `ask`). Without opening the thread: the chip turns yellow with "Waiting: write a.js", the panel row sits under "Waiting on you" with the same ask, the badge reads 1 and the tab title starts "(1)". Click Once on the chip: the file exists, the chip returns to running. Reject: no file, the thread shows "Rejected". "Always" in the thread card stops further asks for that tool in that bot. The same card works inside the thread, and answering in one place clears the other. | Buttons only in the thread; badge stays after answering; Always asks again; a run hangs after the click | v2-17 + NEW |
| 9 | **Panel groups and status.** Seed threads in each state. Groups are "Waiting on you", "Running", "Idle", each with a count; empty groups are hidden; a failed or interrupted thread is under Waiting on you with "Failed: ... Retry". Each row has title, one line (the ask / the latest step name / the first line of the result), relative age ("2m", "1d"), and a blue dot when it finished while not open (gone after opening). A state change moves the row within 3 s with no reload. Rows are ordered newest first inside a group. | A flat list; stale status after 3 s; dot stays after opening; row without its line | v2-19 rewritten + NEW |
| 10 | **Search finds yesterday's thread.** The box in the panel (Ctrl+K focuses it) matches words in thread titles and message bodies, and in the main chat. A body-only word lists the thread with a snippet; Enter opens it scrolled to the message. A hit in the main chat opens the main chat at that message. | Title-only match; opens at the top; main chat not searched | v2-13 reworded |
| 11 | **Artifacts strip.** After a task's stub calls `save_artifact`, a thumbnail with title and age appears in the strip within 3 s; click opens a preview in a sandboxed frame (the existing `/render` route) with a link to the thread that made it. Idle rows show at most 3 thumbnails of their own artifacts. With no artifacts the strip is hidden. | Empty strip shown; preview runs script outside the sandbox; no link back | NEW (comp 4) |
| 12 | **Rename, archive, delete.** A thread gets an auto-title within 2 s of its first message (task title, else the first line, 60 chars). Row menu: Rename (also by double-click on the header title), Archive, Delete, Export. Archive hides it; the panel's "Archived" filter shows it; Unarchive restores it. Delete asks once, then `GET /api/threads/<id>` returns 404 and it stays gone after reload; deleting a running thread aborts the OpenCode session. The main chat has no Delete; `+` archives it and opens a blank main chat. | Rename lost on reload; delete with no confirm; a live run after delete; main chat deletable | v2-11, 12 merged |
| 13 | **History is sent.** Send 5 turns in the main chat, and 5 in one thread. Each shows 10 messages in order. The stub log shows the request for turn 5 carried the 9 earlier messages. "Show request" shows what Studio handed over (system prompt, model, recalled text). Report and chip messages in the main chat are in the main assistant's context as one line each ("Builder reported: ..."). | Any earlier turn missing; the main assistant never sees reports | v2-4 |
| 14 | **Live working state.** After Enter in either chat, a working row with elapsed seconds appears within 300 ms; the prompt reaches the stub within 2 s. In a thread a tool step appears folded when its `step.start` arrives and expands to input and output. The main chat shows no bot steps, only the chip. | No row; steps only at the end; spinner after `finished`; bot steps in the main chat | v2-5 |
| 15 | **Stop.** Click Stop (or Esc) in the main chat or in a thread: text stops growing within 3 s, partial text stays, marked "Stopped", the OpenCode session is idle, no file changes after the click. Stopping a task from its chip does the same, and its chip says "stopped" and posts no "done" report. | Text keeps growing; partial text removed; a "done" report after stop | v2-6 |
| 16 | **Queue and steer.** While a reply streams in either chat, Enter queues the next message as a chip under the working row with "Send now" and "Remove"; it is sent once after the reply ends. "Send now" calls steer and a `steer` marker shows. | Send disabled while working; queued message sent twice or lost | v2-7 |
| 17 | **Reload and restart do not kill work.** (a) Reload 4 s into a main-chat reply: it keeps streaming, no gap, no repeat, ends `finished`. (b) Reload while a task runs: the chip, the panel row and the thread are still live; when it ends, one report appears. (c) Kill and restart the server mid-task: the thread shows "Interrupted" with all text so far, its panel row is under Waiting on you with Retry, the OpenCode session was aborted at startup, no files change after, Retry forks before the user message once. | State becomes `stopped` on reload; chip stuck on "running" after restart; report lost or doubled; user message with no reply | v2-8, widened |
| 18 | **Errors are shown.** Dead model `baseUrl`, and OpenCode stopped: within 10 s the turn (main or thread) shows an inline error and Retry. A failed hand-off (unknown bot from the stub) shows an error line in the main chat and creates no thread. "Connection lost, retrying" shows when the event stream drops and clears when it returns. | Spinner forever; error only in console; empty thread left behind | v2-9 |
| 19 | **Drafts kept.** Type in the main chat, open a thread, type there, reload: both drafts are back in their own composers. | A draft in the wrong chat; lost on reload | v2-10 |
| 20 | **Message actions and export.** Hover or focus an agent message: Copy (Markdown source), time, model. Code blocks keep Copy. Export in the header or thread menu downloads a `.md` of that chat with roles, times, chip and report lines and tool step names; its text matches `GET /api/threads/<id>`. | Empty or HTML copy; export misses messages | v2-14, 24 merged |
| 21 | **Edit and resend, regenerate.** Edit your last message in the main chat or a thread and send: later messages are replaced (notice "Replaced 2 messages. Files already written are not undone"); Studio forks the OpenCode session before it. If the replaced messages held a hand-off, the started thread is **not** deleted: it stays in the panel and its chip is gone from the main chat. Regenerate re-sends the last user message and replaces the reply. | New message appended instead; hand-off thread deleted or run again silently | v2-15 + NEW |
| 22 | **Work shown in the thread.** After a task that wrote files, "Changed files" under the reply lists path, +added, -removed from OpenCode's session diff; each path opens the IDE by `vscode://file/...` or `kiro://file/...` (absolute). A todo list from the agent shows as an inline Plan block whose items change as `todo.updated` arrives. A thread with no changes or no todo shows neither. The main chat report shows only the count. | Relative link; empty Plan or Changes block; an editor or diff pane exists | v2-18, 26 merged |
| 23 | **Memory.** The main assistant and each bot remember per bot id. A fact told to `remember` appears in Cognee `list`; a new thread with that bot carries recalled text in the first request (stub log); the reply has a "Memory used" chip that opens it, with Forget per fact. Recall uses `CHUNKS`. Starting a fresh main chat (`+`) keeps main-bot memory. | Fact absent from the request; chip with no text; forget leaves it | v2-20 |
| 24 | **Model and context.** The composer's model chip changes only this chat's model (`GET /api/threads/<id>.model`). The meter shows used / max tokens from the last `usage` event, amber at 70%, red at 90%. A thread belongs to one bot: there is no agent switcher (to use another bot, hand off). | Global model changes; placeholder text for the meter; an agent switcher exists | v2-16 narrowed, v2-21 |
| 25 | **Slash, @ and keys.** In the main chat `@` lists bots (name and one line) and inserts the mention; in a thread `@` lists files under the bot's root (403 outside it). `/` opens /new (fresh main chat), /model, /stop. Ctrl+K focuses panel search; Ctrl+Shift+O returns to the main chat; `?` opens a shortcut sheet; Up in an empty composer recalls the last message; Esc stops. Every row, chip and message action is reachable by Tab with a visible focus ring. | A listed key does nothing; `@` shows files in the main chat | v2-22, 23 merged |
| 26 | **Nothing dead, nothing extra.** A crawler clicks every visible button and link on: main chat, a thread, panel (with Archived on), settings. Each does something observable. Banned strings absent: "not available yet", "derived", "Run facts", "Resume a recent run", "Recent runs", "Undo for a whole run", model-written suggestion chips. Never more than one composer. No Context tab, no left chat list. | Any click with no effect; banned string; an empty Artifacts strip or empty group header | v2-25 |

26 criteria. Cut from v2 as redundant or replaced: v2-1 and v2-3 (new-chat screen, agent chips on it: the main chat is the start), v2-19 (sidebar dots: now criterion 9), v2-13's Today / Yesterday / Earlier groups (the panel groups by state and shows age), v2-16's agent switch, v2-21's summary seed, and the right side panel of v2 (the thread holds Plan and Changes).

Kept without a criterion of their own, no new work: light theme and font size as today in Settings. Not tested here; if the user wants them guaranteed, add one line to 26.

---

# 3. The 20-minute script

A reviewer who did not build it runs this on the live site with a screenshot per step. Stub model for steps 1 to 14; habaneropowder for step 15 and a live repeat of 2 to 4. Screen recordings for 4, 7, 9, 10, 11 (a still cannot show a chip updating or a reply surviving a reload).

| Step | What the user does | Criteria |
|---|---|---|
| 1 | Open `/`. Look at the page, resize to 1024 and back. | 1, 2 |
| 2 | Type "hello". Read the reply. Check the panel count did not change. | 3 |
| 3 | Type "fix the parser and run the tests" (stub hands off). See the chip. Type another question while it works. | 4, 14 |
| 4 | Type `@Builder list the files` and `@nobody x`. | 5 |
| 5 | Click the chip, watch steps and the plan, click the breadcrumb back. Open `/#t/<id>` directly. | 6, 14, 22 |
| 6 | Without opening the thread, see the chip turn yellow. Click Reject, then do it again and click Once. Check the badge and tab title. | 8 |
| 7 | Wait for the report. Check one report, the chip "done", the Idle row and its dot. Open the thread: dot gone. Open the changed file link in the IDE. | 7, 9, 22 |
| 8 | In the thread, type a follow-up. No second report appears in the main chat. Queue a message while it works; Send now on another; Stop the next reply. | 7, 15, 16 |
| 9 | Reload 4 s into a main-chat reply. Start a task, reload, wait for its one report. Stop the server mid-task, restart, press Retry. | 17, 18 |
| 10 | Type half a sentence in the main chat and another in a thread, reload. | 19 |
| 11 | Press Ctrl+K, search a word only in an old thread's body; open it. Search a word from the main chat. | 10, 25 |
| 12 | Rename a thread, archive it, find it under Archived, unarchive, delete a throwaway. Press `+` for a fresh main chat. | 12 |
| 13 | Edit the message that caused a hand-off, resend. The old thread stays in the panel. Regenerate. | 21 |
| 14 | Hover messages, Copy, export. Open "Show request" on turn 5. Change the model chip. Read the meter. Type `@`, `/`, `?`. | 13, 20, 24, 25 |
| 15 | Ask a stub task to save an artifact: see the strip, open it. Tell a bot a fact, wait for memory, start a new task with that bot, open the memory chip, Forget. | 11, 23 |
| 16 | Click every control on main chat, a thread, the panel, settings. | 26 |

Every criterion 1 to 26 appears in at least one step (1:1; 2:1; 3:2; 4:3; 5:4; 6:5; 7:7,8; 8:6; 9:7; 10:11; 11:15; 12:12; 13:14; 14:3,5; 15:8; 16:8; 17:9; 18:9; 19:10; 20:14; 21:13; 22:5,7; 23:15; 24:14; 25:11,14; 26:16). Steps 2 to 14 take about 15 minutes with a stub; step 15 waits 30 to 90 s for Cognee `cognify`.

---

# 4. Cuts and keeps

## 4.1 Versus today's Studio (post-mortem and comp 2)

| Today | v3 |
|---|---|
| Opens on a stats page with "Resume a recent run" and run facts | Cut. Opens on the main chat |
| Left list of chats, filters All / Needs you / Running / Failed | Cut. The Threads panel is the only list, grouped by state |
| Permanent 340 px inspector (Changes, Approvals, Memory, Artifacts tabs) | Cut. Changes and Plan live in the thread; approvals in the chip and thread; memory is a chip; artifacts are the panel strip |
| "Start a run", "Instruction", bot cards with engine and tool counts | Cut. `@bot`, or the main assistant decides |
| Approvals inbox page, Schedule, Artifacts, Repos pages | Hidden from nav (code stays). Approvals appear where the work is |
| Suggestion chips, accent and font pickers, "Undo for a whole run" pill | Cut |
| Streaming, Stop, `md.js`, code Copy, skip link, aria labels, OpenCode wiring, approval backend, Cognee wiring, all of `API.md` | Kept |

## 4.2 Versus v2

| v2 | v3 |
|---|---|
| Start screen with agent, folder, model chips (1, 3) | Cut. Main chat is the start; folder is each bot's `root` |
| Left sidebar with Today / Yesterday / Earlier and dots (11, 12, 13, 19) | Replaced by the Threads panel (9, 10, 12) |
| Right side panel: Plan, Changes, context (18, 21, 26) | Moved into the thread; meter on the composer |
| Switch agent in a chat (16) | Cut (a thread keeps its bot); model switch kept |
| "New chat from this one" with summary (21, R7) | Cut. `+` opens a blank main chat; old one is archived and searchable; memory carries over. Drops route R7 |
| Parallel chats with dots (19) | Same need, now by tasks and the panel (4, 9) |
| Export and theme as one criterion (24) | Export folded into 20; theme kept as today, not tested |
| Slash and `@` file picker (22) | Kept, `@` is bots in the main chat and files in a thread (25) |
| 20-minute script of 16 steps | 16 steps, rewritten around hand-off, report-back, waiting-on-you |
| Kept as is: 2, 4 to 10, 14, 15, 17, 18, 20, 23 | Renumbered 2, 13 to 24; reworded only for two chats and tasks |
| New | 3 to 8, 9, 11, plus widening of 12, 17, 21 |

---

# 5. Slices, routes, tests

## 5.1 Routes needed versus `API.md`

Carried from v2 section 7, unchanged: R1 (runs belong to the server, `events?after=`, `stop`, partial text saved), R2 (`PUT` takes `title`, `archived`; `?archived=1`; delete aborts the session; `bot` switch **dropped**), R3 (rewind by OpenCode `fork`), R4 (startup marks running as interrupted; `chat {retry:true}`), R5 (`GET .../request?run=<n>`), R6 (`GET /api/files?bot=&q=`). **R7 dropped.**

New for v3:

| # | Change | Criteria |
|---|---|---|
| H1 | `bots\main.json` (instructions, tools `remember` and `hand_off`). `hand_off` added to `MCP_TOOLS` (`server.js:486`). One server function `startTask({bot, task, title, fromThread, fromMessage})` used by both the MCP tool and the `@` path: creates the thread, records the OpenCode session, starts the run, appends the chip message to the main thread. Also `POST /api/handoff` (same function) so the UI sends `@` messages without the model | 3, 4, 5, 18 |
| H2 | Thread fields: `kind` (`main` or `task`), `parent`, `line` (the one-line status), `unread`. `GET /api/threads` returns them; `GET /api/threads/main` gets or creates the main thread; `+` is `POST /api/threads/main/new` (archive and create) | 1, 9, 12 |
| H3 | Report-back by the **server** on run end: append `{role:'report', thread, run, text, files}` to the main thread once, keyed by `(thread, run)`, only for runs started by a hand-off or retry of one. It also updates the chip. No route, no model call | 7, 15, 17 |
| H4 | Main thread messages `{role:'chip'}` and `{role:'report'}`: rendered by the UI; sent to the main assistant as one line each (13). `thread.line` for waiting comes from the open approval | 7, 8, 13 |
| H5 | Artifact `meta.thread` set on `save_artifact` (the MCP call knows the bot and the thread) so the strip can link back. `GET /api/artifacts` already exists | 11 |
| H6 | `GET /api/search` also returns main-thread hits with `kind` | 10 |

Existing routes used with no change: `/api/bots`, `POST /api/threads`, `.../chat` (SSE), `.../steer`, `.../usage`, `GET /api/approvals`, `POST /api/approvals/<id>`, `/api/artifacts/...`, `/api/file`, `/api/memory/<bot>`, `/api/settings`, `/api/models`, `/api/health`.

The panel refreshes by polling `GET /api/threads` and `GET /api/approvals` every 2 s while the page is visible (`shortcut: polling, upgrade to one global SSE when there are more than 50 threads or 3 s is too slow`). Criteria allow 3 s. No global event route is planned.

Missing from the server and not built: a Context tab, any file diff, any editor.

## 5.2 Slices (6; slice 0 is v2's slice 0, reload survival first)

| Slice | Content | Ends when these pass | What its tests check |
|---|---|---|---|
| **S0 Survival spike and rig** | Test rig (second Studio with `STUDIO_DATA`, second OpenCode pinned to one version, stub model that emits `hand_off`, `write_file`, `todowrite`, `save_artifact`, slow and dropping modes, request log). R1 and R4. Specs for 15, 17 (a, c), 18 | 15, 17 (a, c), 18 | Reload 4 s into a reply: no gap, no repeat; kill server mid-reply: Interrupted, partial text kept, OpenCode idle, no file change after; Stop within 3 s; dead `baseUrl` and stopped OpenCode show error and Retry. **If the spike fails, stop and decide before anything else.** Run once on today's Studio to prove each spec can fail |
| **S1 Main chat and panel shell** | Mockup pick (A: as sketched; B: panel as drawer only; C: panel on the left); shell, main thread (H2), Conversation, Composer (send, draft, pinned), working row, Threads panel with groups and one-line status (polling), search box wired to `/api/search`, `+`, hide old pages and cut list | 1, 2, 3, 9 (without moves from approvals), 14, 19 | Page opens on main chat with the banned strings absent; composer bottom within 24 px in four states; "hello" makes no thread; seeded threads fall into the right groups with line and age; working row at 300 ms; two drafts survive reload |
| **S2 Routing and tasks** | H1, H3, H4: `bots\main.json`, `hand_off`, `@` path, chip, thread view with breadcrumb and deep link, report-back, approval on the chip and in the thread, panel moves | 4, 5, 6, 7, 8, 17 (b), 9 (moves) | Stub emits `hand_off`: chip within 2 s, task text equal, main still accepts input; `@Builder` makes no `main` request in the stub log; `@nobody` makes nothing; exactly one report across reload and restart; thread-composer run posts no report; yellow chip, Once creates the file, Reject does not; badge and tab title; cap of 3 hand-offs; hand-off to `main` refused |
| **S3 Chat management and messages** | R2, R3, R5, H6: rename, archive, delete, auto-title, search bodies, message actions, export, edit and resend, regenerate, queue and steer, "Show request", history | 10, 12, 13, 16, 20, 21 | 5-turn request log carries 9 earlier messages in main and thread; delete returns 404 and aborts the session; edit replaces later messages and leaves a hand-off thread alone; queued message sent once; export text equals the API; search opens at the matching message |
| **S4 Work, memory, extras** | R6, H5; Changed files and Plan inline, IDE links, artifacts strip, memory chip and Forget, model chip, context meter, slash, `@`, keys, shortcut sheet | 11, 22, 23, 24, 25 | Diff list equals OpenCode's `/session/{id}/diff` (shell edits count); empty blocks never render; `kiro://` and `vscode://` link text with absolute path; strip thumbnail within 3 s, sandboxed preview; recalled text in the first request; model change is per chat; meter colours at 70 and 90%; `@` outside the root gives 403 |
| **S5 Cut and prove** | Remove the cut list, crawler, trivalidation of "done", full suite, the 20-minute script by a reviewer who did not build it | 26, then all 26 | Crawler finds 0 dead controls and 0 banned strings; all specs green on a clean checkout; script report has 0 failed steps |

Specs for S1 to S4 are written by someone other than the slice builder just before that slice starts and are frozen then. A change to a criterion needs a line in the change log signed by the reviewer. Done is "all 26 specs green and the script has 0 failed steps"; a count like "24 of 26" is never done.

If S4 runs long, drop in this order: artifacts strip (11), then the Plan block (22 part), then `@` file picker (25 part). Each is named in the done note if dropped.

---

# 6. Risks

1. **The hand-off depends on a weak model calling a tool.** habaneropowder's tool use for `hand_off` is unproven. The mechanism is tested with the stub; the `@` path never depends on the model; one live attempt in step 15's pass records whether the real model hands off. If it rarely does, the fallback is a rule table (still no classifier call).
2. **Report-back and chip updates must come from the server** (H3). If they were built in the browser, closing the tab would lose them (criterion 17b). The spike in S0 sets this rule: the run belongs to the server.
3. **The main assistant's context grows** with chips and reports. Each is one line, and `+` starts a fresh main chat with memory kept. A long-lived main chat will hit the meter's red band; there is no summary seed.
4. **Interpretation:** v3 reads "same chats that will be on the sidebar" as: the Threads panel replaces the left chat list entirely. If a left list is wanted too, it duplicates the panel; criterion 1 and 26 would change.
5. **The OpenCode permission prompt blocks a task** while the user is away: the 10-minute timeout rejects it (`by: timeout`). The chip then shows "Rejected (timed out)", and the report still posts.
6. **Polling at 2 s** with a slow Studio (shared with other jobs, post-mortem section 0) may exceed the 3 s bound. Use the test rig's own server; if it fails there, switch to SSE.
7. **Artifact thumbnails** are small scaled sandboxed frames of `/render`. Eight at once may be heavy; cap at 8 in the strip and 3 per row.
8. **Scope:** no feature without a criterion. Context tab, branches, pins, scheduling UI, repo grouping and images stay out.
9. **Kiro deep link** `kiro://file/<path>` is still not click-tested (post-mortem section 7); step 7 includes one manual open.

---

# 7. Grill and trivalidation (one round)

Premises that carry the plan, and what I could check in this session:

| Premise | Verdict | Evidence |
|---|---|---|
| Studio already runs Studio-owned tools for OpenCode over `/mcp/<bot>`, so `hand_off` is one more tool | true | `server.js:475` to `486` (`MCP_TOOLS = ['remember','save_artifact']`); `scripts/opencode-config.js:24` |
| A bot is a JSON file, so a `main` bot is one more file | true | `studio/bots\builder.json` and `API.md` bots table |
| `STUDIO_DATA` exists for a test copy | true | `server.js:6` |
| Threads, approvals, search and artifacts routes exist | true | `API.md` |
| Threads have no `kind`, `parent`, `line` or `unread` today | true | `API.md` thread list returns `{ id, bot, title, created, updated, n, state, runs }` |
| A run ends when the stream closes (blocks report-back when the page is closed) | true, fixed by R1 | `API.md` `/chat` row; v2 grill |
| A habaneropowder model will call `hand_off` | not checked | Risk 1 |
| OpenCode `hand_off` MCP call can return before the task ends | not checked here | The tool only creates the thread and starts the run, then returns; test in S2 |
| Stub emits tool calls through OpenCode | not checked | S0 builds and proves it |

Trivalidation of the criteria set:
- **Contradiction** (assume a part of the model fails, find the criterion that catches it): no chip (4), duplicate chip or report (7, 17b), main blocked while a task runs (4), buttons only in the thread (8), a stuck "running" chip after restart (17c), a hand-off thread lost on edit (21), report posted after Stop (15), second composer (2, 26).
- **Contrapositive** (each element of the sketch has a criterion, or is named as cut): main chat 1, 3; chip 4, 5, 6; thread 6, 14, 22; report 7; waiting 8; panel groups 9; search 10; artifacts 11; Context tab (cut, in 1.4 and 26). v2's MUST rows that remain: streaming, stop, copy, edit, queue (13 to 16, 20, 21), approvals (8), changes and plan (22), memory (23), meter and model (24), slash, keys (25), reload (17).
- **Cases** (states): idle, running, waiting, finished, failed, stopped, interrupted. Criteria 2, 9, 14, 15, 17 are each tested in all seven; the panel's group for each is fixed in 1.4 (waiting, failed, interrupted go under Waiting on you; running under Running; the rest under Idle).

Change log: none yet. Criteria freeze when S0 ends.

---

# 8. The one owner question

**Who writes the short result that the main chat shows when a bot finishes?**

Default (used in this plan): the server takes the first 280 characters of the bot's final message. No extra model call, works when the page is closed, and cannot fail.
Alternative: the bot writes it, through a `report({summary})` tool call as its last step. Better wording, but a weak model may skip the call, and each report then needs a fallback to the default anyway.

Recommendation: keep the default; add the `report` tool later only if the excerpts read badly in daily use.
