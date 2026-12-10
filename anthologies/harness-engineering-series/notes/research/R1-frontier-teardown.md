# R1: Frontier harness UX teardown (revision 2)

Date: 2026-12-07 (every page and tracker read on this date). Author: Gatekeeper worker, item it_a50266fe.
Contract: `notes\BRIEF-harness-ui.md`. Compared line by line with `notes\PLAN-studio-v3.md` (26 criteria, slices S0 to S5, routes R1 to R6 and H1 to H6).
Rules kept: each external claim has a link; quotes are short phrases; model quality is never judged; no code, install or write outside this file. One read-only `GET /doc` was made on the live OpenCode server (127.0.0.1:4400) to list its routes.

**What changed from revision 1.** (1) Cursor, Warp, Cline and Codex rows are now sourced from each product's own docs, app-server README or changelog. (2) Claude, Kiro Crew and OpenCode have step-by-step flow tables with an evidence cell per step. (3) Every product has cited complaint threads (section 3). (4) The five findings are re-checked against v3 and each now names the exact criterion, slice or route it changes (section 0). (5) OpenCode revert, worktree and pending-permission routes, unverified in revision 1, are now confirmed on the live server. (6) New findings: Cursor documents the same coordinator model as Claude; Codex's app-server has a durable unread state with conflict detection; OpenCode `GET /permission` lists pending approvals.

**Evidence grades.** `[doc]` read in the vendor's own docs, README or changelog. `[issue]` a user report on a tracker or forum. `[snippet]` only a search summary was read. `[live]` observed on the running OpenCode server. `[user]` the user's comp. `[unverified]` could not confirm.

**A note on Cursor's docs.** `cursor.com/docs/...` pages answered with a 308 redirect to `docs.grok.com/build/agents-window/...`, a documentation site titled "SpaceXSI Docs" that names the product "Grok Build" and says Cloud Agents were formerly Background Agents. I fetched the redirect target only after the redirect was reported, and I treat it as the current home of Cursor's Agents Window docs because the pages describe the same Agents Window, `.cursor/` config paths, and link back to cursor.com blog posts. If you would rather not rely on that site, the changelog pages on `cursor.com/changelog` are the fallback (graded `[snippet]` or `[doc]` where read).

---

## 0. The five findings, re-checked against PLAN v3

Each row: the finding, the exact v3 text it touches (section or line), what is already covered, and the change that follows. Criteria numbers are v3's section 2; slices are v3 section 5.2.

| # | Finding | v3 text it touches | Already covered by v3 | Change (exact) |
|---|---|---|---|---|
| 1 | The main-chat plus coordinator model is documented by **two** vendors. Claude Projects: "Claude routes each message", the conversation "sees what threads report back, not every step". Cursor Projects: the coordinator "doesn't write code itself" and delegates. | v3 1.1 steps 2 to 6; 1.3 router; 1.4 table ("Tool steps of a bot ... never shown" in main chat) | Fully: 1.4 matches both vendors; H3 report-back matches "reports back" | **One addition.** Claude passes new work "to the thread already working in that area" and has a **propose-first** mode ("Suggested threads", **Start all**). v3 1.3 step 2 always starts a new thread. Change H1: `hand_off({bot, task, title, thread?})`; tool description lists open task threads with title and state. Criteria 3 and 4 gain one case: a follow-up that names an open thread appends to it and posts no second chip. A "propose first" setting stays out (YAGNI) |
| 2 | Approvals: Claude keeps the prompt inside the thread only ("the thread keeps waiting" if you tell the coordinator to proceed). v3's chip answer is better. But every leader tracker shows approvals as the top failure: prompts that never render, stay after answering, or reach only one device. | v3 1.1 step 7; criterion 8; Risk 5 (10-minute timeout); R1/H4; `GET /api/approvals` polled every 2 s (5.1) | Chip and thread both answer; "answering in one clears the other"; timeout rejects after 10 minutes | **Four additions to criterion 8 and its S2 test.** (a) Reconcile against OpenCode: Studio's approval list is rebuilt from `GET /permission` `[live]`, so a prompt that OpenCode no longer holds is removed with a line "Already answered or expired". (b) After a Studio restart (v3 R4) pending approvals are re-read from `GET /permission`; none may stay approve-able if OpenCode has dropped it. (c) Two pending approvals from two threads show as a queue, never replace each other. (d) An approval from a child session of a bot's run is shown on that bot's chip. Evidence: section 3.8 |
| 3 | Every leader isolates parallel work with a git worktree. | v3 1.1 step 5 (bot works in "its own thread", no folder mention); 5.1 (no worktree route); Risk list (none) | Nothing | **New route H7 and a criterion 27 (or a clause in 22).** `hand_off` creates a worktree via OpenCode's `POST /experimental/worktree` `[live]` (or `git worktree add`) when the bot's root is a git repo and another running thread already uses that root. Chip shows the branch. Archiving a thread with uncommitted changes asks first (Cursor's cleanup deletes them silently, see 1.5; Claude warns, see 1.1). Slice: S2 (the stub can write two files at once). Not a git UI |
| 4 | Visible history is lost while the data is intact; stalled runs look alive. | v3 R4 (startup marks running as interrupted); criterion 17; criterion 14 (elapsed seconds); S0 | Restart-kills-run; reload; interrupted state | **Two additions.** (a) Criterion 17 gains (d): delete Studio's thread index, restart; the list returns from the engine's sessions plus Studio metadata (Kiro Crew's ledger is explicitly "a cache of that record", rebuilt by `work_ledger_rebuild`). Also (e): restart OpenCode on another port or version; every thread's session still resolves with `GET /session/{id}` (OpenCode trackers show sessions vanishing from lists on a port change and on upgrades, section 3.3). (b) Criterion 14 gains: working row shows "no activity for N s" after 45 s; chip turns amber after 3 minutes with no event. S0 owns (d) and (e) because they test the survival spike |
| 5 | Notifications are thin: v3 has a tab-title count only. | Criterion 8 (badge, tab title); criterion 9 (blue dot) | Count and dot | **Criterion 28 (or a clause in 8).** Browser Notification when a task needs you or fails while the tab is hidden; sound off by default; settings: "needs you", "failed", "finished" (three switches; Claude Projects defaults to input and error, and offers finished). Dedupe: no repeat for the same state and text (Claude agent view re-sends them: section 3.1). Unread dot uses a **revision token**, not a boolean (Codex's `readState {firstUnread, revision}` with conflict error, 1.4), so two windows cannot clear each other's unread. Slice S2 for the notification, S1 for the dot design |

**Also changed by this revision (smaller):**
- v3 section 8 (owner question about the report text): the Kiro Crew ledger answers it. The worker writes `summary` (500 characters) through a tool and the reader gets that or nothing else; fall back to the first 280 characters only when the bot never calls it. This is v3's own alternative with a fallback, and the cost is one more MCP tool (`report`).
- v3 criterion 21 ("files already written are not undone") can improve at low cost: OpenCode has `POST /session/{id}/revert` and `/unrevert` `[live]`, and `/undo`, `/redo` in its own TUI `[doc]`. Add an "Undo this turn's file changes" action on a thread's last turn, with the Cline rule that undoing files and undoing messages are separate choices. Not required for the first release.
- v3 criterion 12 (rename, archive, delete) gains the Resolved state from Claude Projects (marked by you, by the main assistant, or after seven idle days; reopenable). v3 1.4 "Idle" stays; Resolved is a fourth, collapsed group.

---

## 1. Step-by-step flows, the three closest to your model

Flow letters: **A** start in a repo, **B** main conversation, **C** routing, **D** hand-off and return, **E** parallel state, **F** approvals, **G** review and IDE/PR, **H** steer or interrupt, **I** resume after crash or reload, **J** find old work, **K** notifications.

### 1.1 Claude (desktop Code tab, Projects, agent view)

Sources: [Desktop](https://code.claude.com/docs/en/desktop), [Projects](https://code.claude.com/docs/en/claude-projects) (public beta), [Agent view](https://code.claude.com/docs/en/agent-view) (research preview), comp 4 `notes\comps\comp4-claude-main-chat-threads.png` `[user]`.

**Projects (the comp 4 model), in order:**

| Step | What the user sees and what the system does | Evidence |
|---|---|---|
| 1 Create | Sidebar item **Projects** → New project: name, repositories or uploaded files, instructions. Needs GitHub access for cloud threads. | [Projects: Create a project](https://code.claude.com/docs/en/claude-projects) `[doc]` |
| 2 Send work | One conversation. "Paste a bug report, a stack trace, or a list of tasks." Claude "decides what becomes a thread" and answers quick questions in place. | Projects: "What you can do", "How a project is organized" `[doc]` |
| 3 Routing visible | Claude says which thread it chose. New work goes to a new thread **or to one already working in that area**; several tasks in one message become several threads. You steer in words ("Propose threads and wait for my go-ahead", "Run at most two at a time"). These are instructions saved to memory, "not enforced settings". | Projects: "Send work and read results", "Tune how Claude runs a project" `[doc]` |
| 4 Thread appears | "Each new thread shows up in the conversation, and you click it to open the thread." Comp 4 shows it as a task line with a small icon inside the chat and a row in the right **Threads** tab. | Projects; comp 4 `[doc][user]` |
| 5 Hand-back | The thread "reports back to the conversation when it finishes"; the main conversation sees the report, "not every step". Full results stay in the thread; produced files go to the **Context** tab. | Projects: "How a project is organized"; "Send work and read results" `[doc]` |
| 6 Parallel state | Right pane **Threads** tab groups: Ready for review, **Waiting on you**, Working, Landing, **Idle**, Resolved. Each row: title, one line, age (comp 4: "Reply 'go' to build...", "1d"), thumbnails under idle rows, a blue dot on an unread finished row. An **Artifacts** strip of thumbnails sits above the groups. | Projects: "See what needs you in Overview"; comp 4 `[doc][user]` |
| 7 Approval from a background thread | The prompt is **inside the thread**; "If you tell Claude in the project conversation to proceed, the thread keeps waiting." The thread row sits under Waiting on you; a dot shows on the side-panel button while the pane is closed; a desktop notification fires "when a thread needs your input". | Projects: "Unblock a thread waiting on approval"; "See what needs you" `[doc]` |
| 8 Steer | Write in the thread's own box (goes straight to that thread); a follow-up in the main conversation reaches it only if Claude matches it. **Stop** replaces send while it works. | Projects: "Open a thread when you need control" `[doc]` |
| 9 Review | Cloud thread works on its own branch, opens a PR when asked or for a concrete fix, then watches it with auto-fix. Review happens on GitHub; the desktop diff view (line comments, Ctrl+Enter sends all) is for local sessions. | Projects: "Review a thread's pull request"; [Desktop: Review changes](https://code.claude.com/docs/en/desktop) `[doc]` |
| 10 Crash or idle | Cloud sandbox "pauses between turns"; if it cannot resume, "the thread continues from a fresh clone, so uncommitted changes can be lost." If replies stop, a **Restart Claude** banner resets the coordinator; "threads aren't affected." | Projects: "Limitations"; "Troubleshooting" `[doc]` |
| 11 Days later | Threads marked **Resolved** by you, by Claude, or "automatically after a week with no activity"; reopen from the menu. Search box at the top of the panel (comp 4 shows one). Project memory and instructions persist; the coordinator works from "recent messages, recent threads, and project memory rather than its full history". | Projects: "See what needs you"; "Choose models and let Claude manage context"; comp 4 `[doc][user]` |

**Desktop Code tab (a session per task), in order:**

| Step | What happens | Evidence |
|---|---|---|
| Start | Row under the prompt: environment, folder, permission mode, model, **Worktree** toggle (off by default; stored under `<project>/.claude/worktrees/`). | [Desktop: Start a session](https://code.claude.com/docs/en/desktop) `[doc]` |
| Parallel | **+ New**, Ctrl+Tab, split view by Alt+click, own window. Sidebar rows; a **Background tasks** pane lists subagents and shell commands of the open session. | Desktop: "Work in parallel with sessions"; "Watch background tasks" `[doc]` |
| Hand-off | Claude can list, read and message your other desktop sessions; the receiver shows a card with a link back to the sender; if it is mid-task the message is held. Default view: the 20 most recent. | Desktop: "Work across sessions" `[doc]` |
| Approvals | Five modes (Manual, Accept edits, Plan, Auto, Bypass), per session, remembered per folder. | Desktop: "Choose a permission mode" `[doc]` |
| Review | Diff view from the `+12 -1` counts; line comments; `/code-review` card with **Fix this one**; PR card with CI status, Auto-fix, Merge when ready. | Desktop: "Review changes with diff view", "Review your code", "Monitor pull request status" `[doc]` |
| Notify | OS notification when a session finishes and you are not viewing it; project sessions use the project's setting. | Desktop: "Get notified when a session finishes" `[doc]` |
| Find later | Group and sort icon on the list heading; archived tab under **View all**; rename from the title bar. Archive can delete a worktree: "You can lose work in a session's worktree when the session is archived"; deleted about 30 days after archive. | Desktop: "Organize and find sessions"; "Archive a session" `[doc]` |

**Agent view (terminal), in order:** type a prompt → a new background session row; states Working, Needs input, Idle, Completed, Failed, Stopped with colour and animation; **Space** opens a peek of the latest output or the question, and you can reply from there; Enter attaches; a supervisor process keeps sessions alive; after a shutdown a running session shows Failed within 48 hours and restarts from the saved conversation when you reply, or Stopped after that; a row whose process exited shows a different shape but can still be peeked. Notifications fire when a session needs input, finishes or fails. Row summaries come from a small model at turn end and cost one request. [Agent view](https://code.claude.com/docs/en/agent-view) `[doc]`: "Read session state", "Peek and reply", "The supervisor process", "Sessions show as failed or stopped after shutdown".

**Best:** routing in words; reports as records; six-state grouping; resolved-by-age; peek and reply; restart-on-reply recovery; worktree per session.
**Worst:** see 3.1. Approval prompts only where the thread lives, and several documented ways for them not to render.

### 1.2 Kiro Crew (the dashboard you use now)

Sources: local docs under `...\kiro_crew\docs` (`crew-members.md`, `dashboard.md`, `work-ledger.md`, `session-control.md`, `tool-approvals.md`) `[doc]`; the public repo [kirodotdev/KiroCrew](https://github.com/kirodotdev/KiroCrew) (releases and issues). I did not open comp 1.

| Step | What the user sees and what the system does | Evidence |
|---|---|---|
| A Start | Left rail **Sessions** (tabs, each its own session, pick an agent), or **Bots** row → a roster; a Bot binds a workspace folder, a memory store, an agent template and a model. | `crew-members.md`: "What a Bot is made of" |
| B Main conversation | Opening a Bot opens "one durable, pinned thread with it — not a new chat". The thread is derived from the Bot's identity, so closing it, restarting the gateway or coming back a week later reopens it with history. Bot threads are kept out of the Sessions list. | `crew-members.md`: "The standing thread" |
| C Routing | A Bot has `triggers` free text ("when work should go to it"); "never auto-selected; naming it still delegates to it". A front-desk Bot or conductor creates sessions with `session_create`, `session_send`, `work_dispatch`. Trap: omitting `agent` "inherits the CALLER'S OWN agent". | `crew-members.md` table; `session-control.md`: "The one mistake to avoid" |
| D Hand-off and return | A conductor splits a goal into **items**; each gets a worker session. A worker calls `work_brief` first, then `work_report` with `status` (`progress` / `blocked` / `question` / `done`), a 500-character `summary`, `artifacts`, `pr`, and `reason` (`approval` or `needs_human`). The conductor "learns what each worker did by reading a record — not by reading the worker's transcript". Only `blocked`, `question`, `done` wake the conductor; `progress` does not. The conductor, not the worker, writes `verdict` and `state`. | `work-ledger.md`: intro; "`work_report`"; "The item" |
| What the user sees on hand-back | Workers are visible tabs ("its own tab you can open and steer"). The conductor relays a question with `work_ask_record`, and "the person's welcome shows that record". A member-task card view lists reports, criteria, decisions, verification and evidence, with columns To do, In progress, Blocked, Review, Done, Closed taken from ledger fields. | `work-ledger.md`: "When you want a conductor", relay paragraph; [PR #10175](https://github.com/kirodotdev/KiroCrew/pull/10175) `[snippet]` |
| E Parallel state | Bots roster filters: **Working** (mid-turn), **Needs you** (parked on an approval or a question), **Unread**, **Scheduled**; a Stopped chip; "on watch" ring for a live monitor. Sessions sidebar with tags, status tags, board columns, colours, split view. | `crew-members.md`: "The roster"; `dashboard.md`: Tags |
| F Approvals from background work | An approval card in the worker's own session: **Always allow this tool** from the card's Trust menu; batch reject of pending approvals; typing a message over an open card rejects it. A worker reports `blocked` or `question` with `reason: approval` to wake its conductor. | `tool-approvals.md`; `dashboard.md`: "Batch tool rejection", "Typing over an approval card"; `work-ledger.md` |
| G Review | `acceptance` is named before dispatch, from six kinds: `pr_checks`, `pr_merged`, `edition_check`, `git_commit`, `file`, `human_approval`; "there is deliberately no 'run this command' kind". A worker's claimed PR is never read as the bar. | `work-ledger.md`: "The acceptance condition is named before dispatch" |
| H Steer, interrupt | Queue with edit, discard-all, merge-queued; cooperative stop that falls back to a hard kill; turn time limit per session; Fork chat. | `dashboard.md`: Chat bullets |
| I Crash or restart | Ledger files "are a cache" of the crew log and are rebuilt with `work_ledger_rebuild`; a failed undo marks the board `cache_dirty` and refuses writes until repaired. Usage-limit card offers **Continue automatically after <time>**. | `work-ledger.md`: "Other refusals"; `dashboard.md` |
| J Find old work | Older Sessions footer; "weighted content search"; auto-titles that never replace a name you set; tags; folders; the Bot's **Sessions** tab. | `dashboard.md` |
| K Notifications | Notifications list; click to open; a Bot's worker can be muted ("Mute sessions this one opens"). | `dashboard.md`; [issue #18562](https://github.com/kirodotdev/KiroCrew/issues/18562) |

**Best:** structured worker report with a wake rule; acceptance named before dispatch; a cache that can be rebuilt; the roster's "Needs you" filter; approval trust choices on the card.
**Worst:** see 3.2. Silent loss of sessions across crashes (#13062, #37942), approvals that hang in background agents (#17791), and a one-click irreversible mode switch (#39870).

### 1.3 OpenCode (web UI and server), the engine Studio sits on

Sources: [Web](https://opencode.ai/docs/web/), [Permissions](https://opencode.ai/docs/permissions/), [TUI](https://opencode.ai/docs/tui/), [Server](https://opencode.ai/docs/server/) `[doc]`; the live server's `GET /doc` `[live]`. **Caveat:** these pages describe OpenCode "V2" (they say V1 uses different action names). Studio runs 1.19.6. The route list below was read from that server, not inferred from the docs.

| Step | What the user sees and what the system does | Evidence |
|---|---|---|
| A Start | `opencode pair` prints a one-use link valid 5 minutes; opening it sets a 30-day cookie. `opencode serve` runs a foreground server with a password; other clients use Basic auth (user `opencode`). Optional remote pairing asks before it exposes the server. The directory you start in is the project; directories in one git repo, including worktrees, are one project. | Web: "Access", "Standalone", "Authentication"; TUI: "Projects and directories" `[doc]` |
| B Conversation | One session per conversation, sessions in a sidebar, tabs (Ctrl+Tab), `/new`. No main-chat layer. | TUI: "Sessions" `[doc]` |
| C Routing | None between sessions. Within a session an agent can start child sessions (`subagent` permission action); agents `build`, `plan`, `general`, `explore`. | Permissions: "Actions", "Defaults" `[doc]` |
| D Hand-back | A child session returns to its parent through the Task tool; the child's own prompts must be answered where they are rendered (root bugs in 3.3). `GET /session/{id}/children` lists children. | Permissions; `GET /doc` `[live]`; issues #24644, #13715 |
| E Parallel state | `GET /session/status`, events `session.status` and `session.idle`; worktrees are managed (`/experimental/worktree`, `/experimental/worktree/reset`). | `GET /doc` `[live]`; Server: event list `[doc]` |
| F Approvals | Rule engine: `allow`, `deny`, `ask`, "If no rule matches, OpenCode uses `ask`"; last matching rule wins. Replies: **once**, **always** (saves the tool's proposed pattern for the project), **reject**, and "reject ... every other pending permission request in that session". Pending requests can be listed: `GET /permission`, answered by `POST /permission/{requestID}/reply` `[live]`. Events `permission.asked` and `permission.replied`. | Permissions: "Approvals"; `GET /doc` `[live]` |
| G Review | Session diff; `/undo` "revert the latest user message and the work that followed it"; `/redo` restores; sending a new prompt "accepts the revert". `POST /session/{id}/revert`, `/unrevert`, `/fork` exist `[live]`. No built-in PR hand-off. | TUI: "History"; `GET /doc` `[live]` |
| H Steer | "While OpenCode is working, **Enter** steers the active session"; Ctrl+X then Enter queues; `/btw <question>` asks about the session "not added to the conversation". `POST /session/{id}/abort`. | TUI: "Prompt", "Side questions" `[doc]`; `GET /doc` `[live]` |
| I Crash | Sessions live in a database under the data dir; the Docker docs say sessions "are lost with the container otherwise" unless it is mounted. Interrupted permission prompts can leave a stale prompt that errors on reply (#29422). | Web: "Docker" `[doc]`; issue #29422 |
| J Find old work | `/sessions`; Ctrl+A switches between sessions in this directory and all projects; Ctrl+O opens recent sessions and projects. | TUI: "Sessions" `[doc]` |
| K Notifications | No notification feature documented on the pages I read; an event `tui.toast.show` exists `[doc]`; Warp ships a plugin that turns OpenCode events into notifications. | Server events `[doc]`; [Warp guide](https://docs.warp.dev/guides/agent-workflows/how-to-run-multiple-ai-coding-agents/) `[doc]` |

**Best:** open server and event stream; fine-grained permission rules; revert and fork routes; one-use pairing.
**Worst:** the permission and sub-session UI (3.3) and sidebars that empty after upgrades or a port change.

---

## 2. Other products, each sourced

### 2.1 ChatGPT desktop and Codex (open-source CLI and app server)

Sources: [Long-running work](https://learn.chatgpt.com/docs/long-running-work), [Notifications](https://learn.chatgpt.com/docs/notifications), [Projects and chats](https://learn.chatgpt.com/docs/projects), [Worktrees](https://learn.chatgpt.com/docs/environments/git-worktrees.md), [Permissions](https://learn.chatgpt.com/docs/permission-modes.md), [Codex on mobile](https://learn.chatgpt.com/docs/mobile.md), and the app server README in the open-source repo [openai/codex](https://github.com/openai/codex/blob/main/codex-rs/app-server/README.md) `[doc]`. (`developers.openai.com/codex/...` now redirects to `learn.chatgpt.com`.)

- **A Start.** Pick a project (ChatGPT project or a local project with one or more folders; one "primary" folder). New chats start in the primary folder. **Worktree** under the composer plus a base branch; Codex works in detached HEAD in `$CODEX_HOME/worktrees`. `.worktreeinclude` copies ignored files such as `.env`.
- **B Conversation.** Projects hold chats; "Start a separate chat for each distinct outcome." `/goal` makes the text both the first prompt and the completion criteria, with a progress row to pause, resume, edit or clear.
- **C Routing.** None. You choose the chat.
- **D Hand-off.** **Hand off** in a chat header moves a chat and its code between Local and Worktree; Codex runs the git steps, and the chat returns to the same worktree later.
- **E Parallel state.** **Activity view** (bell in the sidebar, Ctrl+Alt+U): chats that are unread, running or waiting for your response, filters Work, Chat, Pinned, Scheduled, **Mark all as read**. A floating **pet** shows Running, Needs input, Ready or Blocked.
- **F Approvals.** Modes **Ask for approval** and **Approve for me** (automatic review by a separate reviewer); "Changing who reviews a request doesn't expand the sandbox." In the app server, `item/commandExecution/requestApproval` carries a unique `approvalId`; "Pending prompts use the normal approval replay flow when a capable client reconnects"; with no capable client connected, the command is rejected.
- **G Review.** Diff pane of the local or worktree checkout with inline comments, stage or revert by chunk or file `[snippet]`. **Create branch here** turns a worktree into a branch; an Open button opens your IDE at the worktree. Constraint: git allows a branch in one worktree at a time.
- **H Steer.** Follow-ups mid-run; pause and resume the goal; **side chat** for a status recap "without interrupting the main chat".
- **I Resume.** Codex CLI `resume` reopens a thread; the app server has `thread/list`, `thread/resume`, `thread/fork`, `thread/archive`; `thread/rollback` "has been removed from the API". Before deleting a managed worktree Codex "saves a snapshot", and a chat can restore it. Keeps the newest 15 worktrees; will not auto-delete one that has a pinned chat or a run in progress.
- **J Find old work.** Pin, rename, **Search chats** (phrase or branch name), archive, Settings > Archived chats.
- **K Notifications.** Setting: turn-completion alerts "never, only while ChatGPT is in the background, or always"; separate switches for permission and question notifications; keep-awake option. Mobile: approve and review from a phone for tasks on your connected computer; the files stay on the computer.
- **Unread state design worth copying.** The app server stores a per-thread read receipt `{firstUnread, revision}`; an update must carry the revision actually seen; a mismatch returns `readStateConflict`; "Do not blindly retry". Changes are broadcast to other clients.

### 2.2 Cursor (Agents Window, Projects, Cloud Agents)

Sources (via the redirect described at the top): [Agents Window](https://docs.grok.com/build/agents-window/agent/agents-window.md), [Projects](https://docs.grok.com/build/agents-window/agent/projects.md), [Worktrees](https://docs.grok.com/build/agents-window/configuration/worktrees.md), [Run modes](https://docs.grok.com/build/agents-window/agent/security/run-modes.md), [Cloud Agents](https://docs.grok.com/build/agents-window/cloud-agent.md), [Agent review](https://docs.grok.com/build/agents-window/agent/agent-review.md), and [cursor.com/changelog/3-0](https://cursor.com/changelog/3-0) `[doc]`.

- **A Start.** Command palette → **Open Agents Window**; **Open IDE** returns; both can stay open. Choose where an agent runs: this machine, a worktree, the cloud, or remote SSH.
- **B/C Conversation and routing.** **Projects** (cloud): a coordinator agent "plans the work, delegates it to agents that write the code, and brings the finished work back to you to check". "The coordinator doesn't write code itself." You open any agent it starts to follow it "or talk to it directly". Same model as Claude Projects.
- **D Hand-off.** `/in-cloud` hands a task to a cloud subagent; cloud agents push a branch and open a PR; teammates' coordinators message each other through a forked side chat labelled as untrusted agent input.
- **E Parallel state.** Sidebar of agents across projects and environments; tiled layout to compare panes [snippet: 3.1 changelog]; the Projects chat lists its agents above the input; a **Listening** pill shows subscriptions.
- **F Approvals.** Run modes: **Auto-review** (default since 3.6, 29 May 2026), **Allowlist**, **Run Everything**. "Ask Every Time" was deprecated in 3.5 (22 May 2026). A small classifier model judges calls and the docs say "Auto-review is not a security boundary". Cloud Agents "do not use Run Modes ... the agent never asks you to approve an action."
- **G Review.** Diffs view to review and commit and manage PRs in the app; `/agent-review` (quick or deep); cloud agents attach screenshots, videos and logs, and you can take control of the agent's remote desktop and release it back.
- **H Steer.** Follow-ups to a running cloud agent from the app, Slack, GitHub, Linear.
- **I Resume.** Cloud agents run when your machine is off; **local ↔ cloud hand-off** both ways (changelog `cloud-in-agents-window` `[snippet]`).
- **J Find old work.** Sidebar list; Projects keep "shared context" files; I did not find a search description on the pages read `[unverified]`.
- **K Notifications.** Completion sound and system notifications are settings; the sound also plays when a subagent waits for approval (forum answers in 3.4). No hook fires when an agent waits for approval (forum request, 3.4).
- **Warning in the docs worth copying.** Worktree cleanup keeps the newest 25 per machine and "does not read git status, so a worktree holding uncommitted changes ... is removed like any other once it falls outside the cap."

### 2.3 Warp

Sources: [Run multiple AI coding agents](https://docs.warp.dev/guides/agent-workflows/how-to-run-multiple-ai-coding-agents/), [Interacting with agents](https://docs.warp.dev/agents/using-agents), [Terminal and Agent modes](https://docs.warp.dev/agents/local-agents/interacting-with-agents/terminal-and-agent-modes/) `[doc]`.

- **E Parallel state.** **Vertical tabs** show the running agent, git branch, directory and "a status indicator showing whether the agent is active, waiting for input, or idle"; an **Agent Management Panel** lists active agents across tabs.
- **F/K Approvals and notification.** Notifications "when an agent needs your attention", for permission to run a command or approve a diff; click the tab to jump to it. Supported for Claude Code, Codex and OpenCode, by plugin or automatic set-up.
- **D Hand-off.** Cloud fan-out with `/orchestrate`, parent and child runs; durable handoff through "child run summaries, session links, artifacts, PRs, or messages". A guide asks each agent to "report changed files, validation results, and any risks".
- **H Steer.** Prompt queueing; leaving a conversation in progress asks you to press Esc again within 2 seconds, because exiting cancels the agent's work.
- **I/J Resume and find.** Conversations panel with Active and Past, search by title, reopen in a new tab or split pane; a new conversation starts after three hours idle or a topic shift suggestion; cloud-synced conversations are the default (turn off in Privacy).
- Review: Code Review panel with combined diff, "Changes vs. main".

### 2.4 Cline

Sources: [Checkpoints](https://docs.cline.bot/core-workflows/checkpoints), [Auto Approve](https://docs.cline.bot/features/auto-approve), [Tasks](https://docs.cline.bot/core-workflows/task-management), [Plan and Act](https://docs.cline.bot/core-workflows/plan-and-act) `[doc]`.

- **A/B.** One task per goal in a sidebar panel; "one task = one goal"; `/newtask`.
- **F Approvals.** Per-tool-call categories (read, edit, safe commands, all commands, browser, MCP); the model flags each command `requires_approval`; **notifications** when approval is required and when an auto-approved command has run for 30 seconds; YOLO mode approves everything with "no confirmation dialogs".
- **G Review.** After every tool use a checkpoint is committed to a **shadow git repository** (your history stays untouched). **Compare** opens the diff; **Restore Files**, **Restore Task Only**, or **Restore Files & Task**. Message edit with "Restore All" restores files at that point first.
- **I/J.** Tasks "can be interrupted and resumed across sessions"; history view with fuzzy search over prompts, responses, code and file names; favorites protected from deletion.
- **Not offered:** parallel tasks in one window; no routing.

### 2.5 Kiro IDE

Sources: [What's new in 1.0](https://kiro.dev/docs/ide/whats-new-v1/), [Permission modes](https://kiro.dev/docs/ide/chat/autopilot/) `[doc]`. Three per-chat modes (Supervised, Accept file changes, Approve for me), hunk review with inline chat, View all changes, Revert, checkpoints, Agent Focus Mode (sessions left, chat centre, specs and diffs right), session export zip (`session.json`, `messages.jsonl`), and a forced session migration in 1.0 (complaints in 3.5).

### 2.6 Zed

Sources: [Agent Panel](https://zed.dev/docs/ai/agent-panel), [Parallel Agents](https://zed.dev/docs/ai/parallel-agents) `[doc]`. Threads Sidebar grouped by project with status and agent; queue, **Steer** and **Send Now**; hunk review across files in one tab; worktree picker (detached HEAD); archive saves the worktree's git state and restoring recreates it; OS notification and sound; keep-awake while generating; **Open Thread as Markdown** for bug reports.

### 2.7 Conductor

Sources: [docs](https://www.conductor.build/docs), [parallel agents](https://www.conductor.build/docs/concepts/parallel-agents), [changelog 0.72.0](https://www.conductor.build/changelog/0.72.0-polish-and-fixes) `[snippet]` for the first two, `[doc]` for the changelog. The unit is a **workspace**: its own branch, working tree, terminal, diff and PR path, with Claude Code or Codex inside. The changelog says Conductor collapses less important agent messages and highlights the most important. Complaints: 3.7.

---

## 3. Complaints from users, by leader and by flow

Each row is one thread. All were read as search results on 2026-12-07 unless stated; titles are paraphrased. "Flow" uses the letters in section 1.

### 3.1 Claude (desktop, Code, Projects, agent view)

| Flow | Thread | What users report |
|---|---|---|
| J lost history | [#78846](https://github.com/anthropics/claude-code/issues/78846) | Local sessions vanish from the Code tab list; four incidents in nine days (Jul 2026); transcripts and pointer files intact; list not rebuilt at launch |
| J lost history | [#79357](https://github.com/anthropics/claude-code/issues/79357) | Sidebar and Cmd-K list empty after relaunch although the session listing still returns them: "the renderer not rendering the loaded session list" |
| J lost history | [#50292](https://github.com/anthropics/claude-code/issues/50292), [#29373](https://github.com/anthropics/claude-code/issues/29373), [#95477](https://github.com/anthropics/claude-code/issues/95477) | Windows: all past sessions missing; update loses Code sessions; re-sign-in loses sessions older than 30 days |
| F approvals / stuck | [#94348](https://github.com/anthropics/claude-code/issues/94348) | In Auto mode a classifier escalation needs a prompt but "no card, no notification, nothing on screen"; the call hangs and is later cancelled |
| F approvals / stuck | [#97911](https://github.com/anthropics/claude-code/issues/97911) | Unattended `--bg` sessions can hang for hours on an unanswered prompt "with no timeout and no way to see it" |
| F approvals / stuck | [#99887](https://github.com/anthropics/claude-code/issues/99887) | A background subagent blocked on a permission prompt gives the parent session no signal; runs stall for hours |
| F approvals across devices | [#111306](https://github.com/anthropics/claude-code/issues/111306), [#112365](https://github.com/anthropics/claude-code/issues/112365), [#67877](https://github.com/anthropics/claude-code/issues/67877) | Prompt appears only on the desktop; the remote view shows no prompt "and no sign that the session was waiting" (over an hour); a child session cannot be answered or stopped from a phone; prompts stay pinned to the device that started the session |
| F approvals stale | [#104874](https://github.com/anthropics/claude-code/issues/104874) (opened Oct 24, 2026) | A 17-hour-old approval answered on a second device resumed a background task that acted on a third device: the defect is "staleness and cross-device handling of the approval prompt" |
| K notification noise | [#112637](https://github.com/anthropics/claude-code/issues/112637) | Status dots and Task complete notifications signal "needs you" for routine linked-session activity; no badge-only level; turning them off also hides the "done" moments that matter |
| K notification noise | [#104926](https://github.com/anthropics/claude-code/issues/104926), [#76331](https://github.com/anthropics/claude-code/issues/76331) | Agent view re-sends the same "needs input" notification when a turn ends in the same state; descendant-agent stop notifications flood the top-level session |
| K notification missing | [#110455](https://github.com/anthropics/claude-code/issues/110455), [#113208](https://github.com/anthropics/claude-code/issues/113208), [#84006](https://github.com/anthropics/claude-code/issues/84006) | "Claude finished a task" is sent as a passive, silent notification and never appears; the permission-request push never fires in Code sessions |

### 3.2 Kiro Crew

| Flow | Thread | What users report |
|---|---|---|
| I/J lost history | [#13062](https://github.com/kirodotdev/KiroCrew/issues/13062) | Chat sessions from a ~36 hour window gone after gateway crash-restarts; persistent chats, not ephemeral ones |
| I lost history | [#37942](https://github.com/kirodotdev/KiroCrew/issues/37942) | Dashboard chats lose their stored session record across a gateway restart; the next resume "replayed no earlier turn" and starts fresh |
| F/D stuck background | [#17791](https://github.com/kirodotdev/KiroCrew/issues/17791) | Background workflow agents hang on permission requests until the user's next message; a permission request just before `end_turn` fails the turn. Related: #3785 (sub-agent permission requests dropped), #15749 |
| K notification noise | [#18562](https://github.com/kirodotdev/KiroCrew/issues/18562) | Muting a worker's sessions silences the client-side signals, but notes it publishes to the bell feed "still ring" |
| K notification | [#4925](https://github.com/kirodotdev/KiroCrew/issues/4925) | Request for distinct sounds per message type (success, failure, question, approval) |
| C mode lock-in | [#39870](https://github.com/kirodotdev/KiroCrew/issues/39870) (Nov 20, 2026) | One accidental click turns a chat into a conductor chat; after the first message it is locked (`409 crew_mode_locked`) with no way back |

### 3.3 OpenCode

| Flow | Thread | What users report |
|---|---|---|
| F approvals | [#26907](https://github.com/anomalyco/opencode/issues/26907) | Approving a child session's request leaves the prompt on screen in the web composer after the server accepted it |
| F approvals | [#29422](https://github.com/anomalyco/opencode/issues/29422) | Stale prompt returns "Permission request not found" after an interrupted approval; the UI should remove it or refetch |
| F/D nested | [#24644](https://github.com/anomalyco/opencode/issues/24644), [#13715](https://github.com/anomalyco/opencode/issues/13715) | Permission and question requests from nested subagents never reach the root UI; the session hangs forever |
| F approvals | [#11885](https://github.com/anomalyco/opencode/issues/11885), [#36915](https://github.com/anomalyco/opencode/issues/36915) | Web UI never shows a prompt when the event carries a tool; concurrent subagent questions replace the active prompt |
| E state signal | [#46685](https://github.com/anomalyco/opencode/issues/46685) | External clients cannot tell "root waiting on the user" from "a subagent recovered" |
| J lost history | [#38072](https://github.com/anomalyco/opencode/issues/38072) | Restarting `serve` on a different port makes the web sidebar stop showing earlier sessions though files are intact |
| J lost history | [#30054](https://github.com/anomalyco/opencode/issues/30054), [#35690](https://github.com/anomalyco/opencode/issues/35690), [#16579](https://github.com/anomalyco/opencode/issues/16579), [#37096](https://github.com/anomalyco/opencode/issues/37096) | Sessions disappear after upgrades; project re-association fails; web sidebar "Nothing here yet" on Windows/WSL |
| I live updates | [#19176](https://github.com/anomalyco/opencode/issues/19176) | A web client attached to a TUI session does not stream until a prompt is sent |

### 3.4 Cursor

| Flow | Thread | What users report |
|---|---|---|
| J lost history | [forum: update wiped agent chat history](https://forum.cursor.com/t/update-wiped-agent-chat-history-cursordiskkv-agents-window-empty-restore-crashes/168900/5), [forum: lost chat history](https://forum.cursor.com/t/why-does-everyone-think-its-okay-to-lose-your-chat-history/136697), [forum: missing in Agents Window](https://forum.cursor.com/t/missing-chat-history-in-agents-window/159795) | "Silent data loss with no warning, no migration, no in-app recovery"; staff attribute one case to the Agent Window beta |
| F stuck approval | [background subagent stuck when prompt disappears](https://forum.cursor.com/t/background-subagent-can-get-stuck-when-permission-prompt-disappears-and-the-agent-list-does-not-show-that-attention-is-required/161539/6) | After switching between main and subagent threads the prompt vanishes; the subagent waits forever; "the agent list does not show that attention is required" |
| F approval UI | [approval buttons in 3 places get out of sync](https://forum.cursor.com/t/sub-agent-approval-buttons-shown-in-3-places-inline-status-line-drill-in-pop-up-get-out-of-sync/163013), [no Approve button](https://forum.cursor.com/t/getting-stuck-waiting-for-approval-with-no-approve-button/149721), [approval dialog not visible after timeout](https://forum.cursor.com/t/bug-report-approval-dialog-not-visible-after-command-timeout/150982) | Inline, status line and drill-in pop-up show different states; button missing; deadlock after a command timeout |
| K notification | [no notifications for sub-agent allow/deny](https://forum.cursor.com/t/not-getting-notifications-for-sub-agents-allow-deny-request/166194), [subagent waiting is hidden](https://forum.cursor.com/t/subagent-waiting-for-user-action-is-hidden/169164/5), [hook when agent waits for approval](https://forum.cursor.com/t/fire-a-hook-when-agent-waits-for-command-tool-approval/166947/5) | Notifications arrive only when Cursor is not focused; no hook fires on a pending approval; request for recurring reminders while pending |
| H/I stuck | [3.2.16 stuck on "Reconnecting..."](https://forum.cursor.com/t/cursor-3-2-16-agents-window-gets-stuck-on-reconnecting-after-a-few-messages/159340), [agent waiting for a command](https://forum.cursor.com/t/cursor-hangs-executing-a-snippet-agent-is-waiting-for-a-command/159147) | Session cannot continue; command completion not detected; Stop is treated as a rejection (staff note in [stuck after git-commit](https://forum.cursor.com/t/cursor-often-stuck-after-git-commit/155997/7)) |

### 3.5 Kiro IDE

| Flow | Thread | What users report |
|---|---|---|
| J lost history | [#9472](https://github.com/kirodotdev/Kiro/issues/9472) (Jun 17, 2026), [#9495](https://github.com/kirodotdev/Kiro/issues/9495), [#9500](https://github.com/kirodotdev/Kiro/issues/9500), [#9552](https://github.com/kirodotdev/Kiro/issues/9552) | After the 1.0 update older sessions are missing from the list although files are intact on disk (session format or path migration not applied) |
| I lost session | [#10289](https://github.com/kirodotdev/Kiro/issues/10289), [#10788](https://github.com/kirodotdev/Kiro/issues/10788), [#7340](https://github.com/kirodotdev/Kiro/issues/7340) | Most recent session lost on close and reopen; session lost to an auto-update; a full context window reloads the page and loses the chat |
| F approvals | [#9620](https://github.com/kirodotdev/Kiro/issues/9620), [#6756](https://github.com/kirodotdev/Kiro/issues/6756), [#7842](https://github.com/kirodotdev/Kiro/issues/7842), [#6235](https://github.com/kirodotdev/Kiro/issues/6235) | Prompts despite Autopilot and allow-all rules; "Trust" does not persist; prompts auto-cancel without waiting |
| F idle agent | [#9926](https://github.com/kirodotdev/Kiro/issues/9926) | Agents stay allocated while blocked on a confirmation dialog, blocking other tasks |

### 3.6 Codex and ChatGPT desktop

| Flow | Thread | What users report |
|---|---|---|
| J lost history | [#28068](https://github.com/openai/codex/issues/28068), [#21734](https://github.com/openai/codex/issues/21734), [#52347](https://github.com/openai/codex/issues/52347) | Sessions exist on disk but vanish from the desktop sidebar and `codex resume --all` (index mismatch, after auto-update); CLI and deep links still reach them |
| J lost history | [#26886](https://github.com/openai/codex/issues/26886), [#19345](https://github.com/openai/codex/issues/19345), [#34876](https://github.com/openai/codex/issues/34876) | Old chats not shown after a login-mode switch or restart; an upgrade hides a thread that is "resumable and indexed" |
| H/E stall | [#32948](https://github.com/openai/codex/issues/32948) | The Windows app does not expose enough progress to tell an active run from an interrupted one |
| I recovery | [#27601](https://github.com/openai/codex/issues/27601) | A hard quit is needed to recover hidden threads and slow resume |
| F approvals | [#11490](https://github.com/openai/codex/issues/11490) | Prompts that steal focus can be approved without being read |
| K notification | [#28013](https://github.com/openai/codex/issues/28013) | Asks for sounds on done, needs input and approval, and phone push |

### 3.7 Warp, Cline, Zed, Conductor

| Product | Thread | What users report |
|---|---|---|
| Warp | [#10715](https://github.com/warpdotdev/warp/issues/10715), [#12329](https://github.com/warpdotdev/warp/issues/12329), [#10187](https://github.com/warpdotdev/warp/issues/10187) | Notifications stop after a Claude Code update; unreliable over SSH and tmux ("hard to identify which tab needs attention"); Windows app not registered as a notification app |
| Warp | [#9525](https://github.com/warpdotdev/warp/issues/9525), [#11751](https://github.com/warpdotdev/warp/issues/11751), [#14960](https://github.com/warpdotdev/warp/issues/14960) | Tab title keeps a stale permission request; restored panes lose the agent conversation after restart; a pane with a CLI agent comes back as a bare shell |
| Warp | [#8652](https://github.com/warpdotdev/Warp/issues/8652), [#12055](https://github.com/warpdotdev/warp/issues/12055) | Agents ran commands with auto-approve off; "run until completion" approves one command at a time on Windows |
| Cline | [#4359](https://github.com/cline/cline/issues/4359), [#2534](https://github.com/cline/cline/issues/2534) | Task history disappears; cannot resume; workaround is export, then start a new task |
| Cline | [#4388](https://github.com/cline/cline/issues/4388), [#4578](https://github.com/cline/cline/issues/4578) | Checkpoint system corrupts a git repository by renaming; enabling checkpoints stops all task activity in some workspaces |
| Cline | [#13499](https://github.com/cline/cline/issues/13499), [#8930](https://github.com/cline/cline/issues/8930) | An update broke auto-approve and reshuffled settings; a start-new-task button never works until Cancel |
| Zed | [#62788](https://github.com/zed-industries/zed/issues/62788), [#57679](https://github.com/zed-industries/zed/issues/57679), [#40074](https://github.com/zed-industries/zed/issues/40074) | Permission prompts from an external agent never render and the thread spins; a confirmation "scrolls out of view and blocks execution silently"; a tool dialog sticks in earlier turns |
| Zed | [#50854](https://github.com/zed-industries/zed/issues/50854), [PR #54723](https://github.com/zed-industries/zed/pull/54723), [#50434](https://github.com/zed-industries/zed/issues/50434) | Thread history lists threads from other workspaces and errors on open; threads missing after upgrade from a startup race (fixed); starting a new thread leaves a streaming one "in limbo, with data loss" |
| Conductor | [meltylabs/conductor-releases #21](https://github.com/meltylabs/conductor-releases/issues/21) | Background tasks and scheduled wakeups die on session restart "with no notification or resume"; only one tracker thread found, so this row has fewer than three `[unverified: thin]` |

**What the complaints say together (fact, not recommendation).** In most of the history threads above the reporter says the data is intact on disk and only the list is wrong (Claude #78846, #79357, #29373; Kiro #9472; Codex #28068, #21734, #52347; OpenCode #38072; Zed PR #54723). The recurring causes: an index separate from the transcripts that drifts (Claude, Codex, Kiro, OpenCode, Zed); a prompt rendered in one place only, or in a place the user is not looking (Claude, Cursor, Zed, OpenCode, Kiro Crew); and state that is not replayed on reconnect.

---

## 4. Best-of per flow (updated)

| Flow | Best | Why | Studio v3 now |
|---|---|---|---|
| A Start | Claude desktop (one row: environment, folder, mode, model, Worktree) and Codex (Worktree plus base branch under the composer) | One visible row; worktree is a toggle | No choice; no worktree. See finding 3 |
| B Main conversation | Claude Projects and Cursor Projects (same coordinator design) | Delegating coordinator that "sees reports, not every step" | Matches (1.4) |
| C Routing | Claude Projects | Follow-up goes to the thread already working in that area; tunable in words | New thread only; add `thread?` argument |
| D Hand-off and return | Kiro Crew ledger (structured `status`, `summary`, `artifacts`, `reason`; wake rule) and Warp ("report changed files, validation results, risks") | Bounded, cannot carry an instruction, tells who acts next | 280-character excerpt; add `report` tool with fallback |
| E Parallel state | Claude Projects (six groups) plus agent view (peek) and Codex Activity view (unread, running, waiting) | "What needs me" in one look | Three groups; add Resolved; no peek |
| F Approvals | Claude Projects documents the limit; Kiro Crew card trust choices; Codex app server: approvals replay on reconnect and are rejected when no client can answer | Only Codex states what happens with no one connected | Chip plus thread answer; add reconcile with `GET /permission` and queue |
| G Review | Claude desktop (line comments to the agent), Kiro and Zed (hunks), Cline (compare plus three restore choices) | Review loops back to the agent, or can be undone | Changed files and IDE links; add Undo via OpenCode revert later |
| H Steer | Zed (queue, Steer, Send Now, honest limit) and OpenCode TUI (Enter steers, Ctrl+X Enter queues) | Steering vs queueing is explicit | Criteria 15, 16 match |
| I Resume | Claude agent view (supervisor, restart on reply) and Kiro Crew (ledger is a rebuildable cache) | Recovery is the default | Add index rebuild and stall signal |
| J Find old work | Claude Projects (Resolved after a week, search, Context) and Cline (fuzzy search across prompts, responses, code, file names; favorites protected) | List stays short without deletion | Body search is good; add Resolved |
| K Notifications | Codex (three levels for turn completion; separate switches for permission and question; activity view; pet) and Claude Projects (defaults to input and errors) | Separates "needs me" from "finished" | Tab count only; add three switches and revision-based unread |
| Proof of work | Cursor cloud agents (screenshots, videos, logs; take control of the desktop) and Cline checkpoints | Result carries evidence or can be undone | Artifacts strip; consider "Done when" line |

---

## 5. Where PLAN v3 falls short of the leaders (checked against v3 text)

Ordered by what a failure costs. "Fix" names the v3 location.

1. **No isolation for parallel bots.** v3 1.1 and 5.1 have none. Fix: H7 and a worktree clause in criterion 22 (section 0, row 3).
2. **Approval edge cases.** v3 criterion 8 and Risk 5 handle the happy path and a 10-minute timeout. Fix: criterion 8 (a) to (d) and `GET /permission` reconcile (section 0, row 2). This is the most-complained flow across all nine products.
3. **No index rebuild; no stall signal.** v3 R4 and criterion 17 cover restarts only. Fix: 17 (d), (e) and 14 (section 0, row 4).
4. **Notifications.** Fix: criterion 28 with three switches, dedupe, and a revision-based unread token (section 0, row 5).
5. **Routing to an open thread; no Resolved state; report format.** Fix: H1 `thread?`, criterion 12 Resolved, v3 section 8 answered by a `report` tool with fallback (section 0).
6. **No per-thread permission mode.** Kiro has three, Claude five, Codex two. Fix, lite: Ask and Accept edits, per thread, from OpenCode's `ask` and `allow` effects `[doc]`. v3 criterion 24 (narrow) gains one chip.
7. **No undo.** Now confirmed possible: `revert` and `unrevert` exist on the live server. Fix: a later action on criterion 21, not required for release one.
8. **No completion criteria on a task.** Codex `/goal` and the Kiro Crew ledger both state them up front. Lite: optional "Done when" line echoed in the report as met or not checked.
9. **Polling (v3 5.1).** Warp and Codex push events; v3 allows 3 seconds by polling. Studio already has an SSE chat; OpenCode has `/event` and `/global/event` `[live]`. v3 says upgrade when slow; keep that.

What v3 does better than the leaders (keep): approvals on the main-chat chip (Claude cannot); body search over every thread and the main chat (Zed searches titles; Codex search is by phrase but its scope is chats); one chip per task that updates in place; no model call for row summaries (agent view and Cursor spend one); deterministic `@mention`; IDE deep links rather than a rebuilt editor.

---

## 6. Recommendation for the main chat plus bots

Keep v3's shape. Add these, in this order, and stop:

1. Approval reconcile and queue (criterion 8 additions) with tests from the tracker cases: S2.
2. Worktree per concurrent task, with a warning before discarding uncommitted work: S2.
3. Index rebuild and OpenCode-restart resolve (17 d, e), stall signal (14): S0.
4. Notifications and a revision-token unread: S1 and S2.
5. `hand_off` `thread?` argument, Resolved state, `report` tool with the 280-character fallback: S2 and S3.

Do not copy: PR tracking groups (Ready for review, Landing), auto-fix and merge-when-ready, cloud sessions, mobile, in-app diff with line comments, a model-written row summary, a classifier-judged "Auto" approval mode, a settings page of twenty tabs, multi-user sharing and Slack, Linear or Jira entry points.

---

## 7. The line

| Capability | Verdict | Reason and evidence |
|---|---|---|
| Main chat plus routing by mention or tool call | PROVIDE | Studio code plus one MCP tool; both Claude and Cursor describe the same design in prose and build it with a model's tool call ([Claude](https://code.claude.com/docs/en/claude-projects), [Cursor](https://docs.grok.com/build/agents-window/agent/projects.md)). Routing quality is the model's, which the brief excludes |
| Threads panel, state groups, search, unread | PROVIDE | Local data only; Codex's read-state design is documented in its open-source README |
| Row summary by a small model | PROVIDE-LITE | Agent view spends a request; use the bot's own `report` or the first 280 characters |
| Approvals on chip and in thread | PROVIDE | OpenCode lists pending requests (`GET /permission`) and accepts `once`, `always`, `reject` `[live][doc]` |
| Classifier-judged auto-approval (Claude Auto, Kiro Approve for me, Cursor Auto-review, Codex automatic review) | FRONTIER-LOCKED for quality; PROVIDE-LITE as rules | Vendors run small managed models as classifiers and Cursor's own page says it is "not a security boundary". A 9B local model is not a judge to trust; allow, deny, ask rules are plain code |
| Permission modes (Ask, Accept edits) | PROVIDE-LITE | Two effects on top of OpenCode rules |
| Worktree isolation | PROVIDE | OpenCode has `/experimental/worktree` `[live]`; git does the rest; Codex, Cursor, Zed, Conductor, Warp document the same pattern |
| Diff review with inline comments sent back | PROVIDE-LITE | Changed-file list and IDE link; a "copy review as message" button is a cheap bridge. The loop itself is IDE territory under the brief |
| Undo and checkpoints | PROVIDE | `revert`, `unrevert`, `fork` exist on the live server; Cline's shadow-repo design is a second route |
| Steer, queue, stop, edit and resend | PROVIDE | OpenCode TUI steers on Enter and queues; Studio already has steer and abort routes |
| Resume after crash | PROVIDE | Agent view and Kiro Crew both persist state on disk and rebuild; v3 R4 plus rebuild (17 d) |
| Notifications (browser, sound) | PROVIDE | Web Notification API |
| Phone and remote control | PROVIDE-LITE | OpenCode already pairs with a one-use link and a tunnel option ([Web](https://opencode.ai/docs/web/)); not in the vision |
| Cloud sessions that run with the laptop off | PROVIDE on your own host; FRONTIER-LOCKED as a hosted service | The Mac Studio, arriving 22 to 31 December, is the always-on host |
| Multi-user sharing, Slack, Linear, Jira entry | FRONTIER-LOCKED for now | Cursor's multiplayer depends on those integrations; single user, no ecosystem |
| Goal mode with verification | PROVIDE-LITE | A "Done when" line; real verification needs a wired check |
| Remote desktop control of the agent's machine (Cursor) | FRONTIER-LOCKED (as a hosted feature) | Needs a VM with desktop streaming; not needed here |
| Memory per bot | PROVIDE | Cognee, wired |
| Sub-session prompts shown at the root | PROVIDE with care | Known open OpenCode bugs (#24644, #13715, #36915); Studio reads child-session events itself and lists `GET /permission` |

Nothing is locked by technology. The locked rows are a safety classifier's trustworthiness, hosted multi-user services, and remote desktop streaming.

---

## 8. Skills we are missing

None of these appear in the installed skills list (serennovas-*, gkb-*, local-models, Kiro Crew set).

| Skill | One-line purpose | What it checks |
|---|---|---|
| `studio-ui-test-run` | Run the 20-minute script from v3 section 3 against a stub model on a second Studio with screenshots and recordings | Each criterion passes or fails with a screenshot path and the request-log line that proves it; the crawler finds dead buttons and banned strings |
| `approval-flow-check` | Drive the approval cases from section 3 | Prompt clears everywhere after one answer; "not found" clears with a message; queue shows two at once; a child-session prompt reaches the chip; restart leaves nothing approve-able that OpenCode dropped |
| `state-reconciliation-check` | Delete or corrupt Studio's index, restart Studio and OpenCode (new port, new version), compare with OpenCode sessions | Thread list rebuilt; nothing duplicated; every thread's session resolves; running tasks marked correctly |
| `committee-review` | Three reviewers with different briefs (correctness, UX against comps, security) judge a change; a fourth reconciles | Each cites a file and line or a screenshot; disagreements listed; no accept without all three |
| `input-validation-audit` | List every route and parameter in `studio\API.md` and probe each with bad input | Path escape, oversize body, wrong type, missing bot, unknown thread id, injected `@` text; no stack or token in a response |
| `post-run-validation` | After a bot task, verify what it claimed | Changed files match `file.change` events; report counts match; no files outside the root or worktree; session idle; chip state equals engine state |
| `worktree-task-runner` | Create, use, review and clean a worktree per task | Branch prefix, copy of env files, no uncommitted work lost on archive, clean removal, branch not checked out twice |
| `notification-check` | Hidden-tab test of browser notification, sound and tab title | Fires once per event; silent when the tab is visible; respects the three switches; no repeat for an unchanged state |
| `comp-diff` | Compare a Studio screenshot with the user's comps | Layout regions present (main chat, panel groups, strip), composer pinned, banned strings absent |
| `frontier-teardown-refresh` | Re-read the vendor docs and trackers on a schedule and diff against this file | Flags changed claims and new features (Claude Projects is a beta; Cursor's docs just moved hosts) |

---

## 9. What I could not verify

- Cursor: search and notification pages not read; the redirect to `docs.grok.com` is observed, not explained. The Agents Window docs say worktree cleanup and run modes as quoted; I did not run the product.
- Codex: the Windows app's real layout; "Activity view" is described by docs, not seen. `developers.openai.com` pages were reached only through the redirect and the search summary for the diff pane.
- Warp: review panel flows beyond the guide. Cline: notification behaviour beyond the auto-approve page. Conductor: fewer than three complaint threads found.
- Claude Projects is a public beta; its screen may differ from comp 4. Comp 4 is the only direct look at any screen: comps 1 to 3 were not opened.
- OpenCode: the docs read are V2; the route list is from the 1.19.6 server, but behaviours (for example what `GET /permission` returns for an interrupted request) were not exercised. No POST or write was made.
- The threads in section 3 are single reports, not rates, and I read their titles and summaries, not every comment.

Not done / risk: documentation-based, not hands-on. No product was run and Studio was not touched. Findings 3 and 4 are inferred from several independent reports.
