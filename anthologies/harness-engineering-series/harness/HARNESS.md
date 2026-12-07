# Home-model agent harness

An agent that codes, reads and edits files for you, running on the model in your Mac Studio. No Claude or OpenAI tokens are used unless you switch that on.

**Status: written on Windows, never run on a Mac, never run against the real model.** See "Not tested" at the end.

## What you get

- `hm` starts [OpenCode](https://opencode.ai/docs/) pointed at your home llama-server.
- Rules and six slash commands that make it work in small tasks that fit the 64k window.
- A verify step after every task (lint and tests).
- A door to paid models that is **off**, has a daily money and token cap, logs every call, and has a kill switch.
- `hm usage`: frontier tokens per day first, then local tokens and the share. `hm sizes`: how big a task the model finishes, measured.

## Picture

```
 you
  |  hm
  v
+---------------------------- OpenCode (the harness) ----------------------------+
|  AGENTS.md rules   /plan /split /implement /verify /review-diff /summarize-context
|  main agent  --starts-->  implementer | verifier | reviewer | summarizer   (child sessions,
|                                                                             clean context each)
|  tools: read edit grep shell | MCP: git, hm, delegate | (filesystem MCP, off)
+------+----------------------+-----------------------------+---------------------+
       | OpenAI API           | MCP (stdio)                 | MCP (stdio)
       | (streams)            v                             v
       |               hm_tools_mcp.py               delegate_mcp.py -- OFF by default
       |               budget_check, split_file,      |  checks: kill switch, enabled, task type,
       |               run_checks                     |  secrets, caps, daily budget
       v                                              v
 llama-server :8080                         paid API (Claude, OpenAI, Grok, Gemini)
 Qwen3.6-35B-A3B Q8                         or vendor CLI (claude -p, codex exec)
 4 slots x 64k                                        |
       |                                              v
       v                                   ~/.arbitrage/harness/delegate_log.jsonl
 ~/.arbitrage/usage.csv                    delegate_calls/<id>.json (full text, mode 600)
       \______________________  hm usage  ______________/
                       local tokens vs frontier tokens per day
```

## Why OpenCode

I surveyed the candidates against what you asked for. Sources: the [OpenCode docs](https://opencode.ai/docs/) (I read the config, agents, commands, MCP, models and compaction pages), and a September 2026 [roundup of local-model harnesses](https://www.marktechpost.com/2026/09/18/best-open-source-agent-harnesses-for-local-llms-in-2026/). Content was rephrased for compliance with licensing restrictions. I did not run any of them.

| Harness | Local OpenAI-style server | Context control | Subagents | MCP | Notes |
|---|---|---|---|---|---|
| **OpenCode** | documented for llama-server | compaction with token budget, per-model limits, output caps | yes, files in `agents/`, runs in background child sessions | yes | Pick. |
| Pi | native llama.cpp router | minimal on purpose | no (extension) | no (extension) | 4 tools only, good for small models. No sandbox. Too bare for your goal. |
| Goose | yes | not checked | not checked | yes (70+ extensions) | Desktop app and Rust CLI. Good for general work. Less documented for llama-server. |
| Aider | yes | repo map, edit formats made for weak tool calling | no | no | Last release Feb 2026 per the roundup. Great at git-native pairing. Not an agent loop. |
| Cline / Roo / Kilo | yes | "compact prompt" option | limited | yes | Editor-first. Kilo CLI is a fork of OpenCode. Cline JetBrains plugin is closed. |
| OpenHands | yes, names Qwen3.6-35B-A3B | min 22k, 32k advised | yes | yes | Needs containers. Heavy for daily use. |
| Codex CLI | needs the Responses API | n/a | n/a | n/a | Local use only through servers that expose `/v1/responses`. Not checked on llama-server. |
| Qwen Code | yes | not checked | not checked | not checked | Fork of Gemini CLI. Same lab as your model. Worth a trial later. |
| Crush | yes | not checked | not checked | yes | FSL license (not open source by OSI rules), per the roundup. |
| mini-swe-agent, Continue | not surveyed in depth | | | | Not chosen. I did not read their docs. |

Why OpenCode wins for you:
1. It documents llama-server directly and has exact controls for a small window: per-model `limit` (context, input, output), a `compaction` block (`buffer`, `keep.tokens`), and a cap on tool output size.
2. Subagents and slash commands are plain markdown files. A command can run in a **background child session with a fresh context** (`subagent: true`). That is the main trick for 64k: each small task starts clean.
3. Per-model sampling and Qwen's thinking switch can be set in config (`body`, `variants`).
4. MCP, ordered permission rules (allow, ask, deny), and undo snapshots.
5. A fork (Kilo) and a large user base mean it is likely to stay maintained. I have not verified its release dates. License: I believe MIT, from memory. Check the repo.

Risk to know: the docs I read describe **OpenCode 2** (installed with `brew install anomalyco/tap/opencode-v2`). Its config keys are plural (`providers`, `agents`, `permissions`). Version 1 uses singular keys. The installer refuses to continue if it finds version 1 or cannot read the version. The tap name `anomalyco/tap/opencode-v2` is confirmed in [OpenCode's own README](https://github.com/anomalyco/opencode/blob/dev/README.de.md) and [install page](https://opencode.ai/docs/). The config file was checked against the [official JSON schema](https://opencode.ai/config.json) with a validator: 0 errors (a test does this when `OPENCODE_SCHEMA` points to the downloaded schema). The agent and command markdown files are not covered by that schema; they follow the [agents](https://opencode.ai/docs/agents/) and [commands](https://opencode.ai/docs/commands/) pages.

I wrote nothing from scratch except small helpers (below). Nothing fitted better than OpenCode, so no custom agent loop.

## Install

On the Mac, after the model server install works (it lives in the `williams-home-library` repo, `mac-studio/README.md`). The harness needs only the server's base URL and API key: the key file `~/.arbitrage/api_key` or `HOME_LLM_API_KEY`, and `HOME_LLM_BASE_URL` (default `http://127.0.0.1:8080/v1`):

```
cd anthologies/harness-engineering-series/harness
chmod +x install.sh uninstall.sh bin/hm
./install.sh
```

It needs no sudo. It installs Homebrew `python@3.12`, OpenCode 2 and `uv` if missing, copies helpers to `~/.arbitrage/harness/`, writes `~/.config/opencode/` (config, rules, agents, commands), links `hm` into `~/.local/bin`, and runs `hm doctor`. Running it again is safe: any different file it replaces is saved as `<name>.bak.<time>`. Options: `--keep-config` leaves your own `opencode.json` alone, `--workspace DIR` sets the folder for the optional filesystem MCP server, `--lint` runs `shellcheck` if you have it, `-h` prints help; any other argument is an error, and the order does not matter. Remove with `./uninstall.sh`.

`hm doctor` must print OK for the **tool-call probe**. If it does not, nothing else will work: llama-server must run with `--jinja` (the package already sets it).

**Python.** macOS ships Python 3.9, which is too old for the MCP tooling. The installer uses Homebrew's `python@3.12` (or `HARNESS_PYTHON=/path`), checks the version is 3.10 or newer, and stops with a clear message if not. It records the Python and the OpenCode binary it checked in `~/.arbitrage/harness/python` and `opencode_bin`; `hm` and the OpenCode config use those exact paths, not whatever `python3` is first on PATH. The helpers need only the standard library.

## Daily use

```
cd ~/Code/my-project
hm
```

| You type | What happens |
|---|---|
| `/plan add login rate limiting` | The plan agent (thinking on) explores and writes `.harness/plan-draft.md`. No edits. |
| `/split` | Writes `.harness/plan.md`: a checklist of small tasks, each with files, a check and dependencies. |
| `/implement T1` | The implementer works on T1 in a fresh child session, runs the checks, commits, ticks the box. |
| `/implement-think T1` | Same with the model's thinking on. Rung 3 of the failure ladder (below). |
| `/verify` | The verifier runs lint and tests, reports PASS or FAIL with only the failing lines. |
| `/review-diff` | The reviewer (thinking on, read-only) reads the diff in pieces. |
| `/summarize-context` | Writes `.harness/notes.md`. Start a new session and say "continue from .harness/plan.md and .harness/notes.md". |

Plain chat works too, for small asks. Plans live in files, not chat, because chat is cut when context is compacted.

### What "small" means

A task is small when these are true: one goal in one sentence; about 3 files and about 150 changed lines; about 8,000 tokens of reading; one command proves it works. **These numbers are starting values, not limits.** They use well under a quarter of the window on purpose, so the first runs succeed. They are tied to measurement: every verify run logs the size of the change and PASS or FAIL, and `hm sizes` shows the pass rate by size. When a larger size passes 80% or better over 10 or more runs, raise the numbers in `~/.config/opencode/AGENTS.md`, `agents/implementer.md` and `commands/split.md`. Larger tasks mean fewer tasks and less planning. Your window is 64k. The system prompt and tool list take roughly 10k to 15k of it (my estimate; measure it). Compaction starts when 80% of the 53k input limit is used, so the working room is about 40k.

How to split a big job: ask `/plan` for the goal, then `/split`. Split by file or by behaviour, not by layer. Put a check first (a test or a build command) so every later task has something to prove it. If `/implement` replies `TOO_BIG`, split that task again.

### When a task fails: the ladder

A failed job is not a reason to take the work back. The rules give the agent this ladder and nothing else:
1. The check failed: run again with the failure lines added (the implementer does this up to 2 more times inside its run).
2. Fails again: split the task in two, or add the missing code to the prompt.
3. Fails again: `/implement-think T<n>` (thinking on).
4. Still failing: write the task id and reason to `.harness/blocked.md`, and go on with the other tasks.
No rung is "hand it to a paid model". Paid delegation happens only when it is switched on and your task text asks for it. One deviation from the review's ladder: it says to double `max_tokens` at rung 3. OpenCode has no per-call knob for that in the config I read, and the output limit is already 12288 tokens, so rung 3 turns thinking on and relies on that room.

Independent tasks run in parallel. The server has 4 slots. Start up to 3 `/implement` commands at once, leaving 1 slot for the main session. Only tasks with no shared files and no `after:` link.

### Verification loop

`hm_run_checks` (also `hm verify` in a shell) finds the checks: `.harness/checks.json`, then `.harness/checks.sh`, then it guesses from `package.json` scripts (lint, typecheck, test), `tsc`, pytest, ruff, dotnet (`*.sln` or `*.csproj`), cargo, go, swift or a Makefile. **C# and .NET:** `dotnet build` and `dotnet test` are detected. **React or TypeScript:** `hm init-checks react` writes lint, `tsc --noEmit` and `vitest run`. **Unity:** never guessed (the editor path is yours). Run `hm init-checks unity`, set `UNITY_EDITOR` to the editor binary, and the check runs EditMode tests in batch mode. For Unity the result XML decides, not the exit code: the run only passes if the file exists, is fresh, has more than 0 tests and 0 failures. I did not use `-quit` as the review suggested: Unity's own forum says `-quit` makes the editor exit before tests run ([thread](https://forum.unity.com/threads/why-does-the-quit-cli-option-prevent-tests-from-running.1360249/)). Unity cannot open a project that is open in the editor. Templates: `harness/templates/`. It prints PASS or FAIL and keeps only the last lines of each failure, so a bad build log cannot fill the window. The implementer may try 3 times, then must stop and report FAIL. Rules say "never claim done without a passing check". This is a rule the model follows, not a lock. If you want a lock, add a git pre-commit hook that runs `hm verify`.

If your project has no checks, make them first: put commands in `.harness/checks.json` (or one command in `.harness/checks.sh`). Without a check the harness answers `NO_CHECKS` and the agent will not call a task done.

### Settings I chose (change in `~/.config/opencode/opencode.json`)

| Setting | Value | Why |
|---|---|---|
| model limit | context 65536, input 53248, output 12288 | Matches one 64k slot. |
| compaction | auto, buffer 20%, keep 6000 tokens, no background summary | Summary request must fit too. Background summaries add load. |
| tool output cap | 600 lines, 24000 bytes | Stops one command from eating the window. |
| sampling | temp 0.4, top_p 0.9, top_k 20; thinking off | My starting values. Not tuned. |
| thinking on (`#think`) | plan and review agents; temp 0.6, top_p 0.95 | Thinking costs output tokens. Use it where reasoning pays. |
| MCP | `hm`, `delegate`, `git` on; `filesystem` off | OpenCode already reads and edits files. Each MCP tool costs window space. Turn filesystem on with `/mcps` if you want it. |
| Code Mode for MCP | off (`codemode: false`) | Plain tool lists are easier for a small model than generated code. |
| shell rules | ask before `git push`, hard reset, `rm -rf`; deny `sudo`, `claude`, `codex`, `gemini`, `grok`, direct calls to vendor API hosts | Keeps paid models behind the budget door. A guard rail, not a sandbox. |
| outside the project | ask | OpenCode 2 allows it by default. |

Sandboxing: OpenCode itself has no sandbox. The check commands (`hm_run_checks`) run without the home-model and paid-vendor keys in their environment, because they run code the model just wrote. OpenCode's own shell tool still inherits `HOME_LLM_API_KEY`; I could not change that. Permissions are rules, not isolation. Your repos are protected by git and OpenCode's undo snapshots. For hard isolation run `hm` inside a container or a separate macOS user. I did not set that up.

## Paid models (frontier delegation)

**Default: off.** The home model runs everything. Paid models are reachable only through the `delegate` tools. The harness model cannot run `claude`, `codex` or a vendor URL from the shell (blocked by rules).

Two ways to opt in:
- **Per task.** `ask_frontier`. OpenCode asks you to approve every single call.
- **By policy.** `auto_frontier`. No prompt, but only for task types you list in `auto_task_types`. Empty by default. Only worth it when the money and the task type are both ones you accept; it is empty so the harness cannot spend by itself.

### Switch it on

1. Put a key in the shell you start `hm` from, for example `export ANTHROPIC_API_KEY=...` (never in a file; the helper reads the environment only).
2. Edit `~/.arbitrage/harness/delegate.json`: set `model` for your provider (I ship it empty so I do not guess stale names), set `usd_per_mtok_in` and `usd_per_mtok_out` from the vendor's pricing page (empty too: a dollar cap cannot be enforced without prices, so the call is refused), set `default_provider`.
3. `hm delegate status` shows what is missing.
4. `hm delegate on`.
5. Optional: `hm delegate auto add second_opinion` (the type must be in `allowed_task_types` first).

Switch it off at once: `hm delegate off` (creates `~/.arbitrage/harness/FRONTIER_OFF`; every call checks it). Or `export HARNESS_FRONTIER=off` before `hm`.

Limits, in `delegate.json` or `hm delegate limit NAME VALUE`: `max_tokens_per_day` 200000, `max_usd_per_day` 2.0, `max_calls_per_day` 40, `max_input_tokens_per_call` 30000, `max_output_tokens_per_call` 4000. These are my placeholders, not advice. Before each call the helper writes a worst-case reservation under a lock, so several parallel calls cannot overshoot the cap together. A call that would cross a cap is refused before anything is sent.

Every call is logged: `hm delegate tail`, and `hm delegate show <id>` for the full prompt and reply (turn off with `"log_text": false`). Other checks: only task types you named; text that looks like a key or private key is refused; attached files must sit under the project folder.

Task types are labels in `allowed_task_types` (default `hard_bug`, `design_review`, `second_opinion`). Add your own. I removed `fanout_subtask` from the defaults after the review: fanning out volume work to a paid model is the opposite of the goal. If you want speed from a fast paid model on independent subtasks, add the type yourself and set a small daily cap.

### Providers

| Name | How | Status |
|---|---|---|
| anthropic | Messages API, key in `ANTHROPIC_API_KEY` | request shape from memory, never called |
| openai | `/chat/completions`, `OPENAI_API_KEY` | never called |
| grok | OpenAI-style at `api.x.ai/v1`, `XAI_API_KEY` | never called; endpoint from memory |
| gemini | Google's OpenAI-compatible endpoint, `GEMINI_API_KEY` | never called; endpoint from memory |
| claude_cli | `claude -p`, prompt on stdin | never run |
| codex_cli | `codex exec --skip-git-repo-check -` | never run; flags from memory |

Tested here: the whole policy, budget, logging and refusal logic against a mock server. The vendor HTTP shapes were not tested against the real vendors, because I may not spend money.

### Terms of service, honestly

- **API keys** (pay per token) are the clean route. Use them if you can.
- **Subscription CLIs** (`claude -p`, `codex exec`) run the vendor's own program in its own non-interactive mode, and they use your login. They do not extract your token. Even so, I could not confirm that your plan allows scripted use. What I found:
  - Claude Code documents [running it programmatically](https://code.claude.com/docs/en/headless). But third-party write-ups say Anthropic's rules from February 2026 forbid using subscription login tokens outside its own apps, and that `claude -p` usage may be billed separately from your plan limits (one write-up cites an Agent SDK credit). These are secondary sources and they disagree. **I could not verify them.** Read Anthropic's current terms and your Max plan page before you turn `claude_cli` on. Never copy the login token into another program: that is the clearly banned part.
  - OpenAI documents [`codex exec` for scripts and CI](https://developers.openai.com/codex/autofix-ci) and signing in with a ChatGPT plan. I did not find a statement on limits for scripted use. Not verified.
- The CLI path cannot report real token counts. The helper estimates them (3 characters per token) and marks them estimated. Dollar cost is recorded as 0 for `billing: "subscription"`, so the dollar cap does not protect you there; the token and call caps do.
- Because of this, CLI providers are present in `delegate.json` but I recommend API keys first.
- Using this at volume against a consumer plan may break its terms. That is your decision. I did not make it for you.

## Watching frontier share fall

```
hm usage            # last 14 days
hm usage --days 30
hm usage --claude-dir ~/.claude/projects      # Claude Code's own logs (format not verified)
hm usage --frontier-file my_other_usage.csv   # any other app: date,tokens
hm sizes                                      # pass rate by change size
```

Per day: **frontier tokens first**, then local tokens, share %, frontier dollars, delegate calls, tasks passed, and a bar. A ratio can look good while the frontier still does the hard part, so the absolute frontier number comes first, and the period line gives frontier tokens per passed task. The numbers come from:
- local: `~/.arbitrage/usage.csv` (the server's own counter: everything the server handled),
- frontier: the delegate log, plus frontier rows in an offload gateway log if one exists (`HM_OFFLOAD_LOG`, default `~/.arbitrage/offload/requests.jsonl`; optional),
- your own subscription use in Claude Code or Codex: not visible to anything here. Read it from their usage screens, put `date,tokens` lines in a CSV and pass `--frontier-file`. This is the number that matters most for your goal and it is manual.

Do not compare the digits closely. llama.cpp counts prompt tokens it processed, vendors count tokens they billed, and a long agent session re-sends its history each turn.

## Web interface and scaffold flow

The interface is OpenCode's own web UI, served from habanero and opened in a browser on lemonpepper. Start it with `web/install-web.sh`; the choice, the login, what is cleartext and the untested list are in [web/README.md](web/README.md). A frontier tool only scaffolds: it writes task specs to `.harness/tasks/`, and `/tasks <batch>` (or `hm tasks run <batch>`) runs them on the home model, each with its own check. Format and rules snippets: [SCAFFOLD.md](SCAFFOLD.md), `rules/`. The live pane for the model server is in the williams-home-library repo (`mac-studio/ui/README.md`).

## How this relates to the offload layer

The offload layer lives in the `williams-home-library` repo (`mac-studio/OFFLOAD.md`). It is for the other direction: it lets a frontier harness such as Claude Code push bulk work to your Mac, and its gateway can sit in front of llama-server. This harness has no code dependency on it. The few helpers it needs are in `lib/hmcommon.py`: token estimate and exact `count_tokens` (server `/tokenize`), the 64k slot size (read from the running server), path confinement (refuses `~/.arbitrage`, keys, `.netrc`, `.git/config` and more; allowed folders come from `HM_ROOTS`, default the project folder), and the HTTP helper. The deny list is a copy; keep it in step by hand.

The harness does **not** go through the offload gateway by default. The gateway sends a reply in one burst instead of streaming, so typing would feel stuck. To route through it anyway (it gives a 413 on too-big requests and logs each call), set `HOME_LLM_BASE_URL=http://127.0.0.1:8090/v1` and `HOME_LLM_API_KEY=<gateway key>` before `hm`. Untested.

## Files

```
harness/
  install.sh  uninstall.sh
  bin/hm                       launcher and helper commands
  opencode.json.tmpl           config template (paths filled in by install.sh)
  AGENTS.md                    rules: small tasks, keep context small, no direct paid calls
  agents/                      implementer, verifier, reviewer, summarizer
  commands/                    plan, split, implement, verify, review-diff, summarize-context
  delegate.example.json        policy and budget, delegation OFF
  lib/                         mcp_lite, hm_tools_mcp, delegate_core, delegate_mcp, delegatectl,
                               checks, usage_report, doctor, hmcommon, tasks
  templates/                   checks.unity.json, checks.react.json, checks.dotnet.json
  tests/test_harness.py        31 tests, run anywhere: python3 -m unittest discover -s tests (from this folder)
```

## Not tested

Tested on Windows: the 31 tests (mock vendor servers, mock llama-server, MCP message handling, check runner including .NET and Unity result files, secret deny list, budget and kill switch, usage report with Claude logs, size log), `opencode.json` against the official schema, Python syntax of every helper.

**Not tested, and may fail on first run:**
- Everything on a Mac. The three shell scripts (`install.sh`, `uninstall.sh`, `bin/hm`) were not even run through `bash -n` here (no working bash).
- OpenCode itself. I never installed it. I wrote the config from its docs. The config validates against the official schema, and the tap name is confirmed in the vendor's README, but I never ran OpenCode. `{env:...}` substitution, `subagent: true` commands, the agent permission format, the `#think` variant, and MCP tool names (`hm_run_checks`, `delegate_ask_frontier`) used in permission rules all come from the docs and may differ in your version. A wrong permission name fails open or closed without a clear error. After install, run `opencode mcp list` and try `/mcps`.
- Whether Qwen3.6 makes reliable tool calls through llama-server's chat template. `hm doctor` tests one simple call. It cannot tell you about long sessions.
- Whether `chat_template_kwargs.enable_thinking` works with your llama.cpp build and model (the offload layer in the other repo assumes it too). If thinking cannot be turned off, replies slow down and burn output tokens.
- Sampling values, the 3-file/150-line task size, and the compaction numbers. They are starting points. Watch a real session and adjust.
- Whether the system prompt plus tool list is small enough. If it is over about 20k tokens, remove MCP servers.
- Whether 4 parallel 64k slots fit in RAM (see `README.md`). If not, lower to 2 slots and run at most 1 parallel task.
- Parallel implementers writing the same working tree: only the plan's file lists keep them apart. No git worktree isolation.
- The vendor calls (all six providers) and the dollar prices (none shipped). CLI flags for `codex exec` and `claude -p`.
- `hm usage` against a real `usage.csv`. The column names come from `bin/usage_logger.py`. The Claude Code log reader (`--claude-dir`) assumes `message.usage` fields and ISO timestamps in `~/.claude/projects/**/*.jsonl`; I did not see a real file.
- The Unity check: command line and result-file rules come from Unity's docs and a forum thread, not from a run. `-projectPath .` is assumed to work with a relative path.
- `hm sizes`: the logic is tested on made-up rows. The size of a change is read from `git diff --numstat HEAD`; projects with no commits log nothing.
- The Python 3.10 check and `version_ok` in `install.sh`: read, not run. The harness helpers were run only on Python 3.12 (Windows).
- `filesystem` and `git` MCP servers (`uvx mcp-server-git`, `npx @modelcontextprotocol/server-filesystem`): standard packages, not run, not version pinned.
- OpenCode's own update setting is `notify`. A new release can change config keys under you.
