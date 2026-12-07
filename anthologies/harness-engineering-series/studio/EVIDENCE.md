40 of 40 checks pass (verify.ps1, evidence\2026-12-07T13-32-35) · Parity: 0 have, 1 better, 21 partial, 10 missing (PARITY.md)

# Studio evidence

This file covers the backend (server, engines, tools) run against the real local model, `habaneropowder`. The UI is not covered: `qa\smoke.js` UI rows fail today (see "Does not work yet").

## How to check it yourself

```powershell
cd F:\Programming\alonzo-anthologies\anthologies\harness-engineering-series\studio
.\start.ps1                           # Studio on http://127.0.0.1:4321
.\scripts\opencode-serve.ps1          # OpenCode server on 127.0.0.1:4400 (for the opencode engine)
node scripts\evidence.js              # new run -> evidence\<timestamp>\ (about 9 minutes)
.\verify.ps1                          # re-checks the newest run; exit 1 on any mismatch
node qa\smoke.js                      # QA job's smoke test against the live 4321
```

## What makes verify.ps1 independent

- **Tokens:** they come from `ollama-tap.jsonl`. A separate proxy process (`scripts\ollama-tap.js`) writes it with the raw bytes Ollama returned. Studio never writes it. Scheduled runs and suggestion calls go through it too.
- **Run state:** it is re-read from files on disk and from the raw SSE bytes saved in `http\`.
- **Re-run checks:** the deny-list probes are run again now. The security probes are sent to the live server on 4321.
- **Code:** a `code-unchanged` row fails if `server.js`, `engines\*.js`, `tools\*.js` or the scripts changed after the run.
- **Not counted:** the evidence script's own `checks.json` rows are printed as info only.
- **Screenshots:** a screenshot fails if it has fewer than 12 colours (blank).
- **Encoding:** backend files must be strict UTF-8 without BOM.
- **Tamper test:** I added one line to `scratch\notes\plan.txt` in a copy of the run, and `verify.ps1` then failed (`hash:scratch/notes/plan.txt`, exit 1).

Raw output: `evidence\2026-12-07T13-32-35\verify-output.txt`, and as JSON in `verify-result.json`.

## Checks

| Check (verify.ps1) | Evidence in evidence\2026-12-07T13-32-35\ |
|---|---|
| code-unchanged | `code-hashes.json` |
| hash:* (data files, artifact versions, files the bots wrote) | `hashes.json`, `scratch\`, `data\artifacts\` |
| write-file, approval-once, approval-reject, approval-always | `data\threads\*.json`, `settings.json` (`alwaysAllow`) |
| diff-card-data | the write_file result carries `-old/+new` |
| artifact:*, artifact-save-update-revert | `data\artifacts\<id>\v1..v3`, meta.json |
| denied-model, denied-direct | `deny-direct.json`, thread tool results |
| deny-probes-rerun-now | `tests\denylist-result.json` (38 of 38) |
| security-recorded, security-live | `security-probes.json`; live 4321: forged Origin 403, text/plain 415 |
| memory-save, memory-use, memory-control | `data\memory\scribe.json`; a new thread says teal; Poet (no memory) does not |
| schedule-run-now, schedule-timer, notifications | `data\threads\` (`scheduled`), `data\notifications.json`; the timer fired by itself |
| tokens-output, tokens-prompt, model-name | `ollama-tap.jsonl` vs `data\ollama-log.jsonl`; models: habaneropowder, habaneropowder-64k |
| steer | a steer message on a thread and in the next real request to Ollama |
| run-events-raw | `http\*_chat.json`: 16 streams, every step.end matched, each ends with run.state |
| opencode-engine, opencode-permission | OpenCode 1.19.6 (`opencode-version.txt`, `opencode-openapi-paths.txt`), its `write` tool wrote `scratch\from-opencode.txt`, `/v1/chat/completions` with `habaneropowder-64k` in the tap, and its permission request answered through Studio's approvals |
| alias-64k | `Modelfile.64k`, `ollama-show.txt`, live `ollama show habaneropowder-64k --parameters` shows num_ctx 65536 |
| screenshots-not-blank | `screenshots\ui-desktop-dark.png`, `ui-desktop-light.png`, `ui-mobile-dark.png` |
| utf8-no-bom | backend files |

The run's own 38 rows (in `checks.json`, info only) add API-level checks: chat, suggestions, ctx-size, bot-create, file-api, search, run-list-state, usage-stored, approvals-registry, memory-recalled, projects-git, projects-root, root-escape, model-per-thread, opencode-run-events and opencode-usage.

## Engine

The Studio server is the shell. A bot's `engine` picks who runs the turn:

- **`direct`:** Studio's own tool loop on Ollama `/api/chat`. It is frozen, and kept as the fallback and test engine.
- **`opencode`:** `opencode serve`, from `.tools\` and started by `scripts\opencode-serve.ps1`. It uses OpenCode's own tools and permissions. Its context size comes from OpenCode's provider config.

Both engines give the same stream events (see `API.md`).

## Switching to habanero

Change one setting: `baseUrl` in `settings.json` (or on the Settings page) to habanero's model server. The model name stays `habaneropowder`.

Risk, from the grill: habanero runs llama-server, which has only the OpenAI-style `/v1` path. The `opencode` engine uses `/v1`, so it will work there. The `direct` engine calls Ollama-only routes (`/api/chat`, `/api/tags`, `/api/ps`), so it will not, unless habanero also runs Ollama. This is not tested on habanero.

## Does not work yet

- **UI:** `qa\smoke.js` passed 29 of 34 at 07:3x; all 5 fails are UI rows. The page logs `net::ERR_FAILED` at load. The UI is owned by the design job and is on hold. QA-REPORT.md item 1 has the earlier load crash.
- **Screenshots:** they show the UI as it is now. Dark and light look the same because the page ignores the browser colour scheme.
- **Frozen by the latest order:** the RunModel events, steer, the approvals registry and run state are built and tested, but no new UI-facing work is planned.
- **Not built:** run undo, `test.result`, `plan.update` from the direct engine. `plan.update` from OpenCode is untested.
- **Memory:** still the flat list. `memory\API.md` (Cognee) does not exist yet.
- **Deny list:** best effort. The approval prompt is the real gate.
- **Model:** the stand-in is a 9B Q2 model. It proves the wiring, not breadth.
