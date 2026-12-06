# IHE Landscape Review — December 2026

> **Purpose.** Planning document for the harness-engineering series. Frames the tool
> space against the concept of an Integrated Harness Environment (IHE): a stable,
> owned UI shell purpose-built for directing and verifying AI agent work. Not a
> general IDE with AI bolted on, and not a chat window with side panels bolted on.

---

## 1. Current IHE-class tools

Each entry covers: shell shape, what you can extend or customize, and where it
hits a ceiling.

### 1.1 Kiro Crew

**Shell.** Chat-first, tabbed dashboard. Panels: chat transcript, Files, Git,
Preview, Changes, Workflows, Schedule, Artifacts, Bot Dashboard (custom HTML).
Agent work streams into the chat. Browser use shows the page live in the chat
transcript. Work ledger tracks multi-session goals.

**Extensibility.**
- Skills: Markdown procedure files the agent loads at runtime.
- Hooks: event-triggered automation (prompt submit, tool use, file save).
- MCP servers: added via `request_server`; the gateway rebuilds `kirocrew.json`
  on start.
- Bot Dashboard: a custom HTML/widget page per Bot, authored as an artifact.
- Harnesses: selectable per session (`Kiro Agent`, `Claude Code SDK`, or
  custom via ACP).

**Ceiling.**
- No plugin API for adding dashboard panels; Bot Dashboard is a single HTML
  widget, not a panel framework.
- No owned file explorer; Files panel is agent-change-centric, not a general
  tree browser.
- No inline diff review UI that persists for human sign-off; diff cards are
  ephemeral in the transcript.
- Verification layer is per-item acceptance criteria in the work ledger, but
  evaluation runs inside the same agent rather than a separate gate.

---

### 1.2 Claude Code

**Shell.** Terminal TUI and web UI (`code.claude.com`). No native IDE window;
embeds in editors via VS Code extension and similar.

**Extensibility.**
- MCP servers (`claude mcp add`).
- CLAUDE.md: per-repo instruction file.
- Hooks: shell commands that fire on tool events (pre-tool, post-tool, etc.).
- Skills: Markdown procedure files (same pattern as Kiro Crew).
- Agent Teams: one session spawns teammates that communicate directly
  (`code.claude.com/docs/en/agent-teams`). Dynamic Workflows: a JS script the
  agent writes to orchestrate many subagents (`code.claude.com/docs/en/workflows`).

**Ceiling.**
- UI shell is a TUI; no owned GUI, no panel API.
- No persistent verification layer; acceptance is whatever tests the agent
  runs in-loop.
- Diff review happens in an editor you own; Claude Code only produces diffs,
  does not host a review experience.
- Multi-agent coordination (Agent Teams) requires a lead session to stay alive;
  no persistent conductor UI.
- Cost visibility is per-session in the web UI, not surfaced during agent runs.

---

### 1.3 Claude Desktop

**Shell.** Native macOS/Windows/ChromeOS desktop app. Three tabs: Chat, Cowork
(research workspace), Code. Browser-first identity; MCP connectors surface via
a Connectors Directory.

**Extensibility.**
- Desktop Extensions: one-click MCP installs via `.dxt` packages
  (`anthropic.com/research/desktop-extensions`).
- Custom connectors by URL.
- Computer Use (drives native apps, available in Code tab).
- Cowork: shared document workspace with citations and research threads.

**Ceiling.**
- Not a coding-first tool; Code tab is a lightweight sandbox, not a full
  agent harness.
- No multi-agent orchestration; single session per window.
- No panel API; UI is fixed three-tab layout.
- No diff review, no task tracker, no verification layer.
- File explorer: none.

---

### 1.4 Cursor (Cursor 3)

**Shell.** VS Code fork, rebuilt in Cursor 3 (Feb 2026). Two-window model:
IDE window (editor + file explorer + extensions) and Agents Window (parallel
agent sessions, each in its own worktree, local or cloud sandbox, or remote SSH).
Agent sessions appear as cards; tiling for horizontal/vertical split landed in 3.1.

**Extensibility.**
- Open VSX extensions (full VS Code extension ecosystem).
- Cursor Marketplace (Feb 2026): plugins bundling MCP servers, skills,
  subagent rules, and hooks.
- MCP servers for agent tool calls.
- `.cursorrules` and `cursor.mcp.json` for per-repo config.

**Ceiling.**
- Extension-contributed agent panels can only dock in the primary sidebar,
  stacked under Explorer; the secondary sidebar is reserved for Cursor Agent
  (confirmed bug thread, Cursor forum July 2026).
- No owned verification layer; acceptance is whatever CI the agent runs.
- Agents Window has no task-tracking or acceptance criteria UI.
- Cost visibility: not surfaced per agent session; available in dashboard only.
- Multi-agent coordination is flat (N parallel sessions); no conductor/worker
  hierarchy with its own UI.

---

### 1.5 Windsurf → Devin Desktop

**Shell (pre-acquisition).** VS Code fork. Cascade agent (multi-file, agentic,
with Flows for persistent project context and Memories for learning). Acquired by
Cognition (Devin) in December 2025 for ~$250M.

**Shell (post-acquisition: Devin Desktop, May 2026).** Two-view workbench:
Agents view (Devin web app mounted: session sidebar, composer, transcript with
Changes and PR panes, Automations, Wiki, Review, Customize) and IDE view
(VS Code-derived editor + 300px agent pane on the right).
Framed as "a full IDE with an agent manager built in, not the other way around."
Agent Client Protocol (ACP) at launch: runs Codex, Claude Agent, OpenCode,
and any ACP-compatible agent including custom in-house agents.

**Extensibility.**
- Customize page: Plugins, Skills, MCPs, Hooks, Rules, Subagents tabs.
- ACP: open protocol; any ACP-compatible agent can run inside the IDE view.
- Devin Review: self-reviewing PR system (claims 30% more issues caught vs
  human review alone).

**Ceiling.**
- IDE view is the Windsurf/VS Code base; panel API is VS Code's, not an owned
  IHE API.
- Review layer (Devin Review) runs inside Devin's cloud agent, not an
  independent human-controlled gate.
- Customization is per-agent config, not per-panel UI extensions.
- Devin cloud sessions are billed separately from local IDE work; cost spans
  two systems with no unified view.

---

### 1.6 Zed

**Shell.** Native Rust editor (released Zed 1.0, Apr 2026). Three AI paths:
(a) native agent (Threads Sidebar + Agent Panel, Zed-hosted models, MCP, profiles,
skills, instructions); (b) External Agents via ACP (Claude Code, Codex, etc.
run in their own process, hosted in Zed's Agent Panel); (c) Terminal Threads
(any agent CLI/TUI in a sidebar pane, e.g. Claude Code, Amp).

**Extensibility.**
- Zed Extensions: Rust-compiled WASM extensions; slower to author than VS Code
  JS extensions but no Electron overhead.
- MCP servers.
- Profiles and Skills: per-context instruction sets for the native agent.
- ACP: external agents get their own thread in the UI.

**Ceiling.**
- Extension API is maturing; not at VS Code parity for panel authoring.
- No owned verification or acceptance layer.
- Multi-agent work means N parallel Terminal Threads or ACP agents; no
  conductor/worker hierarchy in the UI.
- File explorer: standard Zed project panel; not agent-change-aware.
- Cost visibility: none native; depends on which agent you route through.

---

### 1.7 Continue.dev

**Status.** Cloud Hub closed July 2026; repo is read-only as of that date.
Extension code (Apache 2.0) installs and runs but is effectively unmaintained.
Still relevant as the reference design for open, model-agnostic IDE extension.

**Shell.** VS Code extension + JetBrains plugin + CLI (`cn`). Chat sidebar,
autocomplete, inline edit, Agent mode, Plan mode.

**Extensibility.**
- `config.yaml`: model routing by role (chat, autocomplete, embed), custom
  slash commands, custom context providers, MCP servers.
- Rules: per-repo instruction files.
- Context providers: file, codebase, web, docs, custom — authored as plugins.

**Ceiling.**
- No owned UI shell; lives inside VS Code or JetBrains.
- No multi-agent orchestration.
- No verification layer.
- Effectively archived as of mid-2026.

---

### 1.8 Sourcegraph Cody → Amp

**Cody status.** Sourcegraph announced Cody's sunset (blog post, March 2026).
Cody was a VS Code + JetBrains extension with multi-repo RAG context (Sourcegraph
Search API), code completions, chat, and prompts. Replaced by Amp.

**Amp (Amp Inc., spun off Dec 2025).**
Shell: terminal-first agent + VS Code extension. Each thread can provision a
cloud machine ("orb") that persists after you close your laptop. Multi-model
(bring API keys or subscriptions). Orbs provide live-reloading portals so you
run your app inside the cloud machine. 21-person team as of October 2026.

**Extensibility.**
- Model routing: any provider via API key.
- Orbs: cloud execution environment per thread.
- MCP support (agent tooling).

**Ceiling.**
- No owned UI shell; terminal + extension.
- No panel API, no file explorer, no diff review UI.
- No verification or acceptance layer beyond running tests in the orb.
- Multi-agent: N threads; no conductor hierarchy.

---

### 1.9 Aider

**Shell.** Terminal REPL, no GUI. Auto-commits every change with a generated
message. Git-native: works in any existing repo without config.

**Extensibility.**
- Model routing: 100+ providers via LiteLLM.
- Four edit modes (diff, whole, udiff, xml) selectable per model.
- Architect mode: separate reasoning model for plan, execution model for edits.
- Repo-map: tree-sitter symbol graph for context pruning.

**Ceiling.**
- No UI shell at all.
- No multi-agent orchestration.
- No verification layer beyond running tests in shell.
- Project appears to have last committed May 2026 (last release v0.86.0,
  Aug 2025); maintenance status uncertain.

---

### 1.10 GitHub Copilot (VS Code + JetBrains)

**Shell.** VS Code extension + JetBrains plugin + web interface. Agent mode
(Nov 2025 GA): inspects codebase, edits multiple files, runs tests, works on
a branch in an ephemeral GitHub Actions environment, creates a pull request.
Copilot Inbox mode (Jul 2026): manages parallel agent tasks from a single pane.

**Extensibility.**
- Custom agents: build your own agent with workspace awareness, tool access,
  model choice, MCP connections; appears in agent picker (VS Code March 2026).
- Skills: per-project/team instruction sets (VS Code + JetBrains, Feb 2026).
- Hooks: pre/post-tool automation (JetBrains GA March 2026).
- MCP: auto-approve support GA March 2026.
- Original GitHub App extension model deprecated November 2025; replaced by
  MCP servers, plugins, partner agent apps, canvas extensions.

**Ceiling.**
- No owned UI shell; lives inside VS Code/JetBrains/web.
- No panel API beyond VS Code's.
- No persistent verification layer; acceptance is CI on the branch.
- Multi-agent: Inbox mode surfaces N parallel agent tasks but has no
  conductor/worker hierarchy.
- Cost visibility: not per agent session in the UI.

---

### 1.11 OpenAI Codex

**Shell.** Web UI + VS Code extension. Harness is open-source
(developers.openai.com/blog/codex-as-a-platform). Each Codex session runs in
an isolated cloud sandbox (network-disabled by default). App Server protocol
lets external UIs drive the same agent loop without reimplementing it.

**Extensibility.**
- Open harness: build alternative front-ends over the App Server protocol.
- MCP servers.
- Per-repo `AGENTS.md` instruction file.

**Ceiling.**
- No owned desktop shell; web UI only.
- Sandbox is cloud-only; local development requires network-disabled container.
- No persistent verification layer.
- Multi-agent: parallel sessions in web UI; no conductor hierarchy UI.

---

### 1.12 Google Antigravity

**Shell.** Unified harness + coding agent. IDE Extensions (VS Code, Zed, JetBrains)
released August 2026. Integrates Google's toolchain (search, BigQuery, Cloud).

**Extensibility.**
- IDE extensions install into existing editors.
- MCP + ACP compatible.

**Ceiling.**
- Very new (Aug 2026); limited independent documentation.
- No owned shell; extension model only.

---

## 2. Best-in-class features

The features below actually matter for directing and verifying agent work. The
table names which tool does each best, with the specific capability.

| Feature | Best current example | What it does |
|---|---|---|
| **Multi-agent conductor hierarchy** | Kiro Crew Bots | A Bot session owns a work ledger, dispatches worker sessions, reads reports, verifies acceptance, and patrols stale items. Work ledger is per-item, with acceptance criteria and a verdict stage separate from the worker. |
| **Parallel agent management UI** | Cursor 3 Agents Window | Cards for N parallel sessions; each runs in its own worktree, local sandbox, or remote SSH. Tiling (3.1). |
| **Agent Client Protocol (ACP)** | Devin Desktop / Zed | Open protocol; any ACP-compatible agent runs inside the host editor. Devin Desktop launched with Codex, Claude Agent, OpenCode. Zed hosts external agents in its Agent Panel via ACP. |
| **Dynamic workflow scripting** | Claude Code Workflows | JS script the agent writes; orchestrates many subagents; rerunnable; transparent as code. |
| **Persistent project context** | Windsurf/Devin Memories | Agent builds a memory of the project's structure and conventions over time; survives session restart. |
| **Cloud execution per thread** | Amp Orbs | Each thread gets an isolated cloud machine; app runs inside it with live-reloading portals. Persists after laptop close. |
| **Diff review in-shell** | Devin Desktop Changes pane | Changes and PR panes in the Agents view alongside the transcript; Devin Review self-reviews before human merge. |
| **Automated PR self-review** | Devin Review | Claims 30% more issues caught vs human review alone by running a separate reviewer agent before the PR is opened for human review. |
| **File explorer + agent changes** | Kiro Crew Files panel / Cursor IDE view | Kiro Crew Files panel leads with what the agent changed. Cursor IDE view is a full VS Code-derived file tree inside the agent workbench. |
| **Cost visibility** | Kiro Crew | Credit spend visible in session and Bot dashboards. Most tools bury cost or don't surface it at all. |
| **Model routing by role** | Continue.dev (archived) / Kiro Crew | Different models for different tasks (chat, autocomplete, embed, verification). Kiro Crew exposes model selection per session and harness. |
| **Skills / instruction loading** | Kiro Crew / Claude Code / Copilot | Markdown procedure files the agent loads at runtime; scoped to repo, org, or user. All three have this pattern. Kiro Crew's is most feature-complete (action='read', scoped by agent). |
| **Hooks** | Kiro Crew / Claude Code / Copilot | Event-triggered automation on tool use, file save, prompt submit. Claude Code hooks are shell commands; Kiro Crew hooks are registered via tool. |
| **Context management** | Aider repo-map | Tree-sitter symbol graph prunes context to relevant symbols, not raw file inclusion. No GUI tool matches this for large codebases. |
| **Live browser in chat** | Kiro Crew | Browser page streams into the chat transcript; human can take over with one click. Claude Desktop has Computer Use but no live-in-chat view. |

---

## 3. The gaps

What none of them does well, and what an owned IHE needs to get right.

### 3.1 No owned, extensible UI shell

Every tool above is either (a) a terminal with no UI or (b) a VS Code fork or
extension. VS Code's extension API is powerful but its panel layout is
constrained: third-party panels stack in the primary sidebar, the secondary
sidebar is controlled by the host. Cursor's own forum confirmed in July 2026
that extension-contributed agent panels cannot dock in the secondary sidebar
because Cursor Agent owns it. No tool provides a panel framework where you can
place, resize, and compose panels the way you can in an IDE like IntelliJ's
tool window system.

### 3.2 No persistent, human-owned verification layer

Verification in every tool is one of:
- Tests the agent runs in-loop (Claude Code, Cursor, Copilot, Amp).
- Self-review by another agent instance (Devin Review — still the agent's
  domain, not the human's).
- Acceptance criteria in a work ledger (Kiro Crew) — closest to right, but
  the evaluator runs inside the same agent fleet.

None of them provides a **verification panel** where a human can define, track,
and sign off acceptance gates independently of the agent. The agent produces an
artifact; the verification layer checks it against criteria the human authored,
runs independent tests, and blocks the work item from closing until criteria
pass. That gate is currently either absent or agent-controlled.

### 3.3 No task-tracking native to the shell

Task tracking lives in Jira, Linear, GitHub Issues — connected by integration.
Kiro Crew's work ledger is the closest thing to a native task tracker, but it
is not user-editable outside the conductor chat; there is no Kanban or list
view you can manipulate directly. No tool provides a task tracker that is first-
class inside the agent shell, not an external integration.

### 3.4 No model cost visibility during agent runs

Cost visibility is a dashboard-after-the-fact feature in every tool that has it
at all. No tool shows you live credit burn per agent session next to the work in
progress, letting you decide whether a task is worth its cost before it completes.

### 3.5 No diff review that is both persistent and human-gated

Diff review surfaces exist (Devin Desktop Changes pane, Cursor's inline diff,
Claude Code's diff output). None of them is a persistent queue of diffs waiting
for human review and approval before the agent proceeds. The diff appears,
disappears, the agent keeps going. A human-gated diff queue — where the agent
parks until the human accepts or requests a revision — does not exist in any
current tool.

### 3.6 No composable file explorer

Every file explorer in these tools was designed for a human navigating code, not
for an agent directing context. No tool lets you:
- Pin context windows (a file or symbol stays attached to an agent session).
- See the agent's read/write history on each file as file metadata.
- Compose a "context set" (selected files + symbols) and hand it to a session.

### 3.7 No harness-dialect portability

Each tool's config format is incompatible with every other (`.cursorrules`,
`CLAUDE.md`, `AGENTS.md`, Kiro Crew Skills, Windsurf `memories.md`). A workflow
built in one harness cannot run in another. ACP is the first cross-tool protocol,
but it covers agent invocation, not config or skill portability.

### 3.8 Context management is still file-level, not symbol-level

Every tool sends files or file chunks into context. Aider's repo-map is the only
production tool using symbol-level context pruning. No GUI tool surfaces this:
you cannot see what the agent put in context, cannot correct it, and cannot
instruct the agent to focus on a specific call graph.

---

## 4. V1 feature set

Starting from a chat-first UI similar to Kiro Crew's layout, with a file explorer
added. The goal: more useful than existing tools on day one for directing and
verifying agent work.

### Non-negotiable core (must ship in v1)

| # | Feature | Why it beats existing tools |
|---|---|---|
| 1 | **Owned panel framework** | Place, resize, and compose panels freely. Not a VS Code extension. The shell owns the layout, extensions contribute panels via a panel API (declare a panel ID, a render target, and a data contract). Start with 4 panel slots: left sidebar, right sidebar, bottom bar, main area. |
| 2 | **File explorer, agent-change-aware** | Standard file tree + per-file overlay: which sessions touched this file, last change summary, diff link. Filtered view: "files the current session changed." |
| 3 | **Verification panel** | Human-authored acceptance criteria per task. Agent submits work; verification panel runs criteria checks (shell commands, test suite, lint, custom scripts). Blocks task from closing until all criteria pass or human overrides. Gate is independent of the agent's own test run. |
| 4 | **Diff review queue** | Diffs from agent sessions accumulate in a queue. Human reviews each: approve, request revision (comment), or reject. Agent parks on a revision request; resumes when human clears it. Queue persists across sessions. |
| 5 | **Task tracker (native)** | Tasks live in the shell, not in an external integration. Each task has: title, acceptance criteria (linked to verification panel), agent session(s), status, diff history. Simple list view, no Kanban needed in v1. |
| 6 | **Live cost meter** | Per-session and per-task token/credit burn, updated as the agent runs. Warn when a session exceeds a configurable budget. |
| 7 | **Session transcript with stable diffs** | Chat transcript where diff cards are persistent and re-openable, not ephemeral. Each diff card links to the file in the explorer. |
| 8 | **Context composer** | Select files and symbols from the explorer, attach them explicitly to a session. Session shows its current context set. Human can add or remove items mid-run. |
| 9 | **Harness selector per session** | Pick which agent harness runs the session (Kiro Crew, Claude Code SDK, Codex App Server, custom ACP). Harness config is per-session, not per-install. |
| 10 | **Model routing by role** | Assign different models to: main chat, inline edit, verification run, diff summarization. Visible in session config. |

### Deferred to v2

- Conductor/worker hierarchy UI (work ledger, dispatch, patrol).
- Parallel agent management (N sessions on same task).
- Dynamic workflow scripting.
- Cloud execution per session (orbs / sandboxes).
- Skill authoring UI.
- Symbol-level context management (repo-map visualization).
- External task tracker sync (Jira, Linear, GitHub Issues).

### What to skip

- Autocomplete (tab completion). Every existing tool already does this. The IHE's
  value is in direction and verification, not generation speed.
- Full language server / LSP host. Use an embedded VS Code webview or a Zed
  extension for the editor surface; don't re-implement LSP.
- Mobile / web surface. v1 is a desktop app.

---

## Sources

Content paraphrased from primary sources for compliance.

- [Claude Code Agent Teams docs](https://code.claude.com/docs/en/agent-teams)
- [Claude Code Workflows docs](https://code.claude.com/docs/en/workflows)
- [Cursor 3 announcement](https://prod.cursor.com/blog/cursor-3)
- [Cursor forum: extension panel docking limit](https://forum.cursor.com/t/extension-agent-panels-cannot-be-docked-in-the-secondary-sidebar-reserved-for-cursor-agent-leaving-them-stacked-under-the-explorer/171636)
- [Windsurf is now Devin Desktop](https://devin.ai/blog/windsurf-is-now-devin-desktop)
- [Devin Desktop Customize docs](https://docs.devin.ai/desktop/devin-local/customizations)
- [Zed AI overview](https://zed.dev/docs/ai/overview)
- [Zed External Agents / ACP](https://zed.dev/docs/ai/external-agents)
- [Continue.dev sunset context](https://www.promptquorum.com/fr/power-local-llm/continue-dev-review)
- [Sourcegraph Cody sunset](https://sourcegraph.com/blog/sunsetting-cody-future-of-code-intelligence)
- [Amp spin-out](https://sourcegraph.com/blog/why-sourcegraph-and-amp-are-becoming-independent-companies)
- [Amp Orbs](https://tailkits.com/tools/amp/)
- [GitHub Copilot agent mode 2026](https://www.refontelearning.com/blog/github-copilot-agent-mode-what-it-does)
- [GitHub Copilot custom agents](https://blog.github.com/changelog/2026-04-02-github-copilot-in-visual-studio-march-update/)
- [OpenAI Codex open harness](https://developers.openai.com/blog/codex-as-a-platform)
- [Kiro Crew harness architecture](https://github.com/kirodotdev/KiroCrew/blob/main/docs/architecture/overview.md)
- [Kiro Crew one-agent blog](https://kiro.dev/blog/one-agent/)
- [Aider review 2026](https://popularaitools.ai/blog/aider-ai)
- [Claude Desktop guide](https://fast.io/resources/claude-desktop-app-guide/)
- [Windsurf acquisition](https://codegen.com/ai-tools/windsurf/)
- [The acceptance gap — SonarSource](https://www.sonarsource.com/blog/the-acceptance-gap/)
- [Harness engineering pattern — Thoughtworks](https://www.thoughtworks.com/insights/blog/architecture/engineering-the-harness-a-practical-pattern-for-reliable-coding-agents)
- [Deterministic control plane for coding agents](https://arxiv.org/pdf/2606.26924)
- [Harness interfaces chapter](https://ghdaru.github.io/harness_engineering/en/pdf/13-interfaces.pdf)

*Content was paraphrased for compliance with licensing restrictions.*
