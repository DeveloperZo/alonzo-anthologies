# Cognee setup (2026-12-09)

Status: Part A works. Part B done. Not yet checked by the 3-checker committee, so treat as unverified by that rule.

## What was there
- Cognee 1.6.12 behind a small service (`memory\service.py`, 127.0.0.1:4477, key in `~\.studio\secrets\memory-api-key`). One dataset per name, `bot_<name>`.
- Studio (`studio\server.js`) already searched it before each run (graph answer + 3 nearest passages) and had a remember path.
- It used local Ollama (`gpt-oss:20b`) for extraction and `nomic-embed-text` for embeddings.
- Gaps: bots could only see their own dataset, and bots on the `habanero` provider skipped memory.

## What changed
| Change | Where |
|---|---|
| Extraction LLM is now `habaneropowder` on habanero (`http://100.99.221.23:8080/v1`, key from `~\.studio\secrets\habanero-api-key`). Embeddings stay local. Set `MEMORY_USE_LOCAL_LLM=1` to go back. | `memory\start.ps1` |
| Qwen thinking off for extraction and output capped at 8192 tokens. Reason: first try ran away (45k tokens on one slot, all 4 slots busy, no result). | `memory\start.ps1` |
| Concurrency 1, 240 s timeout, 4 retries (owner steering: habanero's GPU is shared). | `memory\start.ps1` |
| Shared datasets: every bot also gets 3 passages from `serennovas` and `homelab` (setting `memoryShared`). | `studio\server.js` |
| `habanero` provider bots now use memory (Cognee extracts on the same model). | `studio\server.js` |
| Loader (`ingest.py`) and the 10-question grader (`qa_questions.py`). | `memory\` |
Commit `59256bd` on `mac-studio-split` (no push). Cognee was restarted through its own start script; it came back (`/health` ok). Habanero :8080 was never restarted.

## Backup and undo
- Backup before any write: `memory\data-backup-20261209` (76 files, 43,054,587 bytes; git-ignored).
- Undo: stop the service on 4477, delete `memory\data`, copy the backup back as `memory\data`, run `memory\start.ps1`. To drop only the new data: `POST /v1/forget {"bot":"serennovas","all":true}` and the same for `homelab`.
- Stop the service: stop the python process that owns port 4477 (and its `start.ps1` parent).

## Datasets
| Dataset | Files | Chunks | Graph |
|---|---|---|---|
| `serennovas` | 30 (11 skills in `F:\Programming\Serennovas\skills`, repo README, skills README, knowledge README/AGENTS/CONVENTIONS/SKILLS/entitlements doc, `knowledge\architecture\*`, apps READMEs) | 69 + 22 supplement | 2052 nodes, 5632 edges |
| `homelab` | 5 (HABANERO-EVIDENCE, ARBITRAGE-READY, Studio API.md, memory API.md and README) | 12 + 4 supplement | 435 nodes, 1032 edges |
File lists: `notes\evidence\cognee\serennovas.txt`, `homelab.txt`. Not loaded: `.env`, keys, connection strings, customer data. The loader drops lines holding secret values. The first filter dropped any line that mentioned "password", "token" and so on, which hid real facts (questions 6 to 8 failed). I made it value-based and loaded the dropped lines as a supplement.
Not loaded on purpose: board-import tickets, story packets, `apps\*\docs` (about 200 KB more). Cost: serennovas took about 50 min on the shared home model.

## 10 questions
Raw responses: `notes\evidence\cognee\qa-10-questions-raw.json` (final) and `qa-10-questions-first-run-raw.json` (before the supplement). "Graph" = Cognee's `GRAPH_COMPLETION` answer holds all expected keywords. "Chunks" = the 5 nearest passages hold them.
| # | Question | Graph | Chunks |
|---|---|---|---|
| 1 | What model does habanero serve, and under what name? | FAIL (said `habaneropowder`, no Qwen) | pass |
| 2 | How many slots, how big is each context? | FAIL ("not in context") | pass |
| 3 | Address and port of the habanero server? | pass | pass |
| 4 | Why could the `claude -p` hand-off not run? | pass (login revoked) | pass |
| 5 | Cognee port and dataset naming? | pass | pass |
| 6 | Demo accounts and their plans? | FAIL | pass |
| 7 | Which cookie wins when the API resolves the caller? | FAIL | pass |
| 8 | When do register/login routes answer 404? | pass (`AUTH_PASSWORD_LOGIN_ENABLED`) | pass |
| 9 | Which function must admin endpoints call? | pass (`AdminGate.ValidateAsync`) | pass |
| 10 | What is the backend built on? | FAIL | pass |
Result: graph answers 5/10, passages 10/10. The graph path is weak on facts that sit in one table row or one line. Studio injects both, so bots see the passage. "How does seqids sign in to ADO" from the brief is not in these docs, so I did not use it.
Limit: "chunks pass" is a keyword check on the passages, not a judge of the full answer.

## Studio bot through Cognee (live :4321)
The `habanero` bot answered 3 questions that the graph missed. Raw: `studio-bot-answers-raw.json`. Screenshot: `notes\evidence\cognee\studio-habanero-bot.png` (shows "looked up: 3 notes", Memory: Cognee).
| Question | Bot answer |
|---|---|
| Slots and context? | "4 slots, each with a 65536 context length." (correct) |
| Which cookie wins? | `serennova_session` cookie wins, via `AuthCallerResolver`; else JWT bearer goes to Entra. (correct) |
| Backend built on? | .NET 10 Azure Functions isolated worker, `BlastPrimeFunctions`. (correct) |
Tests: `qa\syntax-check.js` ok; I did not add a new recall test (shortcut: recall wiring is checked by the live run above).

## Part B (Studio fix #2)
Commit `bcb5ce2` on `mac-studio-split` (no push).
- `GET /api/health` without the key now returns only `{"status":"ok"}`. With the key it returns the full status as before.
- `STUDIO_TAILNET_HOST=<name>` (unset by default) adds the tailnet name to the allowed Hosts, makes the same-origin check expect `https://<name>`, and sets the login cookie `Secure` on that name. Applied to the write guard and the Factory-controls check.
- Tests added to `qa\bots-server-test.js` (11). Result: bots-server-test 60 passed, 0 failed; bots-api-test 173 passed, 0 failed; syntax-check ok. Negative control: with the old `server.js`, 5 of the new tests fail.
- Not done: `tailscale serve` was not turned on. `qa\smoke.js` and the browser suites were not run. Streams through Serve are untested (as in R8). The live Studio restarted itself (node --watch) and a keyed `/api/health` still reports Cognee ok.

## Frontier spend
No frontier calls made. All bulk work ran on the home model. Nothing logged to `frontier-spend.jsonl` (no lines to back-fill).

## Risks
- Habanero is shared: extraction slowed to 1 call at a time, so loading more docs is slow.
- Studio recall adds 2 extra searches (about 0.3 s) per run for every bot.
- A key sits in the memory service's environment only, not in files.
