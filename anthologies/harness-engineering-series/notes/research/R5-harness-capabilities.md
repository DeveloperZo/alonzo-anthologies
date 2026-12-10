# R5: Harness functionality, and where the line is

Date: 2026-12-07 (revision 2: primary sources, OpenCode 1.19.6 verified from source, effort backed by Studio code). Author: Gatekeeper (R5 researcher).
Read-only research. Only GET requests to the live OpenCode server (127.0.0.1:4400). Source for OpenCode was read from the GitHub tag `v1.19.6` (commit `f4e363c8295fa90a03dddc451882fffe8fbce357`, [tag ref](https://api.github.com/repos/anomalyco/opencode/git/refs/tags/v1.19.6)); the installed package is a 213 MB compiled binary (`studio\.tools\node_modules\opencode-windows-x64\bin\opencode.exe`), so there is no source on disk to cite. Local copies of the files I cite lived in my scratch folder; line numbers below are for the tag.

Scope: what a frontier agent harness does, and whether Studio (OpenCode 1.19.6 engine, Cognee 1.6.12 memory, Ollama now and llama.cpp on habanero later, our Node server) can PROVIDE it, PROVIDE-LITE it, or it is FRONTIER-LOCKED. Model answer quality is not a criterion anywhere.

## 0. Verdict first

- **True locks: 0.** Nothing on the list needs a closed model capability, a hosted-only service we cannot replace, or frontier-scale compute.
- **Three closed services that look like locks, each replaceable:** Anthropic cloud scheduled tasks and cloud sessions, Cursor cloud-agent VMs, the IDE tab-completion model (section 4).
- **Top 5 to build:** (1) main chat with routing and the Threads panel, (2) approval cards (already exist, harden), (3) per-turn diff and revert (not started), (4) run visibility: todo, child sessions, background status, (5) context meter with compaction (meter exists, compaction not).
- **Two corrections to revision 1, found by reading 1.19.6 source:**
  1. `websearch` is **off for our Ollama provider** unless we start OpenCode with `OPENCODE_ENABLE_EXA` or `OPENCODE_ENABLE_PARALLEL` ([registry.ts:58-65, 293-294](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/opencode/src/tool/registry.ts#L58-L65)). The five-provider list in the public docs is a newer version. Revision 1 said "P with a key"; the better route is a search MCP server (SearXNG or Tavily), because the built-in providers are hosted Exa and Parallel only.
  2. The `background` option on `shell` is **not in 1.19.6** (`tool/shell.ts` has no such parameter). Only the `task` tool has `background`, and that needs `OPENCODE_EXPERIMENTAL_BACKGROUND_SUBAGENTS` ([task.ts:58, 97-100](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/opencode/src/tool/task.ts#L97-L100), [runtime-flags.ts:43](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/opencode/src/effect/runtime-flags.ts#L43)). The live server confirms the flag is off: `/experimental/capabilities` returns `{"backgroundSubagents":false}`.

## 1. OpenCode 1.19.6, verified from source and the live `/doc`

Method: for each capability, (a) route exists in live `GET /doc` (OpenAPI 3.1, 150 paths, fetched today), (b) handler or tool in the v1.19.6 source at the cited file and line. Base for file links: `https://github.com/anomalyco/opencode/blob/v1.19.6/`. "Docs say" means the public docs page describes something 1.19.6 does not have.

| Capability | Live route in `/doc` | Source at v1.19.6 (file:line) | What 1.19.6 actually has | Docs vs 1.19.6 |
|---|---|---|---|---|
| Revert / unrevert | `POST /session/{id}/revert`, `/unrevert` | `packages/opencode/src/session/revert.ts:38-75` (revert), `:21-22` (interface); routes `server/routes/instance/httpapi/groups/session.ts:99-100, 369, 383`; snapshots `snapshot/index.ts:36-44` (`restore`, `revert`, `diff`, `diffFull`) | Reverts to a message or part: tracks a snapshot, undoes file patches for later parts, stores `revert.{messageID, partID, snapshot, diff}` on the session. Refuses while the session is busy (`revert.ts:39`). Undo is reversible with `unrevert` | Matches. Also a newer `/api/session/{id}/revert/stage|commit|clear` family in `/doc`, not exercised |
| Fork | `POST /session/{id}/fork` | `groups/session.ts:59, 90, 240`; `session/session.ts` (`ForkInput`, `parentID` at 85, 125) | Forks a session, optionally from a message; child has `parentID` | Matches |
| Children (subagent sessions) | `GET /session/{id}/children` | `groups/session.ts:82, 144-153` | Lists child sessions | Matches |
| Todo | `GET /session/{id}/todo`; SSE `todo.updated` | tool `tool/todo.ts:14-25` (`todowrite`, permission `todowrite`); store `session/todo.ts:11-21` | Model writes todos; stored per session; event emitted (Studio already consumes it, `engines/opencode.js:98`) | Matches |
| Diff per message | `GET /session/{id}/diff`; `GET /vcs/diff` | `groups/session.ts:84, 168-176` ("changes that resulted from a specific user message") | Per-message file diffs | Matches |
| Permissions | `GET /permission`, `POST /permission/{id}/reply` | `permission/index.ts:12-14, 28-33, 67-93` (`ask`, `reply`, evaluate, default action `ask`); routes `groups/permission.ts:11, 21, 31` | Ordered rules, last match wins, replies once, always or reject. Studio already handles this (`engines/opencode.js:89-97`) | Docs describe V2 keys (`permissions` array, actions `shell`, `subagent`). Live config uses V1 `permission` and tool ids `bash`, `task` (live `/config`, `/experimental/tool/ids`). `agent/agent.ts` also holds `plan_enter/plan_exit` rules (`:127, 149, 164`) |
| Question tool | `GET /question`, reply, reject | `groups/question.ts:22, 32, 45`; `tool/registry.ts:207` (enabled for clients `app`, `cli`, `desktop` or flag) | Agent can ask the user a question; Studio is not one of those client types unless `enableQuestionTool` is set | New finding: our server client may not get the `question` tool; check `flags.client` before relying on it |
| Subagents (`task`) | `GET /agent`, `/session/{id}/children` | `tool/task.ts:46-60` (params: `subagent_type`, `task_id`, `background`), `:85-100` (background gate), `:189`, `:227-280` (background result injection); `agent/subagent-permissions.ts` | Child session per call, synchronous by default. Background mode only when the experimental flag is on. Live agents: build, plan, general, explore, hidden compaction, summary, title | Docs: subagents "always run in the background", nesting depth one. 1.19.6: synchronous unless flag; depth not verified |
| Background sessions | `POST /experimental/session/{id}/background`, `GET /experimental/capabilities` | `groups/experimental.ts:28-30, 235`; `handlers/experimental.ts:39-40, 159-170` (returns false unless flag) | Promote running subagent jobs to background; flag-gated | Docs: background shell. 1.19.6: **no `background` on shell** (grep of `tool/shell.ts`: none). Shell supports `timeout`, `workdir` (default 2 min, `shell.ts:347`) |
| Compaction | `POST /session/{id}/summarize`; newer `POST /api/session/{id}/compact`, `GET /api/session/{id}/context` | `session/compaction.ts:28-33` (`PRUNE_MINIMUM` 20000, `PRUNE_PROTECT` 40000, preserve-recent 2000 to 15000 tokens), `:165-189` (`prune`, `isOverflow`); `session/overflow.ts:6-17` (20000-token buffer, `cfg.compaction.reserved`) | Auto-compaction when usable context is exceeded, prune of old tool output, hidden `compaction` agent. Context size comes from `limit.context` in the provider config (our 64k) | Matches. Studio run log shows R27 (`/compact`) failed in headless mode: unproven on our live path |
| Hooks / plugins | none (loaded in process) | `packages/plugin/src/index.ts:224` (`event`), `:234-327` (`chat.message`, `chat.params`, `permission.ask`, `command.execute.before`, `tool.execute.before`, `shell.env`, `tool.execute.after`, `experimental.session.compacting`, `experimental.chat.system.transform`, `experimental.compaction.autocontinue`, `tool.definition`); loader `plugin/index.ts:255-259` (event dispatch), `plugin/loader.ts` | In-process JS/TS plugins with before/after tool hooks and an event feed. Config key is `plugin` (live `/config` has `"plugin":[]`) | Docs show `plugins` and a `.opencode/plugins/` layout (V2). Check which key 1.19.6 reads before shipping a plugin |
| Skills | `GET /skill`; `skill` tool | `skill/index.ts:21-25, 178-200` (scans `.claude` and `.agents` skill dirs in home and up the tree, plus `.opencode/{skill,skills}`; env `OPENCODE_DISABLE_CLAUDE_CODE_SKILLS` turns the Claude dir off, `runtime-flags.ts:29`); `tool/skill.ts` | **Reads `SKILL.md` from `~/.claude/skills`, `~/.agents/skills` and project `.claude/skills` by default.** Our existing Claude-style skills load with no copy | Docs: listed in tools page. New: reuse of Claude Code skill folders is verified in source |
| MCP | `GET/POST /mcp`, `/mcp/{name}/connect|disconnect|auth` | `mcp/index.ts` (37 KB), routes `groups/mcp.ts`; live `/mcp` shows 6 servers `connected` | Local (stdio) and remote servers, OAuth endpoints, per-server connect/disconnect | Matches. Docs add Code Mode (`execute`) which needs `OPENCODE_EXPERIMENTAL_CODE_MODE` (`tool/registry.ts:118`, `runtime-flags.ts:48`) |
| Worktrees | `GET/POST/DELETE /experimental/worktree`, `POST .../reset`, `/experimental/workspace` | `worktree/index.ts:19-41` (create/remove/reset, events), `groups/experimental.ts:63-70, 176-212` | Create, list, remove, reset worktrees; workspace adapter `worktree` exists live | Matches (marked experimental) |
| Web search | tool id `websearch` appears in `/experimental/tool/ids` | `tool/registry.ts:58-65, 293-294` (only when provider is `opencode`/`opencode-go`, or `OPENCODE_ENABLE_EXA` or `OPENCODE_ENABLE_PARALLEL`); `tool/websearch.ts:27-37` (providers: exa, parallel) | Hosted Exa or Parallel only, hidden from our Ollama provider by default | Docs: five providers plus config key `websearch`. Not in 1.19.6 |
| Web fetch | tool id `webfetch` | `tool/webfetch.ts` | Works without key | Matches |
| PTY / terminals | `/pty` routes | `groups/pty.ts` | WebSocket terminals | Not needed (IDE owns the terminal) |
| Plan mode | `plan` agent live | `tool/plan.ts`; `registry.ts:248` (plan tool only when `experimentalPlanMode` and client `cli`) | Read-only `plan` agent works; the enter/exit plan tool is CLI-only | Studio can switch agent per prompt instead |
| Sessions list, status, share | `/session`, `/session/status` | `groups/session.ts:111-133, 279-300` | Share is disabled in our config (`"share":"disabled"`) | OK |

The installed package matches the tag by version only (live `/global/health` says 1.19.6); I did not hash the binary against a release build.

## 2. Competitor matrix, with sources

Cell codes: **✔** = read on the cited page; **~** = only a search snippet or index line seen (weaker); **n/s** = not sourced. Source IDs are in section 7. Where a page is the product's own docs, I cite that page.

| Capability | Claude Code | Codex | Cursor (docs now served as "Grok Build" at docs.grok.com) | Kiro (IDE/CLI) | Kiro Crew |
|---|---|---|---|---|---|
| Subagents / parallel | ✔ [C5]: own context window, own tools, built-in Explore and Plan, custom agents | ✔ [X2]: spawn in parallel, `/subagents` to switch threads, custom agents | ✔ [U2] `subagentStart/Stop` hooks; [U1] parallel cloud agents | ✔ [K2] specs run independent tasks in concurrent waves | ✔ [R1] background subagents with own session, activity panel, stop and retry |
| Hooks | ✔ [C2]: many events (PreToolUse, PostToolUse, Stop, SubagentStart, PreCompact, WorktreeCreate...), shell, HTTP, prompt and subagent handlers | n/s (hooks page 404) | ✔ [U2]: `hooks.json`, `beforeShellExecution`, `preToolUse`, `preCompact`, `stop`; JSON over stdio | ✔ [K1]: `.kiro/hooks/*.json`, PreToolUse, PostFileSave, Stop; command or agent actions | n/s |
| Skills / procedures | ✔ [C6]: `SKILL.md`, bundled skills, commands merged into skills, Agent Skills standard | ✔ [X3]: `SKILL.md`, progressive disclosure, 2 percent context budget, `$` or `/skills` | ✔ [U6]: Agent Skills standard, `.agents/skills`, `.cursor/skills`, built-in `/loop`, `/review` | n/s (steering [K3] is rules, not skills) | ~ [R3] points to a skills doc; not read |
| Checkpoints / rewind | ✔ [C1]: checkpoint per prompt, `/rewind` code, conversation or both, summarize from here, 100 snapshots, ~30 days | n/s | ~ [U7] snippet: automatic snapshots of agent edits, restore | ✔ [K4]: checkpoint per prompt, restore code and context; fork conversation; no tracking of bash or MCP edits | n/s |
| Permissions / sandbox | ✔ [C7], [C3]: modes, rules, OS sandbox on macOS, Linux, WSL2; **native Windows unsandboxed** | ✔ [X4], [X8]: OS sandbox plus approval policy, native Windows sandbox in the app | n/s ([U1] covers VM isolation only) | n/s | ✔ [R1]: subagents inherit the session's approval mode |
| MCP | ✔ [C9]: servers, channels that push into a session | ✔ [X1]: `codex mcp`, inspect tools before use | ✔ [U4]: stdio, SSE, streamable HTTP; tools, prompts, resources, elicitation, MCP Apps | ~ [K7] snippet: MCP applies on CLI V3 | ✔ [R4]: Customize panel, always-allow per tool, two managed servers |
| Git worktrees | ✔ [C8]: `claude --worktree <name>` | ✔ [X6]: Worktree mode, handoff between Local and Worktree, detached HEAD by default | n/s | n/s | n/s |
| Background / scheduled | ✔ [C4], [C11]: `/loop`, desktop and cloud scheduled tasks (cloud min 1 h), agent view for background sessions | ✔ [X5], [X7]: scheduled tasks (RRULE), event triggers, worktree per run; Codex Cloud | ✔ [U1]: cloud agents on isolated VMs, start from Slack, GitHub, web, API | ~ [K8] snippet: Kiro Web automations in a cloud sandbox | ✔ [R2]: cron prompts, scripts or commands, per-job timezone, logs tab |
| Resume / fork | ✔ [C8]: `--continue`, `--resume`, fork | ✔ [X1]: `codex resume` | n/s | ✔ [K5]: `--resume`, `--resume-id`, session dashboard, `/chat save` archive | n/s |
| Context / compaction | ✔ [C10], [C1]: auto-compact, `/compact`, what survives, subagent isolation | n/s | ✔ [U2]: `preCompact` hook (observes compaction) | n/s | ✔ [R3]: context assembly order, per-turn additions |
| Plan / todo | ✔ [C8]: plan mode (`--permission-mode plan`) | ✔ [X1]: "plan a change" in the loop | n/s | ✔ [K2]: requirements, design, tasks with live status | n/s |
| Rules / memory files | ✔ [C10]: CLAUDE.md, auto memory, path-scoped rules, AGENTS.md | ✔ [X9]: AGENTS.md layering, 32 KiB cap, override files | ✔ [U3]: `.cursor/rules` `.mdc`, user and team rules, AGENTS.md | ✔ [K3]: steering files, workspace and global | ✔ [R3]: memory blocks injected at session start |

Tally (12 capabilities × 5 products = 60 cells):

| | Count |
|---|---|
| Revision 1 sourced (page cited) | 12 (Claude Code: subagents, hooks, checkpoints, permissions, background; Codex: subagents, MCP, resume, permissions, plan; Cursor: background; Kiro: hooks) |
| Now ✔ read | 40 |
| Now ~ snippet only | 4 |
| Still n/s | 16 |
| **Moved from unsourced to sourced** | **32** (28 read, 4 snippet) |

What is still n/s, plainly. Codex: hooks, checkpoints, context. Cursor: permissions, worktrees, resume, plan. Kiro: skills, permissions, worktrees, context. Kiro Crew: hooks, checkpoints, worktrees, resume, plan. I looked for the Codex hooks page (404) and Cursor's checkpoint page (redirect to another origin that I did not follow). I did not read the Codex open-source CLI source tree; [X9] is the repo README only. Marking them n/s is more honest than guessing.

## 3. Capability map: the line, with verified OpenCode state and Studio effort

Effort evidence cites Studio code (all under `F:\Programming\alonzo-anthologies\anthologies\harness-engineering-series\studio\`; `server.js` is 637 lines, `engines\opencode.js` is 114). "Exists" means I read the lines. Studio makes **no** calls to `/session/{id}/revert`, `/fork`, `/summarize`, `/children`, `/diff`, `/experimental/worktree` or `/command` (grep across `server.js`, `engines\*.js`, `public\*.js`: zero hits).

| # | Capability | OpenCode 1.19.6 (section 1) | Studio today (code) | What to build | Effort, evidence | Verdict |
|---|---|---|---|---|---|---|
| 1 | Agent loop, tool calling | Full loop; `prompt_async`, `abort` | `engines/opencode.js:17-112` runs a turn, maps SSE events to Studio events; steer at `:8-16`; abort at `:111` | Event-to-UI polish, stop button | **S**: loop exists | P |
| 2 | Planning, todo | `todowrite`, `/todo`, `todo.updated` | `engines/opencode.js:98-100` stores `thread.plan` and sends `plan.update` | Todo strip in the thread view | **S**: data path exists | P |
| 3 | Subagents, parallel | `task` tool (sync by default); background needs env flag | Not used: `/children` never called. Env for OpenCode is set in `scripts/opencode-serve.ps1:9-13`, so a flag is one line | Child-thread rows; set `OPENCODE_EXPERIMENTAL_BACKGROUND_SUBAGENTS` and test; fan-out runner for jobs | **M**: no code today; flag is experimental | P |
| 4 | Routing, hand-off | Agent and model per prompt (`model` in `prompt_async`, `engines/opencode.js:48`) | Per-bot threads and bots exist (`server.js:546-595`); no router or @mention logic found | Router: @mention, then rules, then a small classifier call; hand-off = child session with a brief | **M**: new module; bots and threads exist | P |
| 5 | Context meter, compaction | Auto-compaction and `/summarize`; limit from provider config | Meter data exists: `ctx` read from OpenCode's provider config (`engines/opencode.js:31-32`), `recordUsage` with `_ctx` (`:79-80`), `ctx_max` (`server.js:275-279`). No compact button, no call to `/summarize` | Compact button, threshold auto-compact, prove R27 on live path | **S**: UI plus one POST; R27 failed headless so allow time | P |
| 6 | MCP, custom tools | `/mcp` routes, 6 servers live | Studio is itself an MCP server per bot (`server.js:475-487`); config built by `scripts/opencode-config.js` | Settings page: list, connect, disconnect | **S** | P |
| 7 | Hooks | Plugin hooks (list in section 1); config key to verify | None | Small plugin that posts `tool.execute.before/after` and stop events to Studio; Studio runs lint/tests | **M**: new code; V1/V2 key unverified | P |
| 8 | Skills | Reads `.claude/skills`, `.agents/skills`, `.opencode/skills` | `SKILLS-HARVESTED.md` exists in studio folder; no skill UI | Skill list from `/skill`, enable per bot; put our skills in `~/.agents/skills` | **S** | P |
| 9 | Long-term memory | none | Cognee wired per bot, proven (`WIRING-EVIDENCE.md`, `server.js:92-93` cognify) | Viewer, forget, citation chips | **S**: core exists | P (done) |
| 10 | Checkpoints, rewind | `/revert`, `/unrevert`, `/diff` (section 1) | None. Studio has artifact version revert only (`server.js:168-171, 613-615`), a different thing. Tool diffs are captured in results (`engines/opencode.js:74`) | "Revert to here" with diff preview; conversation-only vs code; warn on edits made outside the agent (same limit Kiro documents [K4]) | **M**: new UI plus busy-state handling (`revert.ts:39`) | P |
| 11 | Worktree per task | `/experimental/worktree` | None. `ocDir` is the bot root (`engines/opencode.js:19`); IDE deep link exists (`public/ideLink.js`) | "Run in worktree" toggle, cleanup | **S to M**: API simple, but `ocDir` per thread needs care (`:27`) | P |
| 12 | Permissions, approvals | ask/allow/deny, reply once/always/reject | Approvals registry and cards: `server.js:225-240`, list `:495`, reply `:458-459`; OpenCode path `engines/opencode.js:89-97`; non-interactive runs reject (`:91`) | Rule editor; confirm Studio's decision strings map to `once/always/reject` | **S**: exists. OS sandbox: **M** (WSL2 or container on Windows; [sandbox-runtime](https://github.com/anthropics/sandbox-runtime) on Mac) | P (approvals), L (OS sandbox) |
| 13 | Background, scheduled | No shell background in 1.19.6; sessions run async via `prompt_async` | Timer scheduler runs a prompt every N minutes: `server.js:389-414`, API `:533-541`, UI list `public/app.js:576` | Cron or RRULE expression, per-job timezone, run log, worktree per run | **S**: base exists, interval only | P |
| 14 | Notifications | `/event` stream | Notification store and routes: `server.js:205-207, 502-504`; approval and schedule events call `notify` (`:238`, `:407`) | Browser notification and tab badge; phone push optional | **S** | P |
| 15 | Resume, fork | `/session`, `/fork` | Threads persist (`server.js:573-595`); OpenCode session id kept in `thread.ocSession` (`engines/opencode.js:27`); no fork | "Fork from here" | **S** | P |
| 16 | Read other harnesses' sessions | no | none | Adapters per `SESSION-SOURCES.md`: Claude Code, Kiro first | **M** per adapter | L |
| 17 | Web search, fetch | `webfetch` works; `websearch` off for Ollama provider | none | Add a search MCP server (SearXNG or Tavily) in `opencode-config.js`, or set `OPENCODE_ENABLE_EXA` | **S** | P |
| 18 | Browser control | Docs' `browser` namespace is desktop-app only (not verified in 1.19.6; no `browser` route in `/doc`) | none | Playwright MCP in OpenCode config; screenshots to artifacts | **M** | P |
| 19 | Computer use | none | none | Vision model plus screenshot/click MCP | **L** | L |
| 20 | Code review, PR flow | `/vcs/diff`, `/command` (`/review` command template ships, `command/template/review.txt`) | none | Review panel using a read-only reviewer session; `gh` after approval | **M** | P |
| 21 | Cost, token accounting | per-session `tokens`, `cost` fields | `recordUsage` per step (`engines/opencode.js:79-80`) | Per-thread and per-day bars | **S** | P |
| 22 | Multi-machine | model is a base URL | `baseUrl`, `opencodeUrl`, `memoryUrl` in settings (`server.js:20`) | Config switch for habanero; authenticated tunnel for remote UI | **S to M** | P |
| 23 | Verification of agent output | none | none in Studio; harness has checks and failure ladder (`harness\`) | Run checks after each task, block "done" until green | **M** | P |
| 24 | Slash commands, custom agents | `/command`, `/agent` | none | Palette from `/command`; fix R29 | **S** | P |
| 25 | Attachments, images | `read` passes images and PDFs (docs; model must accept images) | none | Drag-drop; gate by model flag | **S** | P (model choice) |
| 26 | LSP | none configured | none | skip; IDE owns it | none | out of scope |
| 27 | IDE tab completion | none | none | skip | none | out of scope |

Count: P 23 (rows 1-15, 17, 18, 20-25; row 12's OS sandbox is L), L 2 (rows 16, 19), out of scope 2, X 0.

Effort changes from revision 1: scheduler M to S (`server.js:389-414` exists); notifications S confirmed; approvals S (done); subagents M, now with the experimental flag named; worktree S to M because `ocDir` is fixed per bot.

## 4. True locks, and the look-alikes

**True locks: none.** A lock needs proof: a closed model capability, a hosted-only service, or frontier-scale compute. I found none for this list.

| Item | Why it looks locked | Proof it is not | Workaround |
|---|---|---|---|
| Anthropic cloud scheduled tasks and cloud sessions [C12 snippet, C4] | Run on Anthropic infrastructure, work with laptop closed; 1-hour minimum | The feature is "a prompt, repos and connectors run on a schedule"; Claude Code's own table lists desktop (your machine) as the same idea [C4] | Our scheduler on an always-on machine: habanero after Dec 22; until then lemonpepper must be on |
| Cursor cloud agents [U1] and Codex Cloud [X7] | Isolated VMs, start from Slack or phone | Isolation is a VM plus cloned repo; handoff is branch push | Worktree per task, optional container; parallel count bounded by llama.cpp slots |
| IDE tab-completion model | Hosted custom model [U2 shows Tab hooks] | Out of IHE scope; we sit beside the IDE | Use the IDE's own completion |

Limits to state in the product (not locks):
- Native Windows has no OS sandbox in Claude Code [C3]; OpenCode has none. Codex ships a native Windows sandbox in its app [X8]. We rely on permission rules, WSL2 or a container.
- Websearch needs a search MCP server or an Exa/Parallel flag (1.19.6, section 0).
- Parallel agents are bounded by model-server slots.

## 5. Top 10 by value (one person, own repos, beside an IDE)

1. Main chat with routing and Threads panel (rows 4, 15).
2. Approval cards (row 12), already built; harden the decision mapping.
3. Per-turn diff and revert (row 10), the main gap with the safest payoff.
4. Run visibility: todo, child sessions, tool calls (rows 1-3).
5. Context meter and compaction (row 5).
6. Memory viewer and forget (row 9).
7. Worktree per task with IDE deep link (row 11).
8. Post-run validation (row 23).
9. Scheduled runs with notifications (rows 13, 14), extend what exists.
10. Skills and commands (rows 8, 24), cheap because OpenCode reads `.claude/skills` already.

## 6. Build order

1. Event plumbing to thread states (Waiting on you, Running, Idle). S.
2. Approvals hardening, `/permission` mapping tests. S.
3. Thread view: todo, tool calls, per-message diff (`/diff`). S to M.
4. Main chat and router. M.
5. Revert and unrevert with diff preview. M. First prove `/revert` on 1.19.6 in a scratch session.
6. Context meter completion, compact button; fix R27 and R29. S.
7. Worktree per task. S to M.
8. Post-run validation. M.
9. Scheduler upgrade (cron, run log) and notifications. S.
10. Skills browser, command palette, MCP settings, search MCP. S each.
11. Child sessions and background flag. M.
12. Session-source adapters (Claude Code, then Kiro). M each.
13. Playwright MCP. M.
14. OS sandbox. M.
15. Review panel and PR button. M.
16. Computer use. L, optional.

## 7. Source list (all fetched 2026-12-07 unless noted; "snippet" = search result text only)

Claude Code (code.claude.com/docs/en):
- C1 [checkpointing](https://code.claude.com/docs/en/checkpointing)
- C2 [hooks](https://code.claude.com/docs/en/hooks)
- C3 [sandboxing](https://code.claude.com/docs/en/sandboxing)
- C4 [scheduled tasks](https://code.claude.com/docs/en/scheduled-tasks)
- C5 [subagents](https://code.claude.com/docs/en/sub-agents)
- C6 [skills](https://code.claude.com/docs/en/skills)
- C7 [permissions](https://code.claude.com/docs/en/permissions)
- C8 [common workflows: resume, worktrees, plan mode](https://code.claude.com/docs/en/common-workflows)
- C9 [MCP](https://code.claude.com/docs/en/mcp)
- C10 [context window](https://code.claude.com/docs/en/context-window)
- C11 [agent view](https://code.claude.com/docs/en/agent-view)
- C12 [cloud scheduled tasks](https://code.claude.com/docs/en/routines) (snippet; page dated by the search index 2026-12-01)

Codex (OpenAI):
- X1 [Codex CLI overview](https://learn.chatgpt.com/docs/codex/cli) (the old developers.openai.com address redirects here)
- X2 [subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents.md)
- X3 [build skills](https://learn.chatgpt.com/docs/build-skills.md)
- X4 [agent approvals and security](https://learn.chatgpt.com/docs/agent-approvals-security.md)
- X5 [scheduled tasks](https://learn.chatgpt.com/docs/automations.md)
- X6 [worktrees](https://learn.chatgpt.com/docs/environments/git-worktrees.md)
- X7 [Codex Cloud](https://learn.chatgpt.com/docs/codex)
- X8 [combined docs export, Windows app and sandbox section](https://learn.chatgpt.com/docs/llms-full.txt)
- X9 [AGENTS.md page](https://learn.chatgpt.com/docs/agent-configuration/agents-md.md) and [openai/codex repo README](https://github.com/openai/codex) (Apache-2.0; source tree not read)

Cursor (docs now at docs.grok.com; cursor.com/docs redirects):
- U1 [cloud agents](https://docs.grok.com/build/agents-window/cloud-agent)
- U2 [hooks](https://docs.grok.com/build/agents-window/hooks)
- U3 [rules](https://docs.grok.com/build/agents-window/rules)
- U4 [MCP](https://docs.grok.com/build/agents-window/mcp)
- U6 [skills](https://docs.grok.com/build/agents-window/skills)
- U7 [checkpoints](https://docs.cursor.com/es/agent/chat/checkpoints) (snippet only; the English page redirected to another origin I did not follow)
- U8 [CLI changelog 2026-01-16, cloud handoff](https://cursor.com/changelog/cli-jan-16-2026) (snippet); [computer-use blog](https://cursor.com/blog/agent-computer-use) (snippet, published 2026-02-24 per index)

Kiro (kiro.dev/docs):
- K1 [hooks](https://kiro.dev/docs/hooks/) (page updated 2026-11-15)
- K2 [specs](https://kiro.dev/docs/specs/)
- K3 [steering](https://kiro.dev/docs/steering/)
- K4 [checkpoints and rewind](https://kiro.dev/docs/checkpoints/)
- K5 [CLI session management](https://kiro.dev/docs/cli/chat/session-management/)
- K7 [CLI docs home](https://kiro.dev/docs/cli/) (snippet)
- K8 [web automations](https://kiro.dev/docs/web/automations/) (snippet)

Kiro Crew:
- R1 [subagents](https://kiro.dev/docs/crew/features/subagents/) (page updated 2026-09-30)
- R2 [scheduling](https://kiro.dev/docs/crew/features/cron/)
- R3 [context management, GitHub docs/architecture](https://github.com/kirodotdev/KiroCrew/blob/main/docs/architecture/context-management.md) (truncated read)
- R4 [MCP integrations](https://kiro.dev/docs/crew/capabilities/mcp-tools/) (page updated 2026-11-18)

OpenCode:
- [tag v1.19.6 ref](https://api.github.com/repos/anomalyco/opencode/git/refs/tags/v1.19.6); files read at that tag: `packages/opencode/src/{session/revert.ts, session/compaction.ts, session/overflow.ts, session/todo.ts, session/session.ts, snapshot/index.ts, permission/index.ts, tool/{task,todo,registry,shell,websearch,webfetch,skill,plan}.ts, skill/index.ts, worktree/index.ts, plugin/{index,loader}.ts, agent/{agent,subagent-permissions}.ts, effect/runtime-flags.ts, server/routes/instance/httpapi/{groups,handlers}/{session,permission,question,mcp,experimental}.ts}`, `packages/plugin/src/index.ts`
- Live server GETs on 127.0.0.1:4400 (`/doc`, `/config`, `/agent`, `/mcp`, `/skill`, `/vcs`, `/permission`, `/experimental/*`, `/global/health`), 2026-12-07
- Public docs (describe V2): [tools](https://opencode.ai/docs/tools/), [permissions](https://opencode.ai/docs/permissions/), [plugins](https://opencode.ai/docs/plugins/), [web search](https://opencode.ai/docs/websearch/)

Cognee: [sessions and caching](https://docs.cognee.ai/core-concepts/sessions-and-caching), [persistent memory](https://docs.cognee.ai/guides/persistent-memory-across-sessions), [recall](https://docs.cognee.ai/core-concepts/main-operations/recall), [feedback](https://docs.cognee.ai/guides/feedback-system) (search snippets, 2026)

Studio code read: `studio\server.js`, `studio\engines\opencode.js`, `studio\scripts\opencode-serve.ps1`, `studio\scripts\opencode-config.js`, `studio\public\ideLink.js`; existing notes `SESSION-SOURCES.md`, `harness\HARNESS.md`, `harness\demo\RUN-LOG.md`, `studio\WIRING-EVIDENCE.md`.

## 8. Not verified

- The binary was not hashed against the tag; version match is by `/global/health`.
- I made no POSTs, so `revert`, `fork`, `summarize` and background behaviour on the live server are read from source, not exercised.
- Whether the Studio client counts as `app`/`cli`/`desktop` for the `question` tool (`registry.ts:207`) is unchecked.
- Which config key (`plugin` or `plugins`) 1.19.6 reads for plugins is inferred from the live `/config` output, not from the config schema.
- 16 competitor cells remain unsourced (section 2). Codex source tree, Codex hooks, Cursor checkpoints (full page), Kiro skills and permissions, Kiro Crew hooks and checkpoints are the gaps.
- Effort sizes are estimates, now tied to code that exists.

## 9. Skills we are missing

None of the installed skills (serennovas-*, gkb-*, Kiro Crew skills) cover these.

| Skill | Purpose | What it checks |
|---|---|---|
| `studio-committee-review` | Several reviewers with different lenses on one change, then merge | Each finding has file and line; disagreements listed; "looks good" needs evidence |
| `studio-input-validation` | Validate every Studio HTTP and MCP input at the boundary | Schema per route, size caps, path traversal, id formats, bad-input tests (Studio routes in `server.js:437-622`) |
| `studio-post-run-validation` | After an agent task, prove it did what was asked | Tests, lint, typecheck; diff matches the ask; no files outside scope; tamper control like the wiring test |
| `studio-ui-test-run` | Drive the live UI with Playwright and capture evidence | Each criterion has a screenshot or DOM assertion; console clean; two widths |
| `opencode-api-probe` | Probe OpenCode endpoints safely in a scratch session | GET-only by default; records version and result per route; closes the "not exercised" gaps in section 8 |
| `opencode-source-audit` | Re-verify capability claims against the tag matching the running version | Fetches the tag, greps cited file:line, flags docs-vs-version drift (found two this round) |
| `harness-capability-audit` | Re-run this map when OpenCode or Cognee versions change | Re-probes routes and tool ids; diffs against this file |
| `session-adapter-fixture` | Build and test a session-source adapter | Fixture per version, unknown-line count, version gate, redaction |
| `local-model-readiness` | Check habanero's llama.cpp setup after Dec 22 | Base URL, context size, slots, tool-call format, selfcheck; no quality judgement |
| `scheduler-job-safety` | Review scheduled jobs before they run unattended | Budget caps, permission scope, kill switch, run log |

Content from external pages was summarised, not quoted, for licensing compliance.
