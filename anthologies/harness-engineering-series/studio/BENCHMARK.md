# BENCHMARK: frontier harness UIs, job by job

Read 2026-12-06. Sources are public docs, changelogs and blogs, linked inline. Content was rephrased for compliance with licensing restrictions; no passage over 30 words is quoted. I did not run each product: claims about them are what their own docs say, not what I tested.

Studio's verdict per job is one of **same** (copy the proven pattern), **better** (Studio has an edge the leader lacks), **different** (Studio deliberately does it another way), or **IDE** (Studio does not do it; it deep-links to VS Code or Kiro IDE, see DESIGN.md "Not ours").

## The leaders, one line each

- **Claude Code desktop** (redesign April 2026): multi-session sidebar you can filter by status, project or environment; sessions archive themselves when their PR merges; drag-and-drop panes for terminal, editor, preview, diff. [Anthropic blog](https://claude.com/blog/claude-code-desktop-redesign), [buildfastwithai summary](https://www.buildfastwithai.com/blogs/claude-code-desktop-redesign-2026).
- **OpenAI Codex app** (Feb 2026): one thread per agent, threads grouped by project, built-in git worktrees, comment on the diff in the thread, scheduled background tasks. [verdent guide](https://www.verdent.ai/guides/what-is-codex-app), [dev.to](https://dev.to/damogallagher/openai-shipped-a-codex-macos-app-multi-agent-threads-built-in-git-worktrees-3aoh).
- **Cursor** 2.0 to 3.x: up to eight parallel agents on one prompt in worktrees; an Agents Window; tiled panes to compare agents; automatic judging that recommends the best of several runs. [2.0 changelog](https://cursor.com/changelog/2-0), [3.1 tiled layout](https://cursor.com/changelog/3-1), [2.2 multi-agent judging](https://cursor.com/changelog/2-2), [worktrees docs](https://cursor.com/docs/configuration/worktrees).
- **OpenCode** web and TUI: same sessions from TUI, desktop and web on one server; command palette jumps to any session by id; `opencode://session/<id>` deep links. [changelog](https://opencode.ai/changelog), [shared server](https://www.itechguides.com/can-multiple-opencode-clients-use-the-same-server-sessions-access-and-syncing-explained/).
- **Conductor**: a workspace per task, each with its own branch, files, processes and agent; sidebar of workspaces; diff review, checks and PR flow per workspace. [workflow docs](https://www.conductor.build/docs/concepts/workflow), [parallel agents](https://www.conductor.build/docs/concepts/parallel-agents).
- **Zed agent panel**: threads in a panel beside the editor; a Review Changes multibuffer to accept or reject each edit; tool permissions per tool (auto-allow, auto-deny, ask); agent profiles set model and tools. [agent panel](https://zed.dev/docs/ai/agent-panel), [tool permissions](https://zed.dev/docs/ai/tool-permissions), [profiles](https://zed.dev/docs/ai/agent-profiles), [review while generating PR](https://github.com/zed-industries/zed/pull/32610).
- **Kiro IDE**: spec-driven work (requirements, design, tasks) with task progress; hooks that fire agents on file events; steering files; hunk-level review; 1.0 adds a permissions system and an agent-first layout. [introducing Kiro](https://kiro.dev/blog/introducing-kiro/), [what's new in 1.0](https://kiro.dev/docs/ide/whats-new-v1/), [AWS field guide](https://builder.aws.com/content/3BHUl6M43xtQ0niutCXtw4zg4RH/kiro-best-practices-a-field-guide-for-development-teams).
- **Cline**: Plan mode then Act mode with context carried over; per-action auto-approve; checkpoints with Compare and Restore after every file change or command. [plan and act](https://docs.cline.bot/core-workflows/plan-and-act), [auto approve](https://docs.cline.bot/features/auto-approve), [checkpoints](https://docs.cline.bot/core-workflows/checkpoints).
- **Warp**: notification mailbox for every agent (needs approval, plan to review, finished); vertical tabs per agent; Code Review panel with inline comments the agent acts on. [notifications](https://docs.warp.dev/agents/capabilities/agent-notifications/), [code review](https://docs.warp.dev/code/code-review/), [universal agent support](https://www.warp.dev/blog/universal-agent-support-level-up-coding-agent-warp).

## Per job (ranked as in DESIGN.md "Jobs")

| # | Job | Best today | How they do it | Studio |
|---|---|---|---|---|
| J1 | Watch a run work (plan, steps, tool calls, changes, tests, next) | Cline, Kiro | Cline shows each tool step inline with a checkpoint; Kiro shows task list progress from the spec | **better**: plan checklist pinned at the top of the run, each step a card with its tool, result and file links, plus a "next" line. Neither leader shows plan and steps in one view |
| J2 | Approve or reject a risky action | Zed, Cline, Warp | Per-tool allow/deny/ask rules; Warp pushes the ask into a mailbox | **same + better**: inline approval card in the run **and** a cross-run approvals queue with a count in the rail, so a waiting run is never hidden. Uses the existing `/api/approvals` route |
| J3 | Steer or stop mid-run | Cursor (cloud agents), Codex | Message a running agent without stopping it | **same**: composer under the run, Steer and Stop always visible while running. Steer needs a backend route (UI-NEEDS.md) |
| J4 | Start or resume a run in a repo | Conductor, Claude Code | New workspace per task (Cmd+N); sidebar filter by status/project | **same**: New run (N) picks bot + repo; run list grouped by repo, filter by state |
| J5 | Run work in parallel across bots and repos | Cursor, Conductor, Codex | Worktree per agent; tiled panes; judging | **different**: Studio lists runs across repos with live state dots; no tiling in v1 (one centre run, others one click away). Worktrees are the backend's call |
| J6 | Review and accept a run's changes | Zed, Warp, Kiro | Hunk-level accept/reject in an editor multibuffer | **IDE** for hunks. Studio shows the run's change summary (files, +/−, tests) and opens each file or the repo in the IDE |
| J7 | See model, tokens, local vs paid share, tok/s, context fill | nobody does it well; Cline shows cost per task | Cost line under a task | **better**: always-on model strip at the bottom (model, context fill bar, tok/s, local vs paid share). This is Studio's home-model reason to exist |
| J8 | Find past runs and artifacts | OpenCode, Claude Code | Command palette jump by id; sidebar filters; auto-archive | **same**: search over runs (existing `/api/search`), Artifacts as a first-class panel with versions |
| J9 | Manage a bot's instructions, tools, memory | Zed profiles, Kiro steering | Profile sets model and tools; steering files in repo | **same + better**: bot page with instructions, tool toggles, engine, and its memory facts (Cognee when the backend lands, today the `remember` store) |
| J10 | Schedule a run | Codex, Kiro hooks | Background scheduled tasks; file-event hooks | **same**: Schedule panel on the existing `/api/schedule` timer |

## What Studio copies from nobody

- No app store, no Discover/Library/Task Runner. No leader's harness needs one.
- No editor, file tree, terminal, git panel or code search: the user keeps VS Code or Kiro IDE open beside Studio. Every leader that builds these (Claude Code, Zed, Cursor, Kiro) is an editor already; Studio is not.
