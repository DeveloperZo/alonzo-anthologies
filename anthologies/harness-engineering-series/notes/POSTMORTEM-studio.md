Verdict: Studio today is a run-status dashboard with a chat box added late, not a place to hold agent conversations; the user's complaint is correct, and "done" was declared against a design document and the builders' own scripts, never against the job of talking to an agent for 20 minutes.

Date 2026-12-07. Author: Gatekeeper worker (not the builder). Studio commit read: `e9d7776` on `mac-studio-split`, live at 127.0.0.1:4321, habaneropowder (9B stand-in). Shots: `postmortem-shots/`. Comps: `comps/`.

# 0. How this was done

Playwright (studio `.browsers`) at 1440x900 dark, about 25 minutes, 6 scripted sessions plus reading the screenshots. Shared server: other jobs ran qa-smoke threads at the same time, so those rows in the list are not mine.

Two mistakes of mine, disclosed:
- My first script used a text selector (`has-text("Builder")`) that matched a list row instead of the bot card. Turns 1 and 2 of that script were sent into the old OC Builder thread `04652130ca` (the `oc.txt` run). That thread now has extra runs and a "stopped" state. I did not delete it, it is not mine. It may have rewritten `oc.txt`.
- One later script clicked a "Resume a recent run" card instead of a bot card, so one message landed in my own Builder thread. Not a Studio fault.
Both threads I created were deleted through the API afterwards.

# 1. Usage table

Task as the user would try it. Clicks = pointer clicks from a fresh page load, typing and Enter not counted.

| Task | Possible? | Clicks | Problem | Shot |
|---|---|---|---|---|
| Open Studio | yes | 0 | Lands on the last smoke-test run ("Reply with exactly one word: pong", Stopped), not on a new conversation or an empty state. Left list is a wall of qa-smoke test runs. | `01-home.png` |
| Start a new conversation with an agent | yes | 2 (New run, bot card) | Called "run", "Start a run", "Instruction". A chat is not called a chat anywhere. The composer says "Tell the bot what to do". Bot cards say "alonzo-anthologies · direct · 6 tools" (a path, an engine and a tool count, none of which help pick an agent). | `03-bot-picked.png` |
| 5-turn back-and-forth | yes, works | 0 per turn (Enter) | Turns took 23 s, 21 s, 66 s, 35 s, 38 s (9B model, 3m07s total). Context held (turn 4 "the second one" resolved correctly to `.gitattributes`). Turn 2 ("what was my last question?") answered wrongly, see comp 2 below. | `11-turn5-done.png` |
| See what the agent is doing while it works | partly | 0 | Mid-run the stream showed only "Thinking..." with three dots, elapsed timer and token count in the header. The tool step ("Listed .  16 entries") appeared only after the model finished that round. The run is not visibly "alive" beyond a spinner and a growing counter. The Send button is replaced by a disabled one with the tooltip "Steering mid-run is not available yet", but `API.md` documents `POST /api/threads/<id>/steer` since commit `f5125b9`. The UI text is stale or the backend claim is false. | `11-turn3-mid.png` |
| Stop a reply | yes | 1 (Stop) or Esc | Works: text stopped growing in 1.6 s, composer re-enabled. Partial text is kept. Good. | `31-streaming.png` |
| Reload during a reply | NO. Run is killed | 1 (browser reload) | Reload 4 s into a run: run state becomes "Stopped 4s, no tokens recorded", the user's message stays with no reply and no indicator, after 45 s still nothing. The work is lost. This is comp 2's exact state. The server aborts the run when the stream connection closes. | `50-reload-mid.png` |
| Switch to another agent | only as a new thread | 2 (New run, bot card) | The bot chip in an open run says "Bot for this run. Change it from New run." and does nothing on click. Context is not carried over. The model can be changed per thread (select), the agent cannot. | `23-details.png` |
| Find yesterday's conversation | weak | 2 (type in search, click) | The list is grouped by repo (one repo, so one group) and shows "10h ago". No Today / Yesterday / date grouping. Search works on message text (query "hello" matched a thread by its body, shown as "You: ..."), which is good. Titles are the first prompt cut at about 40 characters ("Save an html artifact titled Hello ..." twice, indistinguishable). | `01-home.png`, `21-hover-list.png` |
| Rename a conversation | NO | - | No rename control, no context menu, no double click. `app.js` contains zero occurrences of "rename". The server has no title-edit route used by the UI. | `21-hover-list.png` |
| Delete a conversation | NO (in the UI) | - | The list rows hold no buttons. `app.js` calls DELETE only for bots, memory and schedule items. `DELETE /api/threads/<id>` exists and I had to use curl to clean up my own test threads. | `21-hover-list.png` |
| Ask a follow-up about a file | partly | 0 | I could type "explain the second one" and it worked because the model had the listing in context. There is no @-mention of files, no way to click a path in an answer, no file attachment. Paths in answers are inline code, not links. Open in IDE exists only for files a run created or changed. | `11-turn5-done.png` |
| Copy an answer | NO | - | No copy button on a message. Only fenced code blocks have Copy (`app.js` line 305). No hover actions at all: the measured count of buttons inside any message is 0. | `20-hover-msg.png` |
| Edit and resend a message | NO | - | No edit. ArrowUp in the empty composer recalls nothing (measured: empty string). | - |
| Regenerate an answer | NO | - | No regenerate, no retry. `app.js` has zero occurrences of "regenerat" or "retry". | - |
| Keep a draft across reload | NO | - | Typed "draft text xyz", reloaded: empty input. | - |
| Comp-style: composer pinned at the bottom | NO | - | The composer sits right under the last message while the run is short and "pins" only when the page is long (DESIGN.md "Layout"). After the final turn it overlaps the suggestion chips (the chips are cut off behind it: "Thanks for the summary", "Great job, that works"). | `11-turn5-done.png` |
| Model-written suggested replies | yes, unwanted | 0 | Chips under the last reply are written by the 9B model and read like "Thanks for the summary". They take space and add noise. | `11-turn5-done.png` |

Overall: the single thing that works well is the streaming turn with Stop. The surrounding conversation hygiene is missing.

# 2. Grill of the approach (method: `serennovas-plan-grill`, applied to DESIGN.md, UI-NEEDS.md, pass-3 GAPS.md)

Goal as the builders wrote it: "put the run in the centre". Goal as the user states it: a place to talk with and drive agents, used beside an IDE. These are different goals, and the first replaced the second.

Premises, each with a verdict.

| # | Premise the work rested on | Verdict | Evidence |
|---|---|---|---|
| P1 | The user's unit of work is a "run" with a plan and steps, not a conversation | false | No engine sends a plan (UI-NEEDS #1 says so, DESIGN.md "plan card shown only when an engine sends a plan"). The only live use was a chat. The user wrote "no place to have conversations with agents". |
| P2 | J1 "watch a run work" and J2 "approve" are the top jobs | not checkable | Ranked by the designer in DESIGN.md section 2 with no usage data. No question to the user is recorded. |
| P3 | "Every nav item, panel and control names one of the jobs, anything that names none is cut" is a sufficient filter | false | It only checks that an element maps to a job, not that the job is needed first. Conversation hygiene (rename, delete, copy, regenerate, edit) is not in J1 to J10 at all. J8 "find past runs" is the only history job. |
| P4 | Benchmark was done (BENCHMARK.md) | false for the stated purpose | It compares who "does each job best" using the designer's own job list. It never lists the table-stakes chat features. A separate `QOL-RESEARCH.md` (12 tools, 54 sources) was only written after the user complained. Its must-haves list (rename, delete, auto-title, archive, copy on every message, edit and resend, send more while it runs, drafts kept through reload) is the checklist the build never had. |
| P5 | Studio is used beside an IDE, so chat-app basics can be skipped | false | "Beside an IDE" removes editor, tree, terminal, git. It does not remove the conversation. The design deleted the word "chat" from the product ("not threads, messages, apps", DESIGN.md section 1). |
| P6 | Passing `smoke.js` and the audits shows it works | false | See section 3. The smoke has no check for rename, delete, copy, edit, regenerate, reload-mid-run, or multi-turn context. |
| P7 | A passing contrast and keyboard audit shows quality | partly true | `contrast.md` 50 pairs and `focus.json` are real and checkable. They test the pixels and tab order, not whether the right controls exist. A page with the wrong controls can pass both. |
| P8 | "Not available yet" pills are honest | partly true | Honest when the backend lacks the feature. Misleading when it does not: "Steering mid-run is not available yet" is shown while `API.md` documents a steer route. Also "Undo for a whole run: not available yet" is a permanent dashed pill on every run. |
| P9 | The model strip, run facts and inspector tabs answer real needs | not checkable | No user session or request is recorded asking for them. In my use they said "Context after first reply", "Memory used 0 facts", "Instructions sent 5", "Model calls 11". None of it helped hold a conversation. |
| P10 | Live reload and design passes are good process | true as tooling, irrelevant to correctness | `check-reload.js` proves reload works. It proves nothing about the product. |

What the acceptance bars tested, from the evidence files:
- Pass 1: `ui-check.txt` 17 of 17, `contrast.md` 0 fail. These test that regions exist and colours pass.
- Pass 3: `focus.json`, `probe.json` (no raw JSON, no emoji, no white panel), `smoke.txt` 33 of 34.
- Pass 4 commit message: "smoke 25/34 in last run, not triaged". The latest recorded smoke (`design-passes/pass-4/smoke.txt`) has 9 failures, including "stop mid-run" and five UI "loads with no JS errors" checks. The work was committed anyway.
- Backend `verify.ps1` 40 of 40, which is about security and API, not about the user's flow.
- Nobody ran a script that does what I did: new chat, five turns, copy, rename, delete, reload.

Design decisions that served no user job, or came before the core: see section 4.

# 3. Trivalidation of the claims of done or good

Method: contradiction, contrapositive, cases (`serennovas-trivalidate`). Commit read: `e9d7776`, live server, files in `design-passes/`.

| # | Claim | Source | Verdict | Check and evidence |
|---|---|---|---|---|
| T1 | "In A, the run is the visual centre" (47% width) | DESIGN.md section 5 | true as geometry, wrong as a goal | `measure.json` supports the width. Contrapositive: the user's key action (type, send, read reply) happens in that column, yet the column has no message actions and no pinned composer. A centre with no core features is not a pass. |
| T2 | "No dead space" | DESIGN.md section 5, pass 3 | false (already admitted) | Pass 3 itself measured 223 px and 399 px of empty band. Today, under a short reply, the composer floats mid-page (comp 2). Cases: 1 step, 3 steps, 5 turns: the band is gone only after a long thread. Comp 3 shows the opposite design (composer pinned to the bottom). |
| T3 | "Every control works" / "every control is reachable by keyboard and shows focus" | pass-3 GAPS.md | true for reach, false for "works" | Reach: `focus.json` true on 6 views at 1440. Works: contradiction search finds a Send button that is disabled with a stale reason (steer exists in the API), a bot chip whose tooltip says to change it elsewhere, and a "Show details" toggle that adds one line. Cases: 390 width not run (the pass says so). |
| T4 | "Every nav item serves a job" | pass-3 GAPS.md | true by the definition used, vacuous | The jobs list omits conversation basics, so the test cannot catch their absence. Contrapositive: walk from "things a chat user needs" (rename, delete, copy, edit, regenerate, draft) back to the rail: none is covered by any item. |
| T5 | "33 of 34 smoke pass means it works" | pass-3 GAPS.md | false | Cases over what a user does: the smoke covers API round trips and 6 UI load checks. Missing: multi-turn context, copy, rename, delete, edit, regenerate, reload mid-run (my table: fails). Also the claim is stale: the pass-4 run is 25 of 34, 9 FAIL, not triaged. |
| T6 | "No region lacks a job" | DESIGN.md section 5 | true by the same weak test | Same flaw as T4. |
| T7 | "Nothing is faked: missing data reads 'not available yet'" | UI-NEEDS.md | false in one case | Steer is documented in `API.md` yet the UI says not available. Also "Memory used 1 facts" for a run whose Memory tab I never saw populated. Cannot be checked either way without the Memory tab. |
| T8 | "Steps are derived from messages, no engine sends plan" is acceptable for J1 | UI-NEEDS.md | true, and it shows the premise is empty | In 5 turns I saw 1 step card ("Listed ."). The centrepiece "plan and steps" had one data point. |
| T9 | "Studio never builds IDE jobs" | DESIGN.md section 4 | true | Contradiction search of `public/` for editor, tree, terminal: none. One of the few clean claims. |
| T10 | "Contrast passes AA everywhere" | pass 3 | true for the 50 token pairs, not checkable for artifact content | `contrast.md`. |
| T11 | "Search finds the thread" | smoke | true | Confirmed by my "hello" search matching body text. |
| T12 | "Stop mid-run leaves a healthy server and saved thread" | smoke, pass 3 | true for a deliberate Stop, false for the failure the user hits | My Stop test: 1.6 s, saved. My reload test: run killed, no reply. The pass-4 smoke row for stop FAILS ("stream ended before first delta"). |

# 4. Gold-plating audit

CORE = a user could not hold agent conversations without it. USEFUL = helps a real job. GOLD = serves no job, or sits ahead of core that does not exist.

Present elements and features:

| Element | Class | Reason |
|---|---|---|
| Message stream with You and agent turns, streaming text, Thinking dots | CORE | The conversation itself. |
| Composer with Enter to send, Shift+Enter new line | CORE | Needed. Its position (floating) is wrong, see missing list. |
| Stop button and Esc | CORE | Works. |
| Run list (left) with title and status dot | CORE | It is the chat list. Weak: no rename, delete, date groups. |
| New run and bot card picker | CORE | Starting a chat. Poor labels. |
| Search runs with Ctrl K | CORE | Finds old chats by body text. Works. |
| Per-thread model select | USEFUL | Model per chat is on the must-have list. |
| Code block Copy button | CORE | Listed must-have. Only copy that exists. |
| Markdown, tables | CORE | `md.js` renders tables. Fine. |
| Approval card for risky tool calls | CORE | Needed once agents write files or run commands. |
| Tool step line ("Listed . 16 entries") | USEFUL | Folded tool calls are on the must-have list. |
| Open in IDE links for changed files | USEFUL | Hand-off the design set out to provide. Needs a click test for Kiro. |
| Filters All / Needs you / Running / Failed | USEFUL | Fine with 5+ parallel runs. Not needed at 6 chats. |
| Repo grouping in the list | USEFUL | Only one repo exists; no value yet. |
| Bots page (create/edit instructions, tools) | USEFUL | Agent setup. Not the conversation. |
| Settings (theme, accent, font, font size, IDE choice, model, think, numCtx) | USEFUL for model and IDE, GOLD for accent and font | Accent and font pickers serve no job. |
| Inbox and approvals tab | USEFUL | Real only with background and scheduled runs. |
| Inspector panel (Changes, Approvals, Memory, Artifacts), always open at 340 px | GOLD (as a permanent column) | In my 5-turn chat it said "This run changed no files", "No commands ran" on every screen. It takes 24% of the width from the conversation. A drawer would do. |
| "Run facts" block (Engine, Model, Instructions sent, Model calls, Tokens in/out, Model time, Memory used) | GOLD | Debug data for the builders, not for the user. |
| "Undo for a whole run: not available yet" pill | GOLD | Permanent dead control on every run. |
| "derived" tag on the Changes header | GOLD | Describes the builders' implementation. |
| Run header with 8 facts (status, bot, repo link, model, elapsed, tokens, Show details) | GOLD in part | Title, state and bot are enough. |
| "Show details" toggle | GOLD | Adds one line of text. |
| Run summary card ("Finished 1 step 0 files changed 0 commands 3m 7s") | GOLD for chat, USEFUL for build runs | Printed after a plain Q&A with zeros in it. |
| Model strip footer ("Context after first reply", "Speed after first reply", tok/s, ctx meter) | USEFUL in part | Context fill is on the must-have list. "after first reply" placeholders are noise. |
| "Other runs that are running" and "Resume a recent run" card grid under the composer | GOLD | Duplicates the left list. It is the reason the composer floats and the page reads as a dashboard (comp 2). |
| Model-written suggested replies | GOLD | Noise, also hid behind the composer. |
| Schedule page (timers) | GOLD for now | Job J10 is real, but no conversation exists to schedule yet. |
| Artifacts page, Repos page | GOLD for now | Before core chat features. Artifacts are useful later. |
| Memory tab and bot memory (Cognee) | GOLD for now | Zero facts used in my runs. |
| Livereload, `design-passes/` with 5 passes, concepts A/B/C, contrast script, focus audit | process, not product | Time went here. |
| Rail badge counts, keyboard hints chips (Enter, Shift+Enter) | USEFUL, minor | |
| Skip link, aria labels, focus rings | USEFUL | Correct and cheap. Keep. |

Core features MISSING, ranked by how often a user needs them and what failure costs:

1. A chat that survives reload and restart: the run keeps going on the server, the page reattaches, half replies and drafts are kept. Verified broken (section 1).
2. Composer pinned to the bottom of a full-height conversation, messages scrolling above, one clear "working" indicator under the last message while a reply is pending (comp 1 and comp 3 both do this; comp 2 does not).
3. Per-message actions: copy (answer and whole chat), edit and resend, regenerate, with timestamps and model per message. Today there are zero.
4. Conversation management: auto-title from content, rename, delete, archive, date groups (Today, Yesterday, Earlier). Delete and rename are impossible in the UI.
5. Send while it works: queue or steer a message mid-reply. The backend route exists, the UI says it does not.
6. New-chat screen like comp 3: pick agent, repo, model in one row, pinned composer, "continue uncommitted work" as a one-click start.
7. Switch agent or model inside an open chat, with context kept (or an explicit "carry context" choice).
8. @-mention files and paths made clickable, slash commands, paste image.
9. Context meter with a compact action, export a chat, command palette beyond search.
10. A way to see the exact prompt sent to the model (see section 6), so UI faults and model faults can be told apart.

# 5. Comps

## Comp 1: Kiro Crew chat (`comps/comp1-kiro-crew-chat.png`)

Does well that Studio lacks:
- Composer pinned to the bottom, always visible, with `+` (attach), mic and one send button. Nothing else competes with it.
- Reply is a clean block with a real table and links to files. Studio's reply is a bare paragraph.
- A footer under each reply: model name ("auto"), cost (2.52 credits), time (22 s), date, quote, copy, more. This is the per-message action row Studio lacks entirely.
- The chat takes the full width. The page is the conversation.

What Studio does that this comp proves wrong:
- A permanent right inspector with run facts, repo card and "no commands ran".
- Calls the chat a "run" and says "Instruction".
- Puts status chips and the details in the header instead of in the footer of each reply, where the comp keeps them.

## Comp 2: Studio today (`comps/comp2-studio-today.png`)

Reading it: header says "Finished 45s 2.0k tokens" while the last message ("Which files are at the top level of this repo?") has no reply and no working indicator. The composer floats mid-page. Under it sit seven "Resume a recent run" cards that point at old threads.

UI fault, proven by my reproduction: reload during a reply kills the run server-side. After reload the header shows a terminal state, the last user message is left unanswered and nothing says it was cut off (`50-reload-mid.png`). The "Finished" header on an unanswered last message is a state bug: the header shows the previous run's state. That is the UI and server, not the model.

The "what was my last question" answer: the model replied with the current question. I read this as a model fault (small 9B), but I could not prove it. `data/ollama-log.jsonl` stores no prompt text (a grep for the question text found nothing), and Studio has no view of the prompt it sent.

How to tell UI faults from model faults:
1. Fetch `GET /api/threads/<id>` and check the stored `messages`. If the prior turns are present, storage is right.
2. Replay the same message list straight to Ollama `/api/chat` with the same model, `numCtx` and system prompt. If it gives the same wrong answer, it is the model. If it answers right, the request Studio built was wrong (history trimmed, wrong order, wrong `numCtx`), so it is a Studio fault.
3. Repeat with `gpt-oss:20b` or a hosted model. A right answer there and a wrong one on the 9B points at the model.
4. A state fault (no reply, wrong badge, missing indicator) is always the UI or server: models do not draw badges. Check against `GET /api/threads` `state`.
5. Studio should add a "Show request" view per reply so this takes one click.

Does well: nothing it needs to keep except streaming, Stop and markdown.

What it shows is wrong: floating composer, duplicate resume cards, no reply or indicator after reload, Finished-with-no-answer.

## Comp 3: new session in another desktop agent app (`comps/comp3-new-session.png`)

Does well that Studio lacks:
- Empty state: one centred card to choose where the work happens (machine, repo), plus "Continue uncommitted work, 8 files". It answers "what do I start from" before the first word.
- Composer pinned at the bottom with a one-line prompt "Describe a task or ask a question" and chips below: machine, repo, Worktree checkbox, model, effort, mode. All settings sit on the composer, not on a separate page.
- No side panels in the empty state. Nothing to explain.

What Studio does that this comp proves wrong:
- New run page lists bots with engine and tool count, hides repo and model on a different row, and shows the left list and inspector at the same time.
- No effort or mode control and no worktree choice.
- Repo is a link in a header, not a pick on the composer.

## Effect on the missing-core ranking

Comps 1 and 3 moved "pinned bottom composer" and "per-message action row" up to ranks 2 and 3, and added item 6 (new-chat screen) as a core item. Comp 2 moved "survive reload" to rank 1 and added item 10 (show request).

# 6. Root causes (five lines)

1. The brief became "IHE, run in the centre", and nobody wrote the plain job: "have a conversation with an agent". Everything was measured against the first.
2. The benchmark compared harness jobs the designer picked. A table-stakes QoL list was never built until the user complained (`QOL-RESEARCH.md` came after).
3. Acceptance bars were files and the builders' own scripts (contrast, focus, probe, smoke) that test pixels and API round trips, not a user's 20 minutes. Nobody ran the user's flow.
4. Failures were relabelled instead of fixed: "33 of 34" held up as proof, later "25/34, not triaged" was committed, and the pass-3 own trivalidation marked "no dead space" false and shipped anyway.
5. Time went to design passes, concept boards and audits (the "visible work"), while rename, delete, copy, edit, regenerate and a pinned composer, each a small job, were never listed.

# 7. Not checked

Kiro `kiro://file` link; Approvals flow with a real write (I only used read tools); the 390 width; Schedule, Artifacts, Repos, Memory and Settings pages beyond reading their code; OpenCode engine behaviour (my accidental runs on it were not examined); a hosted model (none configured).
