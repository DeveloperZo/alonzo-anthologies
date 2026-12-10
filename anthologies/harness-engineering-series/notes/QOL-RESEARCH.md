# QoL research: what makes an agent chat tool "a solution" and not a toy

Researched 2026-12-07 from official docs, changelogs, help pages, and public issue trackers. Report only. Nothing in any repo was changed except this file.

Question: what do the best tools for talking to and driving AI agents all have, so that Studio (a local web app that sits beside an IDE and must not rebuild IDE features) is not a toy?

## How to read this

Products (12 columns): **CAI** Claude.ai and Claude desktop chat. **CCD** Claude Code in the desktop app. **GPT** ChatGPT and the Codex app. **CUR** Cursor agent panel. **OC** OpenCode (TUI and web). **OWU** Open WebUI. **LC** LibreChat. **ZED** Zed agent panel. **KIRO** Kiro IDE chat. **CLN** Cline. **WARP** Warp agent mode. **COND** Conductor (Mac app, parallel agents).

Cell codes:

| Code | Meaning |
|---|---|
| **Y** | I read it in official docs, a changelog or a help page. Source key follows. |
| **y** | True in everyday use of that product, but I did not fetch a page that says so. Treat as likely, not proven. |
| **P** | Partly. Some of the feature exists, or it exists but is flaky. |
| **N** | I looked and found it absent, or a user asked for it. |
| **?** | Not checked, or no evidence found in the time budget. Not proof of absence. |

Source keys are listed at the end. Version and date notes are in the source list.

Honest limits:

- Cursor's official docs pages redirected to a different, unrelated domain, so I did not follow them. Cursor cells rest on its changelog and forum.
- Claude.ai and ChatGPT chat apps have thin public docs. Many of their cells are **y**.
- A **?** in a cell means my checking gap. I count only **Y** and **P** when I tier, and I say where I override that.

## 1. Feature matrix

Order of columns: CAI, CCD, GPT, CUR, OC, OWU, LC, ZED, KIRO, CLN, WARP, COND.

### 1a. Conversation list

| Feature | CAI | CCD | GPT | CUR | OC | OWU | LC | ZED | KIRO | CLN | WARP | COND | Y count |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| New conversation | y | Y S1 | Y S16 | Y S15 | Y S4 | y | y | Y S2 | Y S11 | Y S12 | Y S13 | Y S14 | 9 + 3y |
| Rename | Y S18 | Y S1 | Y S16 | ? | ? | Y S6 | ? | Y S2 | ? | ? | ? | ? | 5 |
| Auto-title | y | ? | ? | ? | ? | Y S6 | ? | Y S2 | ? | ? | ? | ? | 2 |
| Delete | Y S18 | P S1 | y | ? | ? | Y S6 | y | P S2 | Y S11 | Y S12 | ? | P S14 | 4 |
| Archive (hide, keep) | ? | Y S1 | Y S16 | ? | ? | Y S6 | ? | Y S2 | ? | ? | ? | Y S14 | 4 |
| Pin | ? | ? | Y S16 | ? | ? | Y S6 | ? | ? | ? | P S12 (favorites) | ? | ? | 2 |
| Search (titles and text) | Y S18 | P S1 | Y S17 | Y S15 | P S4 | Y S6 | Y S10 | Y S3 | Y S11 | Y S12 | Y S13 (title only) | ? | 8 |
| Folders or projects | Y S18 | Y S1 | Y S17 | ? | Y S4 | Y S7 | ? | Y S2 | P S11 | N | P S13 | Y S14 | 6 |
| Date grouping or sort | y | Y S1 | y | ? | ? | Y S6 | ? | Y S2 | ? | Y S12 | P S13 | ? | 4 |
| Unread or "needs you" dot per chat | ? | Y S1 (OS notice) | Y S16 | ? | ? | Y S6, S7 | ? | ? | ? | ? | ? | ? | 3 |

Notes: OWU search takes `tag:`, `folder:`, `pinned:` prefixes and opens at the matching message (S6). ZED searches threads with ctrl-f in the sidebar (S3). CLN history sorts by newest, oldest, cost and tokens, and starred tasks are protected from delete (S12).

### 1b. The conversation itself

| Feature | CAI | CCD | GPT | CUR | OC | OWU | LC | ZED | KIRO | CLN | WARP | COND |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Streaming | y | y | y | y | y | y | y | Y S2 | y | y | y | y |
| Stop | y | Y S1 (Esc) | y | y | y | y | y | Y S2 | y | y | y | y |
| Edit and resend | Y S18 | P S1 (rewind) | Y S17 | P S15 (restore to a message) | P S4 (/undo puts prompt back) | Y S6 | Y S9 | Y S2 | ? | P S12 (restore) | ? | ? |
| Regenerate or retry | Y S18 | ? | Y S17 | ? | ? | Y S6 | Y S9 | P S2 | ? | ? | ? | ? |
| Branching or fork | P S18 | P S1 | Y S17 | ? | ? | Y S6 | Y S8 | P S2 | ? | ? | P S13 | ? |
| Continue a cut-off reply | ? | ? | ? | ? | ? | ? | Y S9 | ? | ? | ? | ? | ? |
| Copy message | y | ? | y | y | P S4 | y | Y S9 | Y S2 | ? | ? | ? | ? |
| Copy code, download code | y | y | y | y | y | y | Y S9 | ? | y | y | y | y |
| Markdown rendering | y | y | y | y | y | y | y | Y S2 | y | y | y | y |
| Code highlighting | y | y | y | y | y | y | y | y | y | y | y | y |
| Long output folded | ? | ? | ? | ? | ? | ? | P S9 (tool parts shown read-only) | P S2 (compaction entry expands) | ? | ? | ? | ? |
| Scroll, jump to latest or to my prompt | y | ? | y | Y S15 (Ctrl+Up/Down jump between my messages) | P S4, S20 | ? | ? | Y S2 | ? | ? | ? | ? |
| Find inside one chat | ? | ? | ? | Y S15 (Ctrl+F) | ? | ? | ? | ? | ? | ? | ? | ? |
| Quote a selection back into the composer | ? | ? | ? | ? | ? | ? | Y S9 | Y S2 (selection as context) | ? | ? | ? | ? |
| Open thread as markdown or export | ? | ? | ? | ? | ? | Y S6 | Y S10 | Y S2 | Y S11 | ? | ? | ? |

### 1c. The composer

| Feature | CAI | CCD | GPT | CUR | OC | OWU | LC | ZED | KIRO | CLN | WARP | COND |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Multi-line, Enter sends | y | Y S1 | y | y | Y S4 | y | y | Y S2 | Y S11 | y | y | y |
| Attach files, paste or drop images | y | Y S1 | Y S16 | y | ? | Y S6 | Y S10 | Y S2 | ? | y | Y S13 | Y S14 |
| @-mention files | N | Y S1 | P S16 | y | Y S4 | P S6 (# reference chats) | P | Y S2 | Y S11 (# not @) | y | Y S13 | P S14 |
| @-mention an earlier chat or thread | P S18 (search past chats) | ? | ? | ? | ? | Y S6 | ? | Y S2 | ? | ? | ? | ? |
| Slash commands | N | Y S1 | Y S16 | y | Y S4 | P | P | Y S2 | Y S11 | Y S12 | Y S13 | ? |
| Send while the agent works (queue or steer) | n/a | Y S1 | Y S16 | Y S15 | Y S4 | ? | Y S9 | Y S2 | ? | ? | Y S13 | ? |
| Prompt history (up arrow) | ? | ? | ? | P S15 | ? | ? | ? | ? | ? | ? | Y S13 | ? |
| Draft kept across reload or switch | ? | ? | ? | ? | ? | ? | ? | ? | ? | ? | ? | ? |
| Edit prompt in external editor | ? | ? | ? | ? | Y S4 | ? | ? | ? | ? | ? | ? | ? |
| Suggested next prompt (ghost text) | ? | Y S1 | ? | ? | ? | Y S6 (follow-ups) | ? | ? | ? | ? | ? | ? |
| Side question that does not enter history | ? | Y S1 | ? | ? | Y S4 (/btw) | ? | ? | ? | ? | ? | ? | ? |

No product documents draft persistence. That is a gap in the whole field and a cheap win (see section 3).

### 1d. Agent visibility

| Feature | CAI | CCD | GPT | CUR | OC | OWU | LC | ZED | KIRO | CLN | WARP | COND |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Tool calls shown | P | y | Y S16 | y | Y S5 | Y S7 | Y S9 | Y S2 | Y S11 | Y S12 | Y S13 | ? |
| Thinking shown or folded | y | ? | ? | ? | y (a "Thinking" row, S20) | ? | Y S9 | P S2 (effort setting) | ? | ? | ? | ? |
| Todo or plan list | ? | Y S1 | ? | y | ? | ? | ? | ? | Y S11 | P S12 (plan mode) | ? | Y S14 (todos in Checks) |
| Plan mode (no edits until approved) | ? | Y S1 | ? | y | y | ? | ? | ? | Y S11 | Y S12 | ? | ? |
| Diff of what changed | N | Y S1 | Y S16 | y | P (community UIs, S5) | N | N | Y S2 | Y S11 | Y S12 | Y S13 | Y S14 |
| Approve or deny a tool call | ? | Y S1 | Y S16 | y | Y S5 | Y S7 | ? | Y S2 | Y S11 | Y S12 | Y S13 | ? |
| Auto-approve modes | ? | Y S1 | Y S16 | y | ? | ? | ? | Y S2 | Y S11 | Y S12 | ? | ? |
| Checkpoint, undo or rewind | ? | Y S18 | ? | Y S15 | Y S4 | ? | ? | P S2 | ? | Y S12 | ? | ? |
| Context meter | ? | Y S1 | ? | Y S15 | ? | ? | ? | Y S2 | ? | Y S12 | Y S13 | ? |
| Token and cost per message or task | ? | Y S1 | ? | Y S15 | ? | P S6 (plugins) | Y S9 | Y S2 | ? | Y S12 | Y S13 | ? |
| Context breakdown (what fills it) | ? | Y S1 | ? | Y S15 | ? | ? | ? | ? | ? | ? | Y S13 | ? |
| Compact, or new chat from summary | ? | Y S1 | ? | ? | ? | ? | P S9 (summaries) | Y S2 | ? | Y S12 | Y S13 | ? |
| Suggest a new chat on topic change | ? | ? | ? | ? | ? | ? | ? | ? | ? | ? | Y S13 | ? |

### 1e. Agent and model choice

| Feature | CAI | CCD | GPT | CUR | OC | OWU | LC | ZED | KIRO | CLN | WARP | COND |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Switch model mid-chat | y | Y S1 | y | Y S15 | Y S4 | Y S7 (folder default) | Y S10 | Y S2 | Y S11 | y | Y S13 | y |
| Model per conversation (not global) | ? | ? | ? | Y S15 | ? | P S7 | Y S10 | Y S2 (thread-only mode) | ? | ? | ? | ? |
| Switch agent mid-chat, history kept | ? | ? | ? | ? | Y S4 | ? | Y S10 | Y S2 | Y S11 | ? | ? | ? |
| Custom agents with instructions | y | ? | y | y | Y S4 | y | Y S10 | P S2 (profiles) | Y S11 | P (rules) | Y S13 (rules) | ? |
| Favorite or recent models, quick cycle | ? | ? | ? | ? | Y S4 (F2) | ? | ? | Y S2 | ? | ? | ? | ? |

### 1f. Memory, project context, parallel work

| Feature | CAI | CCD | GPT | CUR | OC | OWU | LC | ZED | KIRO | CLN | WARP | COND |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Memory across chats | Y S18 | ? | Y S17 | ? | ? | Y S6 | ? | ? | ? | ? | ? | ? |
| Project instructions and files | Y S18 | Y S1 | Y S17 | y | y | Y S7 | ? | ? | Y S11 (steering) | Y S12 (rules) | Y S13 (rules) | Y S14 |
| Project folder sets default model, prompt, directory | ? | P S1 | ? | ? | ? | Y S7 | ? | ? | ? | ? | ? | Y S14 |
| Parallel agents or threads | P | Y S1 | Y S16 | Y S15 | P S4 (tabs) | P S7 | ? | Y S3 | Y S11 | ? | Y S13 | Y S14 |
| Isolation per task (git worktree) | n/a | Y S1 | Y S16 | Y S15 | Y S4 | n/a | n/a | Y S2 | P S11 | ? | ? | Y S14 |
| Background tasks and OS notifications | ? | Y S1 | Y S16 | Y S15 | ? | Y S6 (dots) | ? | Y S2 | ? | ? | Y S13 | ? |
| Scheduled or recurring tasks | ? | Y S1 | Y S16 | ? | ? | Y S7 | ? | ? | ? | ? | ? | ? |

### 1g. Frame: shortcuts, look, reach, recovery

| Feature | CAI | CCD | GPT | CUR | OC | OWU | LC | ZED | KIRO | CLN | WARP | COND |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Command palette | ? | ? | Y S16 | y | Y S4 | Y S6 (Ctrl+K search) | ? | Y S2 | Y S11 | ? | Y S13 | ? |
| Shortcut cheat sheet | ? | Y S1 | Y S16 | ? | ? | ? | ? | ? | ? | ? | ? | ? |
| Rebindable shortcuts | ? | ? | Y S16 | y | Y S4 | ? | ? | Y S2 | ? | ? | ? | ? |
| Theming (dark/light) | y | y | y | y | y | y | y | y | y | y | y | y |
| Font size control | ? | ? | Y S16 | ? | ? | ? | ? | ? | ? | ? | ? | ? |
| Keyboard-complete navigation | ? | P | P S16 | ? | Y S4 | ? | Y S9 | P (user asks, S21) | ? | ? | ? | ? |
| Mobile or phone access | y | Y S1 (Dispatch) | y | ? | Y S5 (QR pair) | P | P S9 (narrow layout) | N | N | N | N | N |
| Local or offline models | N | N | N | P | Y S5 | Y S6 | Y S10 | Y S2 | N | Y S12 | ? | P |
| Export or share | y | P S1 | y | ? | y | Y S6 | Y S10 | Y S2 | Y S11 | ? | Y S13 | ? |
| Incognito or temporary chat | Y S18 | ? | Y S17 | ? | ? | Y S6 | ? | ? | ? | ? | ? | ? |
| Retry on error, partial output kept | ? | ? | ? | ? | N (S20) | N (S19) | P S9 | N (S21) | ? | ? | ? | ? |
| Offline or "stream lost" banner and auto-resume | N | ? | ? | ? | N (S20) | N (S19) | ? | ? | ? | ? | ? | ? |

Read the last two rows with care. No product documents a "stream dropped, resuming" state. Open WebUI and OpenCode have many open issues about exactly that (section 4).

## 2. Tiered list

Rule I used: **MUST-HAVE** means at least 8 of 12 products have it, or the matrix and the issue trackers show that people stop trusting the tool without it. **NICE-TO-HAVE** means 3 to 7 products have it and it saves real effort on the core job. **GOLD-PLATING** means 0 to 2 products have it, or it does not help the core job of "talk to an agent and see what it did".

Where I override the count, I say why. The **?** cells make the raw counts low, so the counts are a floor.

### MUST-HAVE

| Feature | Basis |
|---|---|
| New, rename, delete, auto-title | New is in all 12. Rename is Y in 5 of the 7 I checked. A list you cannot rename or delete is a log. |
| Search across conversations | 8 Y. The trackers show lost history is the top complaint (section 4), so finding old chats matters. |
| Group by project or folder | 6 Y plus 2 P. Agents are tied to a directory. Studio needs it to avoid one flat list. |
| Date grouping, newest first | 4 Y but implied by every sorted list. Cheap. Needed once there are 30 chats. |
| Archive, not only delete | 4 Y. CCD, GPT, OWU, ZED, COND all keep archive separate from delete. Safer than delete. |
| Streaming, stop, markdown, code highlight, copy message, copy code | All 12 stream and render. Copy is explicit in ZED and LC, and universal in practice. |
| Multi-line composer, Enter to send | 12 of 12. |
| @-mention files (and a picker) | CCD, OC, ZED, KIRO, WARP, COND, CUR, CLN. 8 or more with y. The standard way to give context. |
| Slash commands | CCD, OC, ZED, KIRO, WARP, GPT, CLN, CUR. 8 or more. Works as the menu for everything else. |
| Paste or drop images and files | 9 or more. |
| Send while the agent works (queue, and a way to steer) | 7 Y (CCD, GPT, CUR, OC, ZED, WARP, LC). Override to MUST: this is the difference between chat and driving an agent. |
| Tool calls shown, folded by default, expandable | 8 Y. Core to "see what it did". |
| Approve or deny a tool call | 8 Y (CCD, GPT, OWU, OC, ZED, KIRO, CLN, WARP). |
| Plan or todo list the agent keeps up to date | 5 Y. Override to MUST because it is the main view of "where is it now" for long runs. |
| Summary of what changed (files, lines), with a link into the IDE | 8 Y for a diff view. Studio must not rebuild a review UI. Show the list of changed files and open the IDE diff. |
| Context meter and tokens used | 6 Y. Override to MUST for a local small-model tool, where the window is 8k to 32k and runs out first. |
| Compact, or "new chat from summary" | 4 Y. Goes with the meter. Without it the meter only warns you of a wall. |
| Switch model mid-chat, and per-chat model | 9 Y for switch. 4 Y for per-chat. Needed so a small model and a big one can share one list. |
| Pick an agent (with its own instructions) | OC, LC, KIRO, WARP, CUR, plus CAI/GPT/OWU. 8 or more. |
| Parallel conversations, one running while you read another | CCD, GPT, CUR, ZED, KIRO, WARP, COND. 7 Y. Studio is "many chats", so this is the core shape. |
| Per-chat status dot: running, needs approval, unread | 3 Y (OWU, CCD, GPT) but it is what makes parallel work usable. Override to MUST. |
| Command palette and shortcuts, plus a cheat sheet | 8 Y for palette. |
| Theming (dark and light) | 12 of 12. |
| Export a chat (Markdown) | 8 Y or y. Zed, Kiro and OWU all offer it. |
| Edit and resend a prompt | 5 Y and 3 P. |
| Local or offline models | 6 Y. Studio's whole point is local. |
| Survive a reload and a server restart: history, draft, partial output | No product documents it, and the trackers are full of failures. Override to MUST on evidence from issues, not on counts. |

### NICE-TO-HAVE

| Feature | Basis |
|---|---|
| Pin | 2 Y. One cheap flag. Add it after the rest. |
| Regenerate | 4 Y. Mostly chat-app. Less used with agents because the tool calls have side effects. |
| Branch or fork a chat | 3 Y, 3 P. Useful. LibreChat's three-option fork menu is the best design I found. |
| Checkpoint or undo of the agent's file edits | 4 Y (CCD, CUR, OC, CLN). Very good, but needs git or snapshots. Do it by pointing at git, not by building a store. |
| Prompt history (up arrow) | 1 Y. Cheap and loved. |
| Prompt draft kept | 0 Y documented. Cheap. See idea 8. |
| Memory across chats, project instructions | CAI, GPT, OWU, plus project files in 8 or more. Instructions per project are MUST-adjacent. Cross-chat memory is nice. |
| @-mention an earlier chat | ZED, OWU. 2 Y. High value for small models (it replaces long context). |
| Suggest a new chat on a topic change | 1 Y (WARP). Great for small windows. |
| Context breakdown by part | 3 Y. Worth it only for tool definitions and history, the two parts that grow. |
| OS notification when done | CCD, GPT, CUR, ZED, WARP. 5 Y. Needs a browser notification permission. |
| Permission modes (ask, accept edits, plan) | 6 Y. Start with ask and auto. |
| Keyboard-only navigation of the thread | 2 Y. |
| Quote selection back into the composer | 2 Y. |
| Folder defaults (model, system prompt, directory) | OWU, COND. 2 Y. |
| Mobile | OC, CCD, CAI, GPT. 4 Y. Only if one link and a password suffice. |

### GOLD-PLATING

| Feature | Basis |
|---|---|
| Voice input, read aloud, voice mode | LC, OWU, GPT. Not core to driving a coding agent. |
| Kanban and priority boards for chats | OWU only (S7). |
| Shared folders, roles, multi-user sharing | OWU only. Studio is one user. |
| Cross-device cloud sync | WARP only. Studio is local. |
| Pets, avatars, "dots", bots in the chat list | GPT only (S16). |
| Image generation, canvases | Not agent driving. |
| Rating thumbs and feedback | LC, ZED. Sends data away. |
| Built-in editor, file tree, terminal, git panel | CCD, ZED, KIRO, WARP, COND all have them. They are IDE features. Studio runs beside an IDE, so skip. Deep link instead. |
| Computer use, browser pane, app preview | CCD only. |
| A plugin marketplace or app store | Out of scope. |
| Scheduled routines | CCD, GPT, OWU. Cron already exists elsewhere. |
| Pairing over the internet with a tunnel | OC. Optional. |

## 3. The best ideas to steal

Each fits a local, small-model tool beside an IDE.

1. **Queue by default, with a "Steer" switch on a queued message, and "Send now".** From Zed (S2) and Cursor (S15), Codex has a setting for the same choice (S16), OpenCode makes Enter steer and Ctrl+X Enter queue (S4). Why: a local model is slow, so you type the next thought while it runs. A visible queue you can edit or reorder stops you from losing it. Keep Enter as one default and show the other key in the placeholder text.

2. **A status dot on each chat: running (spinner), needs approval (yellow), unread (dot), plus a count on the folder.** From Open WebUI (S6, S7). Why: with four or five chats going, this one dot replaces a whole dashboard. It is also the only "notification" you need before OS toasts. CCD sends an OS notice only when you are not viewing that session (S1), a good rule to copy.

3. **A context meter that stays hidden until it matters, turns red near the limit, and opens to a breakdown (system prompt, tool definitions, history, latest input).** From Warp (S13), with the breakdown idea also in Cursor (S15) and CCD (S1). Why: small models have small windows. Warp's own tip is the useful part: a big "Tool Definitions" slice means turn off unused tool servers.

4. **"New chat from summary", `/compact`, and a banner when a small window nears its limit.** From Zed (S2; the banner appears when the window is under 80k tokens) and Warp (S13, which also offers a new chat when the topic shifts). Why: a local model at 8k to 32k hits the wall quickly, and compaction done by the same small model is risky. Offering the choice (compact, or fresh chat that links to the old one with an @-mention) is safer.

5. **Undo that returns your prompt to the box.** From OpenCode `/undo` and `/redo` (S4): revert the last message and the work after it, and put the text back to edit. Pair it with Cline's checkpoints, which restore files while keeping the conversation (S12). Why: with small models you retry a lot, and one undo key is faster than a branch menu. Implement as "git stash or reset of the agent's own changes" through the IDE's git, not a separate store.

6. **`/btw` side question.** From OpenCode (S4) and CCD side chat (S1). The answer uses the chat's context and model but is not added to the chat. Why: asking "why did step 2 fail?" without polluting a 16k window is worth a lot to a small model.

7. **A fork menu with three clear options.** From LibreChat (S8): visible path only, path plus related branches, or everything; "start fork here"; "leave out files" so a broken attachment does not come along; and "remember my choice". Why: forks are the safest retry for an agent that changed files, and the options are short enough to copy as-is.

8. **Never lose text: keep draft, partial reply and history on disk first, render second.** No product documents draft persistence (section 1c). The failures in section 4 are what this fixes. Why: it is the cheapest differentiator and it is exactly what a "toy" gets wrong. Write each streamed chunk to the local store before showing it, and restore on reload.

9. **Inline diff comments that become composer attachments.** From Conductor (S14): comments you leave on a diff go back to the agent that made the change. Why: Studio does not review code, the IDE does. A "paste this IDE comment into the chat" path (or reading the IDE's selection) gives the same loop without a diff viewer.

10. **A detail rail per chat: where it runs, what it changed, what is running, how full the context is.** From CCD's session details panel (S1) and Kiro's details rail and View changes (S11). Why: it is the one place to answer "what is this agent doing" and it is a card list, not an IDE feature. Each card links into the IDE.

Also worth a look: Cursor's Ctrl+Up/Down to jump between your own messages and Ctrl+F inside a chat (S15); Kiro's agent swap that keeps history (S11); Zed's thread-only model override with a dot (S2); OpenCode's leader-key shortcuts and a command palette (S4); the Cmd+/ shortcut sheet in CCD (S1).

## 4. Pitfalls to avoid

Each item is backed by a public issue or forum thread.

**Lost or missing history (the biggest one)**

- Cursor users report whole histories gone after updates, restarts or release-channel switches, with the data still in the database and the index cut short (S22, S23).
- Claude Code desktop: sessions vanish from the sidebar while intact on disk (S24), disappear after an update migration (S25), or are lost when the disk fills (S26).
- Zed: threads missing after an upgrade because of a startup race (S27), and a thread whose content was not saved before quit (S28).
- Lesson for Studio: one append-only log per chat on disk, and the sidebar is rebuilt from it at every start. The index is never the source of truth. Write before render.

**Streams that die quietly**

- OpenCode web: spinner never ends after a server restart (S29), the event stream drops with no sign (S20), SSE has no resume (S30), and a false "failed to send" toast on phones (S31).
- Open WebUI: a reply cut off by a restart hangs on loading dots (S19), and the UI shows "executing" after the text is done (S32).
- Lesson: show a "connection lost, retrying" bar. Reconnect with the last event id. On reconnect, load the saved state instead of trusting the stream. Never leave a spinner with nothing behind it.

**UI that freezes or jumps**

- Open WebUI freezes while a long reply with many code blocks or tool calls streams (S33, S34).
- OpenCode: scroll jumps while streaming markdown (S35), auto-scroll stops after you scroll back to the bottom (S36), mobile flicker (S37).
- Zed: the thread kept scrolling to the top while the agent wrote, because metadata updated on every chunk (S38).
- Claude Code desktop: typing and scrolling stutter when many archived sessions are held in memory (S39).
- Lesson: render streamed text in batches (once per frame), do not re-parse the whole message per chunk, and use the "stick to bottom only if already at bottom" rule with a visible "jump to latest" button. Page the list. Test with a 5,000-line reply and 300 code blocks.

**Switching away breaks the running chat**

- Claude Code desktop: switching sessions seems to pause the one running in the background (S40).
- Zed: starting a new thread left the streaming one in limbo with output gone (S41).
- Lesson: the run belongs to the server process, not to the open tab. Opening, closing or reloading the page must never touch a run.

**Edits and branches that hide your work**

- ChatGPT's removal of the version arrows left people unable to reach edited versions, and editing an early message reset later branch choices (S42).
- Claude.ai's version buttons are reported missing while branches still exist on the server (S43).
- Lesson: if you branch, show where the other versions are. If you do not, do not delete them.

**Cost and context surprises**

- Cline users report huge cost jumps from context size changes and from a lack of provider pinning that broke caching (S44). Long tasks hit the limit and cost soars (S45).
- Lesson: for a local tool the cost is time, not money. Show tokens per turn and tokens per second, and warn before a prompt that would not fit.

**An agent says "done" and it is not**

- Cline users report tasks marked complete with no checks, and unrequested changes (S46).
- Lesson: show what changed (files, lines) next to the agent's claim, and show which commands ran and their exit codes.

**Settings that are ignored, shortcuts that move, features that hide**

- Codex: the follow-up setting ignored (S47), shortcuts changed in an update and absent from the settings list (S48).
- Cursor 3: users asked where the checkpoints went (S49).
- Lesson: one source of truth for each setting. Keep default keys stable. List every shortcut in a searchable sheet.

**Bloat**

- Open WebUI's own docs say that token and cost tracking, translation and post-processing are plugins, and that the default SQLite store is slow for some (S50, S51). One slow action can stall every user (S52).
- Zed users asked for small things that were missing for a while: copy buttons on earlier replies (S53), jump to an earlier prompt (S54).
- Lesson: the missing pieces here are all small. Ship the basics (copy on every message, jump to my last prompt, search in chat) before any new surface.

## Applying it to Studio's own complaint

"No clear place to have conversations" maps to: a left list (new, search, group by project, archive, status dots), one open conversation with a composer that queues, and a right rail with plan, changes, context. "Missing basic QoL" maps to the MUST-HAVE table above, in particular: rename, search, copy on every message and code block, stop, queue, jump to latest, context meter, edit and undo, persistence. "Gold-plating" maps to the GOLD-PLATING table: skip voice, boards, sharing, sync, pets, and anything that is an editor, file tree, terminal or git panel.

## Sources

Fetched 2026-12-07 unless a date is given.

- S1 Claude Code desktop docs: https://code.claude.com/docs/en/desktop (sessions sidebar, group and sort, archive, rename, side chat, notifications, shortcuts, permission modes, context card, @-mention, plan and task panes). Redesign post: https://claude.com/blog/claude-code-desktop-redesign
- S2 Zed Agent Panel: https://zed.dev/docs/ai/agent-panel
- S3 Zed Parallel Agents: https://zed.dev/docs/ai/parallel-agents
- S4 OpenCode TUI docs: https://opencode.ai/docs/tui/
- S5 OpenCode web docs: https://opencode.ai/docs/web/ ; community web UI with diff view and permission handling: https://github.com/justinmoon/opencode-ui
- S6 Open WebUI history and search: https://docs.openwebui.com/features/chat-conversations/chat-features/history-search/ ; chat features index: https://docs.openwebui.com/features/chat-conversations/
- S7 Open WebUI folders and projects: https://docs.openwebui.com/features/chat-conversations/chat-features/conversation-organization/
- S8 LibreChat forking: https://www.librechat.ai/docs/features/fork
- S9 LibreChat message actions: https://www.librechat.ai/docs/features/message_actions
- S10 LibreChat search https://librechat.ai/docs/features/search ; import and export https://www.librechat.ai/docs/features/import_convos ; presets https://www.librechat.ai/docs/user_guides/presets ; mid-chat endpoint switch (project README): https://github.com/ICAP-Integrated-Chat-AI-Platform/LibreChat-Fork/blob/main/README.md
- S11 Kiro chat https://kiro.dev/docs/ide/chat/ (page updated 2026-11-17) ; slash commands https://kiro.dev/docs/ide/chat/slash-commands/ ; context providers https://kiro.dev/docs/extensions/vscode/using-kiro/ ; supervised mode changelog https://kiro.dev/changelog/ide/0-8/
- S12 Cline tasks https://docs.cline.bot/core-workflows/task-management ; checkpoints https://docs.cline.bot/core-workflows/checkpoints ; plan and act https://docs.cline.bot/core-workflows/plan-and-act ; auto approve https://docs.cline.bot/features/auto-approve
- S13 Warp: https://docs.warp.dev/agents/local-agents/interacting-with-agents/ ; diffs https://docs.warp.dev/agents/local-agents/code-diffs ; universal agent support (notifications, vertical tabs) https://www.warp.dev/blog/universal-agent-support-level-up-coding-agent-warp
- S14 Conductor: https://www.conductor.build/docs/concepts/workflow ; parallel agents https://www.conductor.build/docs/concepts/parallel-agents
- S15 Cursor changelog: queue https://cursor.com/changelog/1-2 and https://cursor.com/changelog/1-4 ; steer https://cursor.com/changelog/08-19-26 ; context breakdown https://cursor.com/changelog/05-06-26 ; OS notifications https://cursor.com/changelog/1-5 ; eight parallel agents https://cursor.com/changelog/2-0 ; Ctrl+F and jump keys https://forum.cursor.com/t/searchable-prompt-history-with-timestamps-in-agent-conversations/169383 ; checkpoints https://forum.cursor.com/t/cursor-3-where-are-the-checkpoints/157319 ; tabs https://docs.cursor.com/agent/chat/tabs
- S16 Codex app and ChatGPT desktop: https://developers.openai.com/codex/app/features ; commands and shortcuts https://developers.openai.com/codex/app/commands ; features index https://learn.chatgpt.com/docs/features ; troubleshooting (archive) https://developers.openai.com/codex/app/troubleshooting ; follow-up Steer or Queue setting https://community.openai.com/t/a-practical-codex-app-steer-workflow-splitting-a-task-into-staged-follow-ups/1377757 ; auto-review https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan
- S17 ChatGPT: branch in new chat (third-party how-to) https://note.com/yamac33/n/n169d98865963?hl=en ; finding chats, projects, locked chats https://help.openai.com/en/articles/10056348-finding-your-chats-projects-and-files-in-chatgpt ; release notes https://help.openai.com/en/articles/6825453-chatgpt-release-notes ; temporary chats in release notes ; pinning request https://community.openai.com/t/permanent-and-unlimited-chat-pinning-in-chatgpt-conversation-history/1228335
- S18 Claude.ai help: rename or delete https://support.claude.com/en/articles/8230524-delete-or-rename-a-conversation ; chat search and memory https://support.claude.com/en/articles/11817273-use-claude-s-chat-search-and-memory-to-build-on-previous-context ; incognito https://support.claude.com/en/articles/12260368-use-incognito-chats ; Claude Code checkpoints and /rewind https://code.claude.com/docs/en/checkpointing ; version tree behavior https://github.com/MintCat98/ChatTree/issues/202
- S19 Open WebUI reply stuck after cut-off stream: https://github.com/open-webui/open-webui/issues/33277
- S20 OpenCode web stream dies silently: https://github.com/anomalyco/opencode/issues/39352
- S21 Zed keyboard focus between earlier messages (discussion): https://github.com/zed-industries/zed/discussions/50914
- S22 Cursor history wiped: https://forum.cursor.com/t/agent-history-wiped/155325
- S23 Cursor lost all chat history: https://forum.cursor.com/t/urgent-lost-all-chat-and-agent-mode-history/136644
- S24 https://github.com/anthropics/claude-code/issues/78130
- S25 https://github.com/anthropics/claude-code/issues/29373
- S26 https://github.com/anthropics/claude-code/issues/69003
- S27 https://github.com/zed-industries/zed/pull/54723
- S28 https://github.com/zed-industries/zed/pull/58962
- S29 https://github.com/anomalyco/opencode/issues/17680
- S30 https://github.com/anomalyco/opencode/issues/25657
- S31 https://github.com/anomalyco/opencode/issues/12453
- S32 https://github.com/open-webui/open-webui/discussions/20470
- S33 https://github.com/open-webui/open-webui/discussions/20878
- S34 https://github.com/open-webui/open-webui/issues/34492
- S35 https://github.com/anomalyco/opencode/issues/10372
- S36 https://github.com/anomalyco/opencode/issues/29992
- S37 https://github.com/anomalyco/opencode/issues/16622
- S38 https://github.com/zed-industries/zed/pull/54365
- S39 https://github.com/anthropics/claude-code/issues/113695
- S40 https://github.com/anthropics/claude-code/issues/48045
- S41 https://github.com/zed-industries/zed/issues/50434
- S42 https://community.openai.com/t/chatgpt-web-update-removed-message-version-arrows-cannot-access-edited-message-history/1374666 ; https://community.openai.com/t/editing-an-earlier-message-resets-all-downstream-branch-selections/1384005
- S43 https://github.com/MintCat98/ChatTree/issues/202
- S44 https://github.com/cline/cline/issues/5559 ; https://github.com/cline/cline/issues/10596
- S45 https://github.com/cline/cline/issues/6667
- S46 https://github.com/cline/cline/issues/8354
- S47 https://community.openai.com/t/codex-follow-up-behavior-require-cmd-enter-settings-ignored/1378782
- S48 https://github.com/openai/codex/issues/50245
- S49 https://forum.cursor.com/t/cursor-3-where-are-the-checkpoints/157319
- S50 https://docs.openwebui.com/getting-started/essentials
- S51 https://github.com/open-webui/open-webui/discussions/3588
- S52 https://github.com/open-webui/open-webui/issues/35245
- S53 https://github.com/zed-industries/zed/pull/61245
- S54 https://github.com/zed-industries/zed/discussions/55911

Content from these sources was summarized in my own words, not quoted.

## What I skipped or did not check

- Claude.ai and ChatGPT chat apps: relied on help pages and community threads, so many cells are **y**, not **Y**.
- Cursor's own docs (redirected off-domain, not followed), Conductor's chat features beyond the workflow page, Warp's pinning and folders, Cline's slash and @ details, and LibreChat's folders were not read in full.
- Open WebUI model-switch, edit and regenerate details come from its index page and search snippets.
- I did not run any product. Nothing here was tested, and counts are a floor because of the **?** cells.
- Risk: the "Cursor 3" and Claude Code desktop issue numbers are from a moving tracker. Re-check before quoting them.
