> Moved to the alonzo-anthologies repo on 2026-12-06. This is the record as written before the move. Names below (lib/ocbridge.py, offload_common, OFFLOAD_ROOTS) are now lib/hmcommon.py and HM_ROOTS; the harness no longer imports the offload layer.

# Fixes: harness/ and HARNESS.md

Owner: Gatekeeper (harness worker). Source: REVIEW.md, 41 findings plus the self-limiting scan.
Findings that live only in offload/, bin/, config/, install.sh or README.md are not listed here (the other worker owns them).
Tests: `harness/tests` 27 of 27 pass on Windows. Official-schema check of `opencode.json.tmpl`: 0 errors (run with `OPENCODE_SCHEMA=<downloaded https://opencode.ai/config.json>`).

| Id | Status | What and where |
|---|---|---|
| 1 | FIXED (harness part) | `harness/install.sh` step 1: Homebrew `python@3.12` (or `HARNESS_PYTHON`), version checked 3.10 or newer with `version_ok`, stops with a clear message. The path is stored in `~/.arbitrage/harness/python`; `hm` and `opencode.json` (`__PY__`) use it, not system `python3`. The offload installer and `install.sh` parts belong to the other worker. Harness is still not called by the top-level installers: that is theirs to link. |
| 6 | FIXED | `lib/ocbridge.py` uses offload_common's `count_tokens` (llama-server `/tokenize`) for `budget_check`. Per-line splitting uses its byte-based `est_tokens` (3 bytes per token, conservative). Frontier budget uses `est_tokens` with a 25% margin because a vendor tokenizer is not ours (`delegate_core.py`). |
| 8 | DISAGREE (partly) | The harness cannot sandbox model-written code: OpenCode has no sandbox and I did not add `sandbox-exec` untested. What I did: `hm_run_checks` strips `HOME_LLM_API_KEY`, vendor keys and offload keys from the environment of check commands (`lib/checks.py` `SECRET_ENV`, test `test_checks_do_not_inherit_api_keys`). OpenCode's own shell tool still inherits the key. Said in HARNESS.md "Sandboxing". |
| 9 | FIXED | `harness/AGENTS.md` opens with "All work stays on this machine. The goal is zero paid-model tokens." No list of what local is "for". |
| 10 | NOT NEEDED | HARNESS.md has no resale or profit framing; it is written around frontier tokens. |
| 11 | FIXED | `lib/usage_report.py`: frontier tokens per day are the first column, share is second, period line shows frontier tokens per passed task, new column "tasks" (from `task_log.jsonl`), new `--claude-dir` reads Claude Code transcripts (input + output + cache-write, de-duplicated by message id). The Claude log format is NOT verified on a Mac; unreadable lines are skipped and counted on stderr. Test: `test_usage_report_claude_dir_and_tasks`. |
| 12 | NOT MINE | `health_bench.py` is in `bin/`. Harness `hm doctor` checks tool calling and context size only. |
| 15 | FIXED | Harness reads and delegate attachments go through `oc.confine`, which now refuses `~/.arbitrage`, keys, `.netrc`, `.npmrc`, `.pgpass`, keystores, `.git/config` and more. `lib/ocbridge.py` sets `OFFLOAD_ROOTS` to the project folder when unset (offload_common now raises when it is unset). Test: `test_confine_denies_own_keys_and_credentials`. |
| 17 | FIXED (already) | The harness model entry sends `chat_template_kwargs.enable_thinking: false` in `body`; thinking is on only in `#think` variants. |
| 20 | FIXED (harness part) | 11 new tests for this round (27 total). Eval of real subtasks is offload's. |
| 29 | FIXED | `delegate_log.jsonl` is created mode 600 (`delegate_core._append`). `delegate_calls/*.json` were already 600. |
| 37 | FIXED | `harness/AGENTS.md`: "When a task fails: the ladder" (rerun with failure lines, split or add code, thinking variant, `.harness/blocked.md` and go on) and the sentence "A failed job is not a reason to take the work back." The "paid model after two failed attempts" line is gone. Paid delegation only when enabled and the task text asks for it. New `agents/implementer-think.md` and `commands/implement-think.md` for rung 3; `agents/implementer.md` no longer hands off to a paid model. DISAGREE on one detail: "double max_tokens" at rung 3. OpenCode has no per-call knob in the config I read and output is already 12288, so rung 3 turns thinking on instead. Also in HARNESS.md. |
| 38 | FIXED | `lib/checks.py`: detects `*.sln` / `*.csproj` (`dotnet build`, `dotnet test`), `tsc --noEmit`, npm scripts; Unity is never guessed and the NO_CHECKS message names `hm init-checks unity`. Templates `harness/templates/checks.{unity,react,dotnet}.json`; `hm init-checks KIND`. Unity result XML decides pass/fail (file must exist, be fresh, total above 0, failed 0), `${UNITY_EDITOR}` expanded, unset variable fails clearly. DISAGREE: the review's Unity command has `-quit`; Unity's forum says `-quit` stops tests from running, and a write-up reports false green on exit 0, so I left `-quit` out and check the XML. Tests: 6 new. |
| 40 | FIXED | Caps (3 files, 150 lines, 8,000 tokens) are called starting values in `AGENTS.md`, `agents/implementer.md`, `commands/split.md`, HARNESS.md. Measured by `hm sizes` (`lib/sizes.py`): each verify run logs change size and PASS/FAIL; the report gives pass rate by size and says when to raise caps (80% over 10 runs). Test: `test_sizes_buckets_and_advice`. The caps are not written into `offload.conf` because that file is the other worker's. |
| 41 | FIXED | `harness/install.sh`: all arguments parsed in a loop (`--keep-config`, `--workspace DIR`, `--workspace=DIR`, `--lint`, `-h`; unknown is an error); version checks for Python (3.10 or newer) and OpenCode (2 or newer, unreadable version is an error); Homebrew v1 formula conflict detected; `brew info` on the tap before install; binary path recorded; `--lint` runs shellcheck if present. Tap name verified: [OpenCode README](https://github.com/anomalyco/opencode/blob/dev/README.de.md), [docs install page](https://opencode.ai/docs/). NOT POSSIBLE HERE: running any of it, and shellcheck (no Mac, no bash). |
| scan: `delegate_core.py` default task types | FIXED | `fanout_subtask` removed from `DEFAULTS`, `delegate.example.json`, tool text and docs. Test: `test_default_allowed_types_exclude_fanout`. HARNESS.md says why and that you can add it yourself. |
| scan: `harness/AGENTS.md:42` | FIXED | See 37. |
| facts check: OpenCode keys | FIXED | I read the config, agents, commands, mcp-servers, models, compaction and migrate pages and validated the config against the official schema (0 errors). A typo key is caught by the same validator in the test. Not covered by the schema: agent and command markdown frontmatter (checked by reading the agents and commands pages). Not verified: that the permission action names for MCP tools (`delegate_ask_frontier`, `hm_run_checks`) match what OpenCode generates (docs say `<server>_<tool>`). |

## Not in my scope, seen while checking
- `offload/tests`: 9 of 19 tests failed when I ran them at the end of this work (path refused as "inside the arbitrage data folder": the test folders sit under the test's `ARBITRAGE_HOME`). I did not touch offload. It looks like the other worker's in-progress change to `confine`.

## Still untested on a Mac
- All three shell scripts (`install.sh`, `uninstall.sh`, `bin/hm`): never run, not linted.
- OpenCode itself: install, config load, `subagent: true` commands, agent permission rules, `#think` variant, MCP startup, `-projectPath .` for Unity, `{env:...}` substitution.
- Qwen3.6 tool-call reliability through llama-server; `enable_thinking` switch.
- Python 3.10 on the Mac: helpers ran only on Python 3.12 on Windows.
- All vendor calls and CLI flags (`claude -p`, `codex exec`), no prices shipped.
- Claude Code log format for `--claude-dir`; `hm sizes` on real runs; `hm usage` against a real `usage.csv`.
- Parallel implementers in one working tree.
