# Studio v2: acceptance criteria, then a modest plan

**Grilled (2026-12-07)**, full record in `GRILL-PLAN-studio-v2.md` (read at commit `1c6867a`, branch `mac-studio-split`). What changed:
- Slices 9 to 6 (S0 to S5). Missing routes 13 to 7 (R1 to R7): export and the unread dot need no route, M13 is built (`STUDIO_DATA`), auto-title is built (`server.js:340`), M1+M2+M3 are one change.
- The riskiest item (a reply continues after the browser closes) is now the first slice, as a spike with its own specs, and is Studio-side only: OpenCode already runs the session by itself.
- Criterion 26 added (Plan list). Criteria 1, 4 to 9, 11, 12, 15 to 18, 20, 22 to 25 reworded so each can fail and is decidable (Ctrl+N cannot be caught in a browser tab; OpenCode, not Studio, builds the model request; recall was an LLM answer, not fact ids).
- Edit and resend uses OpenCode `fork`, not `revert` (revert can undo the user's file edits). Direct-engine text removed (engine is OpenCode only).
- Out on purpose: paste or drop images (owner question, default out), group-by-folder, pin, /undo, /export, /rename, /archive, Ctrl+Up/Down.
- Where the sections below still say "M1" to "M13", "S0 to S8" or "25 criteria", the Grilled section at the end (section 7) is the current list.

Date 2026-12-07. Author: Gatekeeper worker (not the builder of today's Studio). Report only: no code, no edits outside this file.
Read: POSTMORTEM-studio.md, QOL-RESEARCH.md, comps 1 to 3 (images), studio/API.md, memory/API.md, studio/PARITY.md. Method: `serennovas-plan-grill` (premises in section 6), `serennovas-trivalidate` (criteria check, section 6), `serennovas-quality` (journey tests, Playwright), `serennovas-design` and `frontend-design-workflow` (mockup before code, evidence by type).

Goal in one sentence: a local page where the user holds conversations with agents (many, in parallel), steers them, sees what they changed, and jumps to the IDE for everything else.

Words used: **chat** = one conversation with one agent (API: thread). **Turn** = one user message and the agent's reply (API: run). The UI says "chat" and "turn", never "run" or "instruction".

Source tags: `PM-n` = post-mortem section 1 row or section 4 missing-list item n. `QR-x` = QOL-RESEARCH row. `C1`, `C2`, `C3` = comps. `UF` = the user's own words (the brief).

---

# 1. Acceptance criteria

Rules for every criterion: it is run by a stranger on the live site in a real browser at 1440x900 dark (and 1024x768 where stated). No criterion judges the model's answer. Where a test needs to know "what the model was sent", it reads the request log (criterion 4) and never the reply text. Tests run against a stub model server (deterministic, Ollama-compatible, set as `baseUrl`) plus one live pass on habaneropowder.

| # | Criterion (action, then observable result) | Fails if | Source |
|---|---|---|---|
| 1 | **Opens on a new chat.** Load `/`. A centred "New chat" screen shows: agent, folder and model chips on the composer, and the sidebar lists chats. No chat is pre-opened and no test-run is shown as current. | Page opens an old chat; page shows run-stats cards; the labels "Run facts", "Start a run", "Instruction" or "Resume a recent run" appear (the word "running" and the tool name "Run command" are allowed). | PM-1 row "Open Studio", C3, UF |
| 2 | **Pinned composer.** In a new chat, in a 1-turn chat and in a 30-turn chat, the composer's bottom edge is within 24 px of the viewport bottom. Messages scroll above it. Nothing is drawn over the composer or the last message (no chips, no cards). At 1024x768 there is no horizontal scroll. | Composer rises with short content; any element overlaps the last message; horizontal scrollbar. | PM-1 "pinned", PM-4 item 2, C1, C3 |
| 3 | **Start a chat.** On the new-chat screen choose an agent chip, type, press Enter. The chat appears at the top of the sidebar within 1 s, and the user message shows at once. | More than 2 clicks before typing; chat missing from the list; agent picker shows engine or tool counts instead of the agent's name and one line. | PM-1 "Start a new conversation", C3 |
| 4 | **Multi-turn history is sent.** Send 5 turns in one chat. The thread shows all 10 messages in order. The stub model's request log shows that the request for turn 5 carried all 9 earlier messages (the log is the test's evidence; OpenCode builds the request, Studio cannot show it). "Show request" in the message menu shows only what Studio itself handed over (system prompt, model, recalled text). Via API, `GET /api/threads/<id>` has the same 10 messages. | Request omits any earlier turn; order differs; stored and shown differ. (Not judged: whether the answer is right.) | PM-1 "5-turn", PM-5 comp 2, PM-4 item 10 |
| 5 | **Live working state.** After Enter, within 300 ms a "working" row sits under the last message, with elapsed seconds, and the prompt reaches the stub within 2 s of Enter (Studio adds no more; the stub log has the time). A tool step appears as a folded row when its `step.start` arrives, not after the model finishes, updates when `step.end` arrives, and a click expands it to show input and output. | No row between send and first text; step rows arrive only at the end; spinner stays after `run.state=finished`. | PM-1 "See what the agent is doing", QR 1d "Tool calls shown" |
| 6 | **Stop.** While a reply streams, click Stop (or press Esc). Text stops growing within 3 s, partial text stays, it is marked "Stopped", the composer is ready, and the chat's state in `GET /api/threads` is `stopped`, OpenCode reports the session idle, and no file changes after the click (the stub keeps trying to write). | Text keeps growing; partial text removed; composer stays disabled. | PM-1 "Stop" (kept), QR 1b |
| 7 | **Queue and steer.** While a reply streams, type a message and press Enter. It shows as a queued chip under the working row, with "Send now" and "Remove". Studio holds it; after the reply ends it is sent by itself, once. "Send now" calls steer, and a `steer` marker shows in the thread (what OpenCode does with a steered message mid-reply is not checked: the test needs the marker and no lost message). | Send button disabled while working; text lost; "not available yet" text anywhere; queued message sent twice. | PM-1 row 4, PM-4 item 5, QR 3 idea 1 |
| 8 | **Reload and restart do not kill a reply.** Reload the page 4 s into a reply. After reload the same chat opens, the reply keeps streaming from where it is (no gap, no repeat) and ends `finished`. Kill and restart the server mid-reply: after restart the chat shows "Interrupted", keeps all text streamed so far (saved while streaming, not only at tool steps), no file changes after restart (the OpenCode session was aborted at startup), and "Retry" forks before the user message so OpenCode holds it once. | Run state becomes `stopped` on reload; user message sits with no reply; header says Finished with an unanswered last message; spinner with nothing behind it. | PM-1 "Reload during a reply", PM-4 item 1, PM-5 comp 2, QR 4 "Streams that die quietly" |
| 9 | **Errors are shown, not hidden.** Two cases. (a) Point `baseUrl` at a dead port and send. (b) Stop OpenCode and send. In both, within 10 s the turn shows an inline error with "Retry". A banner "Connection lost, retrying" shows when the event stream drops, and clears when it returns. | Infinite spinner; error only in console; no retry. | QR 4, QR 1g last row |
| 10 | **Draft kept.** Type text in chat A (do not send), switch to chat B, type other text, reload, then open A: A's text is back, and B's text is back in B. | Draft lost or shown in the wrong chat. | PM-1 "Keep a draft", QR 3 idea 8 |
| 11 | **Auto-title and rename.** Send the first message. Within 2 s the chat has a title taken from it (first line, 60 characters max). Double-click the title (sidebar or header), type a new name, Enter. The new name shows in both places and after reload; `GET /api/threads` returns it. | No rename control; rename not saved. | PM-1 "Rename", PM-4 item 4, QR 1a |
| 12 | **Delete and archive.** Row menu has Archive and Delete. Archive hides the chat from the list; "Archived" filter shows it; Unarchive brings it back. Delete asks once, then removes it; `GET /api/threads/<id>` returns 404 and it does not return after reload. Deleting the open chat opens the new-chat screen. | Delete only works through curl; archived chat gone for good; delete without a confirm; deleting a running chat leaves a live run (the OpenCode session is aborted and deleted). | PM-1 "Delete", PM-4 item 4, QR 1a |
| 13 | **Find yesterday's chat.** With seeded chats dated today, yesterday and 3 weeks ago, the sidebar groups them "Today", "Yesterday", "Earlier". Ctrl+K opens search; typing a word that occurs only in the body of one chat lists that chat with a snippet; Enter opens it scrolled to the matching message. | Single flat list; search matches only titles; result opens at the top of the chat. | PM-1 "Find yesterday's", QR 1a |
| 14 | **Per-message actions.** Hover (or focus) an agent message: Copy, time and model name show. Copy puts the full text in the clipboard (Markdown source). Code blocks keep their own Copy. Every message has a time. | Zero buttons in a message (today's state); copy yields HTML or empty text. | PM-1 "Copy an answer", PM-4 item 3, C1 footer |
| 15 | **Edit and resend, regenerate.** Edit your last message, change it, send: later messages are replaced by the new turn, and the old text is gone from the thread (one-line notice "Replaced 2 messages. Files already written are not undone"). Studio forks the OpenCode session before that message (no file rollback). "Regenerate" on the last reply sends the same user message again and replaces the reply. | Edit adds a new message at the bottom instead of replacing; edit on a middle message silently keeps later turns; no regenerate. | PM-1 rows "Edit", "Regenerate", QR 1b |
| 16 | **Switch agent and model inside a chat.** In an open chat with 3 messages, pick another agent with the same folder in the composer chip (agents with another folder are not offered; use "New chat from this one", because OpenCode would start an empty session). The next request (stub log) holds the 3 old messages plus the new agent's instructions. Pick another model: only this chat's model changes (`GET /api/threads/<id>.model`), other chats keep theirs. | Switch only possible from "New chat"; history dropped; global model changes. | PM-1 "Switch to another agent", PM-4 item 7, QR 1e |
| 17 | **Approve a tool call.** Ask an agent to write a file (an agent whose `write_file` is `ask`). An approval card appears inline in the conversation with the tool, the path and Once / Always / Reject. The chat's sidebar dot turns yellow. Click Once: the file exists, the turn finishes. A second try with Reject: no file, the thread shows "Rejected" and the turn ends. After "Always", the same tool in the same chat does not ask again. | Card only in an inbox page; no dot; Always asks again; run hangs after click. | PM-4 "Approval card", QR 1d |
| 18 | **See what changed, open it in the IDE.** After a turn that wrote files, a "Changed files" list under the reply (from OpenCode's session diff, so shell edits count) shows path, +added, -removed. Clicking a path opens the IDE (link `vscode://file/...` or `kiro://file/...` per the IDE setting, absolute path). The list is also in the side panel. No diff viewer, no editor, no file tree exists in Studio. | List missing or lists files not changed; link points to a relative path; Studio renders an editor or diff pane. | PM-4 "Open in IDE", QR 2 "Summary of what changed", UF |
| 19 | **Parallel chats with status dots.** Start a reply in chat A, switch to B, start one there. Each sidebar row shows a spinner while running, a yellow dot when it waits for approval, a blue dot when a reply finished while it was not open, none after it is opened. Switching never stops or pauses a reply. | A stops when you leave it; no dot; dot stays after opening. | QR 2 "Per-chat status dot", QR 4 "Switching away breaks the running chat" |
| 20 | **Memory recalled in a new chat.** In chat A tell the agent a fact and ask it to remember it (the `remember` tool). Wait for the fact in Memory list (Cognee `list` shows it; `cognify` done). Open a new chat with the same agent. The first request (stub log) holds the recalled text; the reply shows a "Memory used" chip that opens that text, and the chat's memory list (`/v1/list`) has a "Forget" button per fact that removes it (`/v1/forget`). Recall uses `CHUNKS` (0.2 s), never the 14 to 20 s `GRAPH_COMPLETION`. | Fact absent from the request; chip counts but shows nothing; forget leaves it. (Not judged: whether the model uses it.) | UF, PM-5 effect list, QR 1f "Memory across chats" |
| 21 | **Context meter and fresh start.** The composer shows "used / max tokens" from the last `usage` event. It turns amber at 70% and red at 90%. "New chat from this one" creates a new chat whose first message is a summary of the old one, with a link back to the old chat. | Meter shows "after first reply" placeholders; no number; the new chat has none of the old chat's content. | QR 3 ideas 3 and 4, PM-4 item 9 |
| 22 | **Slash and @.** Typing `/` at the start opens a menu: /new, /model, /agent, /compact (New chat from this one). Typing `@` opens a file picker from the agent's folder (typing filters); choosing inserts the relative path and the request carries the file content or path. | Menu missing; `@` lists files outside the agent's root (must be 403 or absent); a command with no effect. | PM-4 item 8, QR 2 MUST rows |
| 23 | **Keyboard.** Ctrl+Shift+O new chat (Ctrl+N is kept by the browser tab), Ctrl+K search/command palette (same box: chats and commands), `?` shows a shortcut sheet, Up arrow in an empty composer recalls the last sent message, Esc stops. Every sidebar row and message action is reachable by Tab with a visible focus ring. | Any listed key does nothing; focus invisible. | QR 2 "Command palette", QR 3 "Also worth a look", PM-1 "ArrowUp recalls nothing" |
| 24 | **Export and theme.** "Export" (built in the browser from `GET /api/threads/<id>`) downloads the chat as a `.md` file with titles, roles, times and tool step names; its text matches the thread. Dark and light switch from Settings and persist after reload with no unreadable text (contrast check on 10 sampled elements). | Export misses messages; light theme has dark-on-dark text. | QR 2 "Export", "Theming" |
| 25 | **Nothing dead, nothing extra.** A crawler clicks every visible button and link on the 4 screens (new chat, open chat, settings, agents). Each does something observable. The strings "not available yet", "derived", "Run facts", "Resume a recent run", "Undo for a whole run" and model-written suggestion chips are absent. No screen has more than one composer. No permanent right panel at 1024 px. | Any click with no effect; any banned string; side panel open on a chat with no changes, plan or approval. | PM-4 audit table, UF |
| 26 | **Plan.** Ask an agent to make a todo list (the stub emits a todowrite call). The side panel opens with the list and each item changes state as `todo.updated` arrives. A chat with no todo list never shows a Plan panel. | Panel empty or open without data; items do not update. | QR MUST "Plan or todo list" |

26 criteria. Not in the list on purpose: paste or drop images and files (owner question, default out), group by folder (one repo), model answer quality, speed in tokens per second, branching, voice, pins, scheduling UI, artifacts UI, repos page.

## The 20-minute user script

A QA reviewer who did not build it runs this on the live site with screenshots at each step (rules in section 4). Stub model for steps 1 to 14, habaneropowder for 15 and for a live repeat of 3 to 5.

| Step | What the user does | Criteria |
|---|---|---|
| 1 | Open `/`. Look at the page. | 1, 2 |
| 2 | Pick the agent "Builder" on the chip, type "list the files here", Enter. Watch the working row and a tool step appear. | 3, 5 |
| 3 | Send four more turns (the fifth refers to an earlier answer). Scroll up and down. Open "Show request" on turn 5. | 2, 4 |
| 4 | Copy turn 2's answer into the composer by Copy and paste. Hover each message. | 14 |
| 5 | Edit turn 5's text, resend. Then Regenerate. Then `/undo`. | 15, 22 |
| 6 | Switch agent to another one in the same chat; switch the model; send. Check Show request. | 16 |
| 7 | While a long reply streams, type a follow-up (queued). Click Send now on a second one. Press Stop on the next reply. | 6, 7 |
| 8 | Reload 4 s into a reply. Then stop the server by script and restart it mid-reply. | 8, 9 |
| 9 | Type a half sentence, open another chat, come back, reload. | 10 |
| 10 | Rename the chat. Archive it, find it under Archived, restore it. Delete a throwaway chat. | 11, 12 |
| 11 | Press Ctrl+K, type a word from yesterday's seeded chat body, open the result. Check the Today / Yesterday / Earlier groups. | 13, 23 |
| 12 | Ask for a file edit. Reject once, then approve once. See the yellow dot while it waits. Open the changed file link in the IDE. | 17, 18, 19, 26 (ask for a todo list too) |
| 13 | Start a reply in chat A, switch to B, start another, watch the dots, return to A. | 19 |
| 14 | Type `/` and `@`. Press `?`, Ctrl+N, Up arrow. Export the chat. Switch to light theme. Read the context meter, press "New chat from this one". | 21, 22, 23, 24 |
| 15 | Tell an agent a fact, wait for memory to finish, open a new chat, Show request, open the memory chip, Forget it. | 20 |
| 16 | Click every button on the four screens. | 25 |

Every criterion 1 to 25 appears in at least one step (1:1; 2:1,3; 3:2; 4:3; 5:2; 6:7; 7:7; 8:8; 9:8; 10:9; 11:10; 12:10; 13:11; 14:4; 15:5; 16:6; 17:12; 18:12; 19:12,13; 20:15; 21:14; 22:5,14; 23:11,14; 24:14; 25:16). Steps 2 to 14 take about 15 minutes at the speed of a stub model; step 15 waits for Cognee `cognify` (30 to 90 s).

---

# 2. Gold-plating to cut or hide

Reasons are from the post-mortem section 4 audit unless stated.

| Today | Action | Reason |
|---|---|---|
| Permanent 340 px right inspector (Changes, Approvals, Memory, Artifacts tabs) | Cut. Replace by a slim drawer that opens only when the chat has changed files, a plan or an open approval | "No files changed" on every screen; took 24% of width from the conversation |
| "Run facts" block (Engine, Instructions sent, Model calls, Model time) | Cut from the page. The numbers that help move to "Show request" | Debug data for builders |
| "Undo for a whole run: not available yet" pill | Cut | Permanent dead control |
| "derived" tag, "Show details" toggle, 8-fact run header | Cut. Header = title, agent chip, model chip, state | Describes the implementation; adds one line |
| Run summary card after Q&A ("0 files, 0 commands") | Cut. Replace by the "Changed files" list, shown only when files changed | Zeros |
| "Resume a recent run" card grid and "Other runs that are running" under the composer | Cut | Duplicates the sidebar; floats the composer; hides suggestion chips |
| Model-written suggested replies | Cut, and remove the extra model call (`suggestions` setting off, route stays) | Noise ("Thanks for the summary") |
| Model strip with "after first reply" placeholders | Replace by the context meter (criterion 21) | Placeholders are noise; meter is a MUST |
| Accent and font pickers in Settings | Cut. Keep theme (dark/light), font size, IDE choice, default model | Serve no job |
| Repo grouping in list | Hide (one repo). Return only if there are 2+ folders | No value at 1 repo |
| Filters All / Needs you / Running / Failed | Replace by the status dots; keep one "Archived" filter | Not needed at under 20 chats |
| Schedule page, Artifacts page, Repos page, Inbox page | Hide from the nav (code and routes stay). Approvals live in the chat | Before-the-core features (PM-4: GOLD for now) |
| Memory tab as a page | Replace by the chip in a chat (criterion 20) | Zero facts used in the post-mortem session |
| Language: "run", "Start a run", "Instruction", "Bot for this run" | Rename: chat, turn, "Message", agent | PM-5 P5, comps 1 and 3 |
| Design-pass tooling (`design-passes/`, concepts A/B/C, contrast and focus audits) | Not part of v2 acceptance. Keep files, run nothing | Process, not product (PM-4) |
| New-chat "bot card" with path, engine and tool count | Replace by agent chip: name, emoji, one-line description | PM-1 row 2 |

Kept as is: streaming and Stop, `md.js` Markdown with tables, code-block Copy, skip link and aria labels, the OpenCode engine wiring, the approval backend, and the backend routes in API.md.

---

# 3. The modest plan

## 3.1 Layout

One screen, three columns. The middle is the conversation and it is the only part that is always there.

```
+--------------------+-------------------------------------------+-----------------+
| [+ New chat] Ctrl N|  Title (rename on dblclick)   agent  model|  Side panel     |
| [ Search  Ctrl K ] |                                           |  (closed unless |
|                    |  You            09:12                     |  there is a     |
| Today              |  list the files here                      |  plan, changed  |
|  o Fix parser   <- |                                           |  files or an    |
|  * Notes (running) |  Builder  model  09:12     [Copy][...]    |  approval)      |
|  . Plan (needs you)|  Here are the files...                    |                 |
| Yesterday          |   > Listed .  16 entries   (folded)       |  Changes        |
|  . Idea dump       |                                           |   a.js +4 -1 -> |
| Earlier            |  Builder is working... 12s     [Stop]     |   b.md +9    -> |
|  . ...             |  Queued: "also check tests" [Send now][x] |  Plan           |
| Archived (3)       |                                           |   [x] step 1    |
|                    |                                           |   [ ] step 2    |
| Settings           +-------------------------------------------+  Context 6k/32k |
+--------------------+ [+] Message Builder...              [Send]|                 |
                     | Builder v  alonzo-anthologies v  model v  6.1k/32k tokens   |
                     +-------------------------------------------+-----------------+
```

- **Sidebar** (260 px): New chat, search box (opens the Ctrl+K palette), chats grouped Today / Yesterday / Earlier with a status dot each, an Archived entry, Settings. Row menu: Rename, Archive, Delete.
- **Conversation**: header (title, agent chip, model chip, state), message list, working row, queued chips, inline approval cards, "Changed files" under the reply that made them.
- **Composer** (pinned): multi-line box, `+` for @ file, send, chips for agent, folder, model, and the context meter. Same composer on the new-chat screen (comp 3): empty centre, one line "Start a chat with ...", and the chips; no side panels.
- **Side panel** (300 px, right): appears only when the open chat has a plan, changed files or an open approval, and can be closed. Closed at 1024 px width by default. It holds Plan, Changes (links into the IDE), and the context line. It is a drawer; nothing in it is needed to hold a conversation.
- **Settings** (one small page): theme, font size, IDE (VS Code / Kiro), default model and `baseUrl`. **Agents** (create or edit instructions and tools) stays as it is today, reached from Settings, because criteria 3 and 16 need agents to exist; it is not redesigned.

Mockups first (`frontend-design-workflow`): slice 2 starts with 2 or 3 HTML mockups of this layout (A: as above; B: sidebar collapsed to icons; C: conversation only with a slide-over sidebar), checked in at 1440 and 1024 for the user to pick from. The picked mockup is the visual spec. Recommendation: A.

## 3.2 Components (vanilla JS, as today; reuse `md.js` and the existing SSE parser; no framework change)

| Component | Does | Criteria |
|---|---|---|
| `Sidebar` | list, groups, dots, row menu, archived, search entry | 11, 12, 13, 19 |
| `NewChat` | agent, folder, model chips + composer | 1, 3 |
| `Conversation` | message list, stick-to-bottom with a "Jump to latest" button, batched rendering (once per animation frame) | 2, 5 |
| `Message` | Markdown, actions row, edit mode, "Show request" | 4, 14, 15 |
| `WorkingRow`, `StepRow` | live state, folded tool steps | 5 |
| `Composer` | draft, queue, chips, `/` and `@` menus, history, context meter | 7, 10, 21, 22, 23 |
| `ApprovalCard` | inline Once / Always / Reject | 17 |
| `ChangedFiles`, `SidePanel` | file list with IDE links, plan | 18 |
| `Palette` | Ctrl+K: chats and commands | 13, 22, 23 |
| `ErrorBar` | stream error and "connection lost" banner | 8, 9 |
| `Settings` | theme, font size, IDE, model, baseUrl | 24 |
| `MemoryChip` | recalled facts, forget | 20 |

## 3.3 Backend routes used, and the missing ones

Existing routes used (all from `studio/API.md` unless marked): `GET/POST /api/threads`, `GET /api/threads/<id>`, `PUT /api/threads/<id>` (today only `model`), `DELETE /api/threads/<id>`, `POST /api/threads/<id>/chat` (SSE), `POST .../steer`, `GET /api/threads/<id>/usage`, `GET /api/approvals`, `POST /api/approvals/<id>`, `GET /api/search`, `GET /api/bots`, `GET /api/settings`, `PUT /api/settings`, `GET /api/models`, `GET /api/file`, `GET /api/memory/<bot>` and `DELETE /api/memory/<bot>?id=` (flat store today; Cognee `/v1/list` and `/v1/forget` per `memory/API.md` once it is wired in). Events used: `run.state`, `step.start`, `step.end`, `file.change`, `plan.update`, `steer`, `approval_request`, `approval.resolved`, `usage`, `delta`, `error`, `done`.

Missing routes or behaviours (each is a server change, listed with the criterion that needs it). **This is the main build risk: the biggest ones (M1, M2, M4) change run lifecycle.**

| # | Missing | Why | Criteria |
|---|---|---|---|
| M1 | **Runs must not end when the stream connection closes** (API.md says "Closing the connection stops the run"). The run belongs to the server. Each event gets a sequence number and is appended to the thread's log before it is sent. | Reload kills the reply (PM-1, verified) | 8, 19 |
| M2 | `GET /api/threads/<id>/events?after=<seq>` (SSE): attach to a live run and replay from `seq`; when no run is live it ends at once with the stored state | Reattach after reload | 8, 9 |
| M3 | `POST /api/threads/<id>/stop` | Stop must not depend on closing the connection once M1 lands | 6 |
| M4 | `PUT /api/threads/<id>` accepts `title`, `archived`, `bot` (switch agent, history kept); `GET /api/threads?archived=1`; server sets an auto-title on the first user message (first line, 60 chars, no model call) | Rename, archive, auto-title, switch agent | 11, 12, 16 |
| M5 | `POST /api/threads/<id>/rewind { toMessage }`: cuts the thread to just before that user message (direct engine: array cut; OpenCode: its session revert if available, otherwise start a fresh OpenCode session seeded with the kept messages) | Edit and resend, regenerate, /undo | 15, 22 |
| M6 | On startup, every thread whose state is `running` or `waiting` becomes `interrupted` (new state) with its stored text kept; `POST .../chat` with `{ retry:true }` re-sends the last user message | Server restart | 8 |
| M7 | `GET /api/threads/<id>/request?run=<n>`: the messages, system prompt and recalled facts sent for that turn (the direct engine builds them; store them with the run; OpenCode: store what Studio handed over) | "Show request", and tells UI faults from model faults | 4, 16, 20 |
| M8 | `GET /api/files?bot=<id>&q=<text>`: up to 20 file paths under the agent's root, matched by substring; confined like `/api/file` | `@` picker | 22 |
| M9 | `POST /api/threads/<id>/summary`: one model call that returns a short summary; `POST /api/threads` accepts `{ bot, seed: { fromThread, summary } }` and stores a first system-style message plus a link back | New chat from this one | 21 |
| M10 | `GET /api/threads/<id>/export.md` | Export | 24 |
| M11 | `GET /api/threads` returns `archived`, `title` and `updated` (the last two exist); the unread dot is kept in the browser (`localStorage`: last seen `updated` per chat), no route | Dots | 11, 12, 19 |
| M12 | Dependency, not mine: Cognee wiring of the `remember` tool and pre-run recall (`/v1/add`, `/v1/cognify`, `/v1/search`) is being done elsewhere; v2 consumes `thread.recalled` and needs the recalled fact texts in M7 | Memory | 20 |
| M13 | `dataDir` setting (or `STUDIO_DATA` env) so a test copy of Studio can run on another port with its own data and a stub model; add only if it does not exist | Tests must not touch the live server or its threads | section 4 |

Not needed and so not planned: pin, branches, undo of file edits (the IDE's git does it), diff view, schedule UI, artifacts UI, regenerate with a different model.

## 3.4 Build order: slices, each ends with its own criteria passing

Order puts survival first (the thing that was verified broken), then the screen, then the rest. A slice is not finished until its Playwright specs pass (section 4) and the reviewer has seen it in a browser.

| Slice | Content | Ends when these pass |
|---|---|---|
| **S0 Tests first** | Write the Playwright suite from the 25 criteria, the stub model server, the seeded fixtures (chats dated today, yesterday, 3 weeks ago; a file-writing agent; a slow agent), M13 if missing. Specs are red. | All 25 specs exist and fail on today's Studio for the right reason (run once, results saved) |
| **S1 Server durability** | M1, M2, M3, M6, M4 (rename, archive, auto-title, switch agent), M11 | API-level specs for 6 (server side), 8 (server side), 11, 12 (server side) |
| **S2 Shell and conversation** | Mockup pick, then Sidebar, NewChat, Conversation, WorkingRow, StepRow, Composer (send, Stop, draft), ErrorBar, language rename, hide old pages | 1, 2, 3, 5, 6, 8, 9, 10 |
| **S3 Chat management** | Rename, archive, delete, groups, palette search, jump to match | 11, 12, 13 |
| **S4 Message actions** | M5, M7; copy, time, model, Show request, edit and resend, regenerate; queue and steer | 4, 7, 14, 15 |
| **S5 Control** | Agent and model switch; inline approvals; status dots; parallel chats | 16, 17, 19 |
| **S6 Changes and context** | Side panel (Plan, Changes with IDE links), M9, M10 not yet; context meter; New chat from this one | 18, 21 |
| **S7 Memory, commands, keys, export** | M8, M10; `/` and `@`; keyboard and shortcut sheet; export; theme; MemoryChip (after M12 lands) | 20, 22, 23, 24 |
| **S8 Cut and prove** | Remove the gold-plating list, run the crawler, full suite, the 20-minute script by a QA reviewer | 25, then all 25 together, then the script |

9 slices (S0 to S8). If S7's memory part waits on Cognee, S7 ships without criterion 20 and S8 does not close until it passes.

---

# 4. Verification plan

1. **Suite from the criteria, before the build.** Playwright (the `.browsers` copy already in `studio/`), one spec per criterion (`qa/v2/c01-...spec.js`), written in S0 by a person who will not build slices S1 to S7. Each spec has the action, the observable, and a negative check that proves it can fail (for example, 8 is run against today's Studio and must fail). A spec may only assert on DOM, the clipboard, downloaded files, URLs and API reads; none asserts on the text of a model answer.
2. **Test rig.** A second Studio on port 4322 with its own `dataDir` and a stub model server that streams fixed chunks, can be slow, can drop, and logs every request it gets (that log is how criteria 4, 16 and 20 check "what was sent"). The live 4321 is never used by the suite.
3. **Run by someone who did not build it.** The builder may run specs while building; the closing run, in S8, is by a separate reviewer on a clean checkout. Specs and criteria are frozen at S0. A change to a criterion needs a line in the plan's change log with the reason, signed by the reviewer, never by the builder.
4. **The 20-minute script** (section 1) is run by a QA reviewer, in a real browser, on the live site, once on the stub and once on habaneropowder for steps 1 to 7. Evidence by type (`frontend-design-workflow`): a screenshot per step for static states; a screen recording for steps 7 (queue), 8 (reload mid-reply), 12 and 13 (dots, approval), because a still cannot show a reply continuing across a reload. Each step in the report: what was done, what was seen, criterion ids, pass or fail. Failures are listed, not rounded.
5. **Cross-checks:** (a) a crawler for criterion 25; (b) contrast sampling for 24; (c) a 5,000-line reply and 300 code blocks streamed with no frame over 100 ms (`QR 4` freeze list), run with the stub; (d) 30 seeded chats for scroll and search speed.
6. **Trivalidation of "done"** (`serennovas-trivalidate`): before anyone writes "done", the reviewer lists claims ("all 25 pass", "every control works") and checks them by contradiction (search for a button with no effect), contrapositive (walk from the QoL must-have list back to the criteria: every MUST row maps to a criterion or is named as cut) and cases (every thread state: idle, running, waiting, finished, failed, stopped, interrupted, for each of criteria 2, 5, 6, 8, 19).

**What counts as done:** all 25 specs green on a clean checkout run by the reviewer; the 20-minute script report has 0 failed steps; the crawler finds 0 dead controls; every claim in the done note has an evidence file path; the reviewer's list of what was not checked is attached. A smoke count like "25 of 34" is never a done claim: any failing check blocks done until fixed or removed from the criteria with the reviewer's sign-off and the reason.

---

# 5. Risks and the one question

Risks:

1. **M1 and M2 (runs that outlive the connection) are the hardest change** and touch the direct engine and the OpenCode engine differently. If OpenCode cannot replay events, reattach shows stored state plus a live tail from "now" and criterion 8 for OpenCode is tested on state, not on a gap-free stream. Mitigation: S1 is first and does only this.
2. **M5 on OpenCode** (rewind): if its session revert is not usable, edit and resend on OpenCode starts a new OpenCode session seeded with the kept messages. Same user-visible result, a longer test.
3. **Kiro deep link**: `kiro://file/<path>` was never click-tested (post-mortem section 7). Criterion 18 tests the link text; one manual open in Kiro by the reviewer is in the script step 12. If the scheme is wrong, only the IDE setting's template changes.
4. **Memory depends on Cognee wiring** that is in flight (M12). Cognify takes 30 to 90 s per bot and writes are serialised: criterion 20 waits for it by polling `list`, with a 3-minute cap.
5. **Slow model, long tests:** the live pass is limited to steps 1 to 7; the rest uses the stub. Turn times of 20 to 60 s on habaneropowder are expected and are not a failure.
6. **Scope creep:** the plan has no feature without a criterion. Any new item goes through the criteria first.
7. **Shared server:** other jobs write threads into the live Studio at the same time (post-mortem section 0). The live script must use its own agent and delete only its own chats.
8. **Mockup choice** (A, B, C) can change the width numbers, not the criteria.

Grill of this plan (`serennovas-plan-grill`, one round). Load-bearing premises and verdicts:

| Premise | Verdict | Evidence |
|---|---|---|
| The server aborts a run when the stream closes | true | API.md line for `/chat`; PM-1 reload row, `50-reload-mid.png` |
| The steer route works, so the "not available yet" text is a UI fault | not checked here | API.md documents it (202/409); post-mortem says the UI claim is stale; S5 test 7 decides |
| Rename and delete have no backend gap except `title` | true for delete (route exists), false for rename (`PUT` only takes `model`) | API.md threads table |
| `plan.update` data will exist for the Plan panel | false for the direct engine, untested on OpenCode | API.md "Not sent yet" | 
| So the Plan panel is only shown when data arrives | consequence: criterion 25 forbids an empty panel; no criterion requires a plan to appear |
| Context max is available | true | `usage` event has `ctx_max` |
| Cognee gives recalled fact texts | not checkable here (service in flight) | memory/API.md `list` and `search` give text; wiring not read |
| Studio can run on a second port with its own data | not checkable: `dataDir` not seen in settings keys | M13 |

Trivalidation of the criteria set (contrapositive over the QoL MUST list): chat list (11, 12, 13 and 19); streaming, stop, markdown, copy (5, 6, 14); composer, @, slash, images (2, 22; **paste images is not in the plan**: named as cut, the research marks it MUST but the post-mortem and the brief do not use it, and no engine path is verified; re-add as one criterion if the user wants it); send while it works (7); tool calls, approvals, plan, changes (5, 17, 18); context meter and compact (21); switch model and agent, parallel chats, dots (16, 19); palette, shortcuts, export, theme (23, 24); edit and resend (15); local models (unchanged, habaneropowder via `baseUrl`); never lose history (8, 10). One MUST row left uncovered on purpose: **paste or drop images and files**. Cases check: criteria 2, 5, 6 and 8 are each tested in all of: idle, running, waiting, finished, failed, stopped, interrupted.

**The one question for the user** (evidence cannot settle it): when you edit and resend a message, should the later messages be **discarded** (what the plan does) or **kept as a branch** you can switch back to? Recommended default: discard. It is one rule instead of a version browser, the research shows branch UIs that hide old versions are a known complaint (QR 4), and branches can be added later without changing anything else.

Change log: none yet. Criteria are frozen when S0 ends.

---

# 7. Grilled (2026-12-07): current slices, routes and open question

This section replaces sections 3.3 (routes) and 3.4 (slices) where they differ. Criteria in sections 1 above are current. Evidence and verdicts: `GRILL-PLAN-studio-v2.md`.

Routes (7, all Studio-side; OpenCode 1.19.6 already provides abort, fork, diff, todo, permission reply):

| # | Route or change | Criteria |
|---|---|---|
| R1 | A run belongs to the server, not the browser: own AbortController, events with a sequence number kept in memory and appended to the thread log; `GET /api/threads/<id>/events?after=<seq>`; `POST /api/threads/<id>/stop` (calls OpenCode `/abort`); partial assistant text saved while streaming | 6, 8, 19 |
| R2 | `PUT /api/threads/<id>` takes `title`, `archived`, `bot` (same folder only); `GET /api/threads?archived=1`; delete also aborts and deletes the OpenCode session | 11, 12, 16 |
| R3 | `POST /api/threads/<id>/rewind { toMessage }` = OpenCode `fork` before that user message; Studio records the OpenCode message id of each user message | 15 |
| R4 | On startup: threads `running` or `waiting` become `interrupted` and their OpenCode sessions are aborted; `POST .../chat { retry:true }` forks, then re-sends | 8 |
| R5 | `GET /api/threads/<id>/request?run=<n>`: system prompt, model, recalled text that Studio handed over | 4, 20 |
| R6 | `GET /api/files?bot=<id>&q=<text>`: up to 20 paths in the agent's root | 22 |
| R7 | `POST /api/threads/<id>/summary` and `POST /api/threads { bot, seed }` (New chat from this one). First to drop if time runs out | 21 |

Also: recall type `CHUNKS`; Changed files read from OpenCode `GET /session/{id}/diff`. Dependency: Cognee wiring, criterion 20 only. Built already: `STUDIO_DATA` and related env vars, auto-title. Export and the unread dot need no route.

Slices (6):

| Slice | Content | Ends when these pass |
|---|---|---|
| S0 | Test rig (second OpenCode pinned to one version, stub model that emits edit, bash and todowrite calls, own data dir), R1 and R4 as a spike, specs for 6, 8, 9 | 6, 8, 9. If the spike fails, stop and decide before anything else |
| S1 | Mockup pick, shell, NewChat, Conversation, Composer (send, Stop, draft, queue), language rename, hide old pages | 1, 2, 3, 5, 10 |
| S2 | R2, R3, R5: sidebar management, search, message actions, edit and regenerate | 4, 11, 12, 13, 14, 15 |
| S3 | Agent and model switch, approvals, status dots, side panel (changes, plan), steer | 7, 16, 17, 18, 19, 26 |
| S4 | R6, R7, context meter, memory chip, slash and @, keys, export, theme | 20, 21, 22, 23, 24 |
| S5 | Cut list, crawler, full suite, the 20-minute script by a reviewer who did not build it | 25, then all 26 |

Specs for S1 to S4 are written by someone other than the slice builder just before the slice starts, and are frozen then.

Owner question (one): paste or drop images and files into the composer, in or out? Default: out (habaneropowder is not known to read images; OpenCode's file-part route is not checked). Decided earlier and kept: edit-and-resend discards later messages.

Pre-mortem to watch: each turn feeling dead for 20 to 60 s. Studio's own part is capped by criterion 5 (2 s, working row at 300 ms) and recall uses `CHUNKS`.