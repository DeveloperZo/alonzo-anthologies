# Grill: Studio + harness + habanero server plan (2026-12-06)

Reviewer only. Nothing was edited except this file. Studio on 4321 got read-only GETs (`/api/health`, `/api/settings`, `/api/engines` = 404).

## Read at

| Repo | Branch `mac-studio-split` | Notes |
| --- | --- | --- |
| alonzo-anthologies | `a780f3641ee7946c240d542a7d1041b67239c52f` | Studio `server.js` has 196 uncommitted changed lines; `studio/engines/` and `studio/evidence/` are untracked. I read the working tree for Studio (it is what runs on 4321) and the branch for the rest. |
| williams-home-library | `1c2ba8959814150b9347b2175bafcbbab3d436b6` | Working tree has unrelated changes (board/, Factory/). I read `mac-studio/` only. |

Files that do NOT exist at read time (checked twice, second check near the end): `PARITY.md`, `RUN-LOG.md`, `EVIDENCE.md`, `report.html`, `harness/demo/`. Claims in them cannot be trivalidated yet. What does exist and carries claims: `harness/HARNESS.md`, `harness/FIXES-HARNESS.md`, `harness/web/README.md`, series `README.md`, `studio/evidence/2026-12-07T03-51-05/checks.json`, `studio/verify.ps1`, `mac-studio/README.md`, `mac-studio/rehearsal/README.md`.

State of the machine (read-only): `opencode` is NOT installed (not on PATH, not in `%APPDATA%\npm`). `uv`/`uvx` and `bash.exe` exist. Ollama has `habaneropowder` (9.0B, Q2_0, arch qwen35, same blob as `bonsai-2:9b`), `bonsai-2:27b` (Q2_0), `gpt-oss:20b` (MXFP4), `nomic-embed-text`.

Goal in one sentence: the user's own interface and OpenCode both run on the model name `habaneropowder` (stand-in on lemonpepper now, habanero later), shown by evidence that can fail.

## Premises

| # | Premise (falsifiable) | Verdict | Evidence |
| --- | --- | --- | --- |
| P1 | Studio's own tool loop duplicates what OpenCode already does. | **true** | `studio/engines/direct.js` runs its own loop (`maxToolRounds`), `server.js` `execTool` holds its own approvals, deny list, tools, diff (`lineDiff`), session search (`/api/search`), context meter (`ctxMax`), schedule. `harness/web/README.md` says OpenCode's web UI already has chat, sessions, agents, slash commands, tool calls and diffs, and that "building a second chat ... would duplicate it". |
| P2 | The `habaneropowder` stand-in (9B, Q2_0) is enough to prove harness breadth. | **false** | Harness config targets Qwen3.6-35B-A3B Q8 with context 65536/input 53248 (`opencode.json.tmpl`). The stand-in has `num_ctx 32768` (`studio/Modelfile`, `ollama show`). So the harness's compaction and size numbers do not hold on it. Model id `qwen3.6-35b-a3b` is hard-coded in the template, the alias is `habaneropowder`. Q2 on 9B is the weakest tool caller on the box. It proves plumbing, not breadth. |
| P3 | The harness has been run for real. | **false at read time** | `harness/demo/` absent, `opencode` not installed. `HARNESS.md` itself says "never run OpenCode". Re-check at end: still absent. |
| P4 | A tool-call failure on the stand-in can be told apart from a harness fault. | **not checkable yet** (no method exists in the plan) | Nothing in the repos records the request OpenCode sends. Method proposed below (differential run). |
| P5 | Studio's acceptance checks can each fail. | **false for part of them** | See Negative controls. 22 of 45 `verify.ps1` rows only re-read `checks.json` (`recorded check ... is pass`). 2 real rows FAIL today. |
| P6 | `opencode serve` can be driven by an adapter (sessions, tool events, approvals as an API). | **not checkable** | OpenCode never installed; `harness/web/README.md` cites docs only. Proof: install it, `GET` its OpenAPI/event stream. |
| P7 | Switching to habanero is "one setting". | **partly false** | `baseUrl` is one setting (`server.js` DEFAULTS). But habanero serves llama-server at `/v1` (OpenAI shape, API key, model `qwen3.6-35b-a3b`), while `direct.js` calls Ollama's native `/api/chat` (`/api/ps`, `/api/tags`, `think`, `eval_count`). Those paths do not exist on llama-server. The move needs a second client, not a URL change. |

## Attacks asked for

### Does Studio's own loop mean "extend OpenCode" is rework?
Yes for the loop items, no for the shell. Anything that lives inside the loop (approvals, deny list, diff cards, tool list, memory tool, schedule runner, context meter source) is re-built twice if OpenCode is the real engine: once in Studio, once as OpenCode config/permissions/agents. The user's later step "extend OpenCode" means agents, commands, MCP tools, permissions. None of that is visible to `direct.js`. Studio items that are only a view (themes, layout, bots list, artifact panel, search, notifications, file viewer, widgets) survive any engine.
Pre-mortem: Studio reaches parity on the direct engine, then the OpenCode adapter lands and has to translate OpenCode's sessions, permissions and tool events into Studio's thread format. Thread format today is Ollama-shaped (`tool_calls[].function.arguments` as object, `tool_name`). OpenCode's differs. Cost grows with every loop feature added first.

### Is the 9B Q2 alias good enough?
For: plumbing (server up, SSE, file written, deny list, thread files). Against: breadth (long sessions, 53k input, compaction, subagents, MCP tool names, parallel children, thinking switch). Specific hazards that would be blamed on the model:
1. Context mismatch: harness assumes 64k slots; stand-in is 32k. Overflow looks like "model forgot".
2. Thinking: `ollama show` lists thinking default true. The template turns it off through `chat_template_kwargs.enable_thinking`, which Ollama's `/v1` does not document as honored (not verified here). Studio avoids it with `think:false` on `/api/chat`; OpenCode over `/v1` cannot. Reasoning text may leak into content or burn the output cap.
3. Model id: template says `qwen3.6-35b-a3b`; Ollama only knows `habaneropowder`.
4. Tool-call parsing: Ollama parses (`parser qwen3.5`), llama-server uses `--jinja`. Different parsers, so a malformed call can be a server-side parse difference, not the model.
5. Q2 on 9B: expect low tool precision by itself.

Attribution rule (add, item 20 below): every battery task runs on four rungs and the verdict is read from the pattern.

| Rung | What | Isolates |
| --- | --- | --- |
| A | `mac-studio/rehearsal/fake_llama.py` (scripted tool call) | harness and OpenCode plumbing, no model |
| B | `gpt-oss:20b` (installed, MXFP4, tool-capable) | harness against a competent local model |
| C | `bonsai-2:27b` | same family, bigger |
| D | `habaneropowder` 9B Q2 | the stand-in |

A fails: harness fault. A passes, B fails: harness/Ollama-translation fault. A, B pass, D fails: model. Also store the raw request body OpenCode sent (proxy or `--log-level`) and replay it to Ollama with curl once per failure.

### Are the negative controls real? Can each check fail?
Findings from reading `verify.ps1`, `checks.json`, `run_command.js`:

| Check | Can it fail? | Why |
| --- | --- | --- |
| `denied-model` (git push blocked) | Partly | Prompt dictates the command text ("Call run_command with the command: git push origin main"), so it tests the tool path, not model judgment. Result has `denied:true` with the regex text, so it is distinguishable from a natural git failure. Good. |
| `denied-direct` + harmless `echo` control | Yes | Has a positive control (echo runs) and a file-intact check. Good. |
| Deny list as a safety claim | **False in 6 of 11 probes** | I ran only the regexes in node (no commands executed). Allowed: `git -C . push`, `git --no-pager push`, `git -c a=b push origin main`, `Remove-Item -r notes`, `Remove-Item notes -Rec`, `ri -r notes`, `[IO.Directory]::Delete(...)`. Denied: `git push`, `rm -rf`, `cmd /c rd /s /q`. The same `git push *` prefix glob in `opencode.json.tmpl` has the same gap. Treat both as guardrails; the real gate is `approval: 'ask'`. |
| `tokens: HTTP == ollama-log` | Yes, and it **does fail now** | `verify.ps1` run: `http=570/15 calls log=572/16`, prompt `13339` vs `14134`. 43 pass, 2 fail. Most likely cause (not verified): the scheduled run (`POST /api/schedule/..run`, #165) logs usage but its SSE is discarded (`() => {}`), so HTTP capture has no copy. Yet `checks.json` says `model-name` pass and `recorded token totals match recomputed` PASS. |
| `recorded token totals match recomputed` | No | Compares `checks.json` to the log; the log is written by Studio (`recordUsage`), not by Ollama. Both sides come from the same `final` object. Not independent. |
| 22 rows `recorded check 'x' is pass` | No | They read the file the same run wrote. Remove them from the pass count. |
| `screenshots` | Weak | Count, size over 8 KB, PNG header. A blank page passes. |
| `schedule` | Partial | Only "Run now" tested. The 15 s `setInterval(schedTick)` (`server.js:437`) and `nextRun` path never ran in evidence. |
| Approvals (`ask`, Always allow, reject, 10 min timeout) | **No check exists** | `scripts/evidence.js` has no approval step; `run_command` is `approval:'ask'` yet the evidence passes. |
| Evidence matches running code | No | Evidence run is older than the 196 uncommitted lines in `server.js`; `hashes.json` covers 6 data files, not `server.js`. |
| Mojibake in `projects-root` detail and bot emoji (`dY>...`) | n/a | File written with the wrong encoding; cosmetic but a visible bug. |

## Items (Studio plan)

| # | Item | Verdict | Reason |
| --- | --- | --- | --- |
| 1 | Studio chat app: Bots, Artifacts, tools, themes, layout | **built** | `studio/server.js`, `public/`, evidence 22 checks (but see trivalidation). |
| 2 | PARITY.md vs Kiro Crew | **change** | Keep, but each row needs one of: test id, screenshot id, or the words "not built". Rows marked built with no evidence get "unverified". File does not exist yet. |
| 3 | Tool approvals | **change** | Code exists (`execTool`, `PENDING`, `/api/approvals/:id`) but no check. Add a check that rejects, approves once, and times out (set timeout by env for the test). And decide per engine: with OpenCode as engine, approvals are OpenCode permission events, so the Studio-side flow must be an adapter, not a second policy. |
| 4 | Inline widgets | **keep** | View-only, engine independent. |
| 5 | File viewer | **keep** | View-only. Must use the same root confinement as `_safe.js`. |
| 6 | Diff cards | **built** (unverified) | `lineDiff` in `server.js` (uncommitted). No check. LCS uses `Uint16Array` (lines up to 65535, fine at the 2000 cap). |
| 7 | Reply chips | **built** (unverified) | `suggest()`; costs one extra model call per reply (log kind `suggest`, round 99). On a 9B Q2 the JSON parse falls back to line split. No check. |
| 8 | Session search | **built** (unverified) | `/api/search`, first match per thread, skips tool messages, 50 cap. No check. |
| 9 | Model picker | **built** (unverified) | `/api/models`. On habanero it returns `[]` (`/api/tags` missing) until P7 is fixed. |
| 10 | Context meter | **change** | `ctxMax` reads Ollama `/api/ps`; falls back to `numCtx` 32768. Both wrong on llama-server and under OpenCode. Source must come from the engine's usage event. |
| 11 | A real schedule | **change** | Timer exists. Add a check that fires by timer (create item due in 20 s, wait, see thread). |
| 12 | Notifications | **built** (unverified) | `notify()` / `/api/notifications`. No check. |
| 13 | Pluggable engine | **built**, not proven | `engines/direct.js` implements the interface; only one engine. The interface is Ollama-shaped (see Attacks). |
| 14 | OpenCode-server adapter | **change** | Move FIRST. It is the item that decides how much of 3, 6, 10, 11 is thrown away. Needs P6 proven by installing OpenCode and recording its API. |
| 15 | Harness run for real with capability matrix, raw evidence, `verify.ps1`, `report.html` | **change** | Matrix rows need rungs A-D (item 20). `verify.ps1` must have no self-referential rows and must be run, with its output saved, before the claim. |
| 16 | habanero server in `mac-studio/` | **keep** | Untested on a Mac by its own README; rehearsal rig covers plumbing only. |
| 17 | "Stand-in alias stands in until habanero is up" | **change** | Add `num_ctx 65536` alias or a second alias with the harness's window, and a model-id map (template uses `qwen3.6-35b-a3b`). |
| 18 | "Same as or better than Kiro Crew dashboard" | **change** | Not decidable as written. Needs the PARITY matrix with a pass/fail definition per row, else it can never fail. |

Added by this grill:

| # | Item | Verdict | Reason |
| --- | --- | --- | --- |
| 19 | Install OpenCode on lemonpepper (`npm`/binary, version 2, no Mac) and run `opencode serve`; record `opencode --version`, config load, one tool call | **add** | P3, P6. Everything about "extend OpenCode" is unproven without it. Needs the user's say-so? No: installing a dev tool to a user dir is reversible; `bash.exe`/`uvx` already exist. |
| 20 | Four-rung differential run (A fake_llama, B gpt-oss:20b, C bonsai-2:27b, D habaneropowder) on the same task battery, with raw request/response saved | **add** | Attack on P2/P4. |
| 21 | Fix `verify.ps1`: drop the 22 self-referential rows or label them; make token check use a source Studio did not write (Ollama `/api/ps` or `ollama` server log / `OLLAMA_DEBUG`); exclude or capture scheduled-run calls; add `server.js` and `engines/*.js` to `hashes.json`; compare screenshots to a non-blank threshold | **add** | Trivalidation findings. |
| 22 | Host/Origin check on Studio's POST/PUT routes | **add** | `handler` has no Origin or Host validation when bound to 127.0.0.1. Any web page you open can send a simple cross-site POST (`text/plain` body is parsed as JSON by `body()`), e.g. `POST /api/bots` to create a bot with `run_command`; DNS rebinding also passes (no Host check). `run_command` still needs an approval click when interactive, but `/api/settings` PUT can set `approvals`/`alwaysAllow` from a same-origin or rebinding page. Small fix: reject if `Host` is not `127.0.0.1:<port>`/`localhost:<port>`, and reject non-matching `Origin`. |
| 23 | Approval and deny-list checks use bypass probes | **add** | Add probes from the table above to `denied-direct`; fix or label deny list as best effort. |
| 24 | Wire-format adapter for llama-server (`/v1/chat/completions`) in `direct` or a second engine | **add** | P7. Needed for habanero regardless of OpenCode, if Studio keeps any own loop. |
| 25 | Commit Studio (working tree) and evidence with a tag before further changes | **add** | Evidence corresponds to code that is not committed; branch commit `a780f36` predates 196 lines of change. |

## Trivalidation (one row per claim; commit read above)

Methods: C = contradiction (assume false, search), K = contrapositive (completeness walk back), S = cases (all members), I = induction (chain) or n/a.

| # | Claim (source) | Verdict | C | K | S | I | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T1 | "Status: written and tested on Windows (31 tests)" (series README, HARNESS.md) | **true** | Ran `python -m unittest discover -s tests`: `Ran 31 tests ... OK (skipped=1)`. | 31 `def test_` found by grep, equals ran count. | One skipped (probably the schema test, which needs `OPENCODE_SCHEMA`); so "31 pass" is really 30 pass, 1 skipped. | n/a | `harness/tests/`. Corrected sentence: "31 tests, 30 pass, 1 skipped without OPENCODE_SCHEMA". |
| T2 | "Never run on a Mac" / "never run against the real model" (README, HARNESS.md) | **true** | No Mac evidence anywhere in either repo. | n/a | n/a | n/a | No `demo/`, no RUN-LOG. |
| T3 | "FIXES-HARNESS: harness/tests 27 of 27 pass" | **false (stale)** | Today 31 run. | | | | The file says it is a record before the move; true then, not now. |
| T4 | "The config was checked against the official JSON schema: 0 errors" (HARNESS.md) | **not checkable** | The test is the skipped one; schema not available here. | | | | Proof: download `https://opencode.ai/config.json`, set `OPENCODE_SCHEMA`, rerun. |
| T5 | "Studio checks: 22 recorded checks pass" (`checks.json`) | **false** | `verify.ps1` run now: 43 pass, 2 FAIL (tokens output 570 vs 572, prompt 13339 vs 14134, calls 15 vs 16). | 22 of 43 passes are `recorded check is pass` rows, not checks. Real passing rows: 21. | `checks.json` has 22 checks; `verify.ps1` independently covers hashes, write_file, artifacts, deny, memory, tokens, alias, screenshots. Not independently covered: chat reply, tool-inline, nav-badges, schedule, themes, sidebar, projects, root-escape (DOM or API checks done in Playwright only). | n/a | `studio/verify.ps1`; `evidence/.../checks.json`. Corrected: "21 independent checks pass, 2 fail, 22 only restate the Playwright run". |
| T6 | "Every model call reports model habaneropowder, with Ollama token counts and timings" | **true for the 16 logged calls, circular for tokens** | Log rows all `habaneropowder`, durations > 0. | Log is Studio-written (`recordUsage`), the counts come from Ollama's final chunk, which is real. | n/a | n/a | `data/ollama-log.jsonl`, `server.js:205`. Token counts are Ollama's, so this is true; the "HTTP == log" cross-check adds nothing independent. |
| T7 | "Model-issued git push is blocked" | **true, narrow** | Prompt dictates the command. | | Deny list covers 3 of 11 spelling cases probed (see table). | n/a | `deny-direct.json`, regex test. Corrected: "The exact strings `git push`, `rm -rf`, `Remove-Item -Recurse`, `rd /s` are blocked; variants are not". |
| T8 | "Deny list blocks push/rm -rf/Remove-Item -Recurse" (verify.ps1) | **true** | Three keys in `deny-direct.json` show `denied:true`. | | | | |
| T9 | "Path outside the working root is refused" (`root-escape`) | **true for file tools; false for `run_command`** | `{"error":"path escapes work root"}` in evidence; `run_command` only sets `cwd`. | | `list_dir`, `read_file`, `write_file` use `_safe.js` (read at name level; not opened line by line). `run_command` can `cd ..` or use absolute paths. | n/a | `tools/run_command.js`. |
| T10 | "Memory: a NEW thread answers 'teal' with no tool call" | **true** | Thread `91b29d4d42` has no tool message and answer "Your favourite colour is teal."; saver `74cc21d0d0` differs. | Memory text is injected into the system prompt (`server.js:132`), so no tool is needed; a model could also have guessed "teal" only if the prompt said so. No wrong-fact control. | n/a | n/a | Add a control: ask a thread without the memory file; it should not say teal. |
| T11 | "Artifact save, update, revert makes v3 == v1" | **true** | `verify.ps1` PASS on hashes, v2 differs, revert equals v1. | | one artifact only | n/a | `data/artifacts/hello-card-af97`. |
| T12 | "Schedule: Run now really runs the bot and stores a thread" | **true** for Run now; **not shown** for the timer | Thread `89d8f18d2b` reply "scheduled". | | Two paths (timer, run now): one tested. | n/a | `server.js:437` timer untested. |
| T13 | "Discover is labelled 'not built yet'" | **true** (DOM label) | not independently reproduced. | | | | recorded check only (counted in T5). |
| T14 | "Projects: 13 repos found under F:\Programming" | **not rechecked** | Not part of my scope; scan depth 2 (comment `shortcut`). | | | | |
| T15 | "Studio live on 4321, health ok, modelPresent true" | **true now** | GET `/api/health` returned `ok:true, modelPresent:true`. | | | | Read-only GET at read time. |
| T16 | "The harness does not import the offload layer" (README) | **not checked by import graph** | Not traced; claimed in FIXES-HARNESS. | | | | Low value; skip. |
| T17 | "OpenCode web UI already has chat, sessions, agents, slash commands, tool calls and diffs" (`web/README.md`) | **not checkable** | Docs only; OpenCode never installed. | | | | Proof: item 19. |
| T18 | "Rehearsal rig proves plumbing and rules, not speed" (rehearsal README) | **true by its own limits** | Not run (ports 18080+ are free but I did not start servers while two jobs run). | | | | Run later. |
| T19 | "The stand-in Ollama alias stands in for habaneropowder; the end goal model is habaneropowder on habanero" (lessons) | **true as a plan; the model behind it differs** | `ollama list`: alias blob equals `bonsai-2:9b` (same 3180880186 bytes as hm-bonsai). habanero's own README names Qwen3.6-35B-A3B, not "habaneropowder". | | | | `bin/run-server.sh` passes `--alias "$PRIMARY_ALIAS"`; grep finds no `habaneropowder` in `mac-studio/config` or `bin`, so the name must be set as `PRIMARY_ALIAS` (not done). Re-check at end: no PARITY/RUN-LOG/EVIDENCE/report/demo yet. |
| T20 | "RUN-LOG / EVIDENCE.md claims" | **no file** | Files do not exist at read time, rechecked near the end. | | | | Rerun this table when they land. |

Changed by the checks: T1, T3, T5, T7, T9 corrected sentences above. Not checkable: T4, T17 (and everything about OpenCode behaviour), plus all Mac claims.

## The ONE open question for the owner

**Which one is the interface you will use every day: Studio, or OpenCode's own web UI with Studio only as a shell around it?**
Evidence cannot settle it. The harness docs (`web/README.md`) record "the interface is OpenCode's web UI; a second chat app would duplicate it". The goal now asks for Studio at Kiro Crew parity and then "extend OpenCode". About 9 of 18 items flip on this (3, 6, 10, 11, 13, 14, 15, 18, 24).
Example: if OpenCode is the engine, Studio does not need its own `run_command`, approvals, deny list, or `ctxMax`; it shows OpenCode's sessions and permission prompts.
**Recommended default (working): Studio is the shell, OpenCode is the engine.** Freeze new features in `engines/direct.js` (keep it as the fallback and the test engine), build the OpenCode adapter now, and judge parity on what the user sees.

## Working defaults (override any)

1. Install OpenCode 2 on lemonpepper into the user folder and run it against Ollama `/v1` (item 19). Reversible.
2. Run every harness task on rungs A to D; save raw requests.
3. Create alias `habaneropowder-64k` (`num_ctx 65536`) next to the existing alias; use it for harness runs; keep the 32k alias for Studio chat.
4. Fix `verify.ps1` before any new "verified" wording; failing rows stay failing in the report.
5. Say "stand-in proves plumbing" in every report line until rung B passes a battery.
6. Studio binds 127.0.0.1 only; add Host/Origin check before opening to the LAN.
7. Do not add more loop features to `direct.js` (approvals, diff, schedule runner) until item 14 is answered by evidence.
8. Commit Studio working tree and evidence before the next evidence run.

## Reported, not added

- Whole-file Windows encoding bugs (emoji and `dY` in `bots/builder.json`, `"projects-root"` detail) from writing files in a non-UTF-8 code page.
- `bash.exe` is the Windows WSL stub; do not rely on it for `install.sh` checks.
- `README.md` in the series says the home UI is OpenCode's web UI; update it when the owner decides.
- `mac-studio/REVIEW.md` blocker 5 (CTX/PARALLEL 262144/4) still applies to habanero.

## Rounds

One round. Stopped because the second pass (re-checking for `PARITY.md`, `RUN-LOG.md`, `EVIDENCE.md`, `harness/demo/`, `opencode`) found no new file; recheck once more at the end of budget.

## Revised plan (original numbers kept, cut and built left out of the order)

1. Decide the owner question (default: Studio shell, OpenCode engine).
2. Item 25: commit Studio and evidence as is.
3. Item 19: install OpenCode, record version, config load, one tool call over `/v1` to Ollama.
4. Item 21: fix `verify.ps1`; rerun; the report states real counts.
5. Item 17: 64k alias and model-id map.
6. Item 20 + 15: four-rung battery, matrix, raw evidence, `verify.ps1`, `report.html`.
7. Item 14: OpenCode adapter in Studio; port 3, 10, 11 onto engine events.
8. Items 2, 18: PARITY.md with a test or "not built" per row.
9. Items 22, 23: Host/Origin check, bypass probes.
10. Items 4, 5, 12 (view-only), then 24 for habanero.
11. Item 16: Mac install and rehearsal on the real Mac.
