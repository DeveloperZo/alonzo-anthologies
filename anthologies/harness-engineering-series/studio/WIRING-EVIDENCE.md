14 of 14 checks pass (verify.ps1 -Wiring, evidence\wiring-2026-12-07T14-10-38)

# OpenCode + Cognee wiring evidence

OpenCode is the engine for every bot, and Cognee is every bot's memory. I proved this through the live site at [http://127.0.0.1:4321](http://127.0.0.1:4321): `scripts\wiring.js` drives the real page in Chromium (New run, pick a bot, type, Send, click the approval card). It then copies each service's own log for the runs it made.

Model answer quality is not judged. Each check asks one thing: did the request reach the right service, and did the answer come back?

Re-check it with:

```powershell
cd F:\Programming\alonzo-anthologies\anthologies\harness-engineering-series\studio
node scripts\wiring.js          # new run through the live site -> evidence\wiring-<ts>\ (about 5 min)
.\verify.ps1 -Wiring            # re-derives every row from the logs; exit 1 on a mismatch
node qa\smoke.js                # QA smoke test against the live site
```

Results for this run:

- **verify.ps1 -Wiring:** 14 of 14 pass. Raw output: `evidence\wiring-2026-12-07T14-10-38\verify-output.txt`.
- **Tamper test:** I removed the `/v1/add` lines and the written file from a copy of the run. verify then failed `w-cognee-add` and `w-approval`, with exit 1.
- **qa\smoke.js:** 34 of 34 pass. Output: `evidence\wiring-2026-12-07T14-10-38\smoke-output.txt`.
- **wiring.js:** its own rows (info only) were 12 of 12.

The live services are Studio on 4321, OpenCode 1.19.6 on 4400, and the Cognee service 1.6.12 on 4477. `start.ps1` starts all three.

## Checks

All paths are under `evidence\wiring-2026-12-07T14-10-38\`.

| Check | What it shows | Evidence |
|---|---|---|
| w-sessions | Every run started from the UI has an OpenCode session id on its thread (5 runs) | `threads.json` (`ocSession: ses_...`) |
| w-opencode-own-log | Those session ids appear in OpenCode's own server log (5 of 5) | `logs\opencode-server.log` (from `opencode serve --print-logs`) |
| w-opencode-events | Studio sent each prompt to OpenCode and read its event stream (171 events) | `logs\opencode-events.jsonl` (`studio.prompt` holds the system prompt and the tools switched off) |
| w-mcp-remember | The OpenCode agent called Studio's MCP `remember` tool for scribe | `logs\mcp-log.jsonl` |
| w-cognee-add | Studio sent Cognee `/v1/add` for bot `scribe` with the fact: 200, id back | `logs\memory-log.jsonl` (every Cognee request and response, no key) |
| w-cognify-background | `/v1/cognify` (15.5 s) finished after the remember run had already ended | `logs\memory-log.jsonl`, `threads.json` |
| w-recall | A NEW scribe chat: before the turn, Studio searched Cognee (`GRAPH_COMPLETION` and `CHUNKS`, both 200), the fact came back, and it was in the system prompt OpenCode got | `logs\memory-log.jsonl`, `logs\opencode-events.jsonl`, `screenshots\03-recall-new-chat.png` |
| w-isolation | Builder's searches go to bot `builder` and never contain the fact. Builder's prompts switch off scribe's MCP tools | `logs\memory-log.jsonl`, `logs\opencode-events.jsonl`, `screenshots\04-other-bot.png` |
| w-approval | OpenCode asked permission, the card was clicked in Studio, OpenCode's `write` ran, and the file exists | `screenshots\05-approval-approval.png`, `approved.txt`, `logs\opencode-events.jsonl` (`permission.*`) |
| w-memory-down | With the memory URL pointed at a dead port, the label says "Cognee down (local list)" and a run still finishes on OpenCode | `screenshots\06-memory-down-label.png`, `07-memory-down-chat.png` |
| w-opencode-down | With the OpenCode URL dead, the label says "OpenCode down" and the run fails with "OpenCode is down at ...". No other engine answers | `screenshots\08a-opencode-down-label.png`, `08-opencode-down.png`, `threads.json` (`errors`) |
| w-live-now | Right now the live site reports engine=opencode ok, memory=cognee ok, engines=["opencode"] | live `GET /api/health`, `/api/engines` |
| w-no-key-in-evidence | The memory key appears in no evidence file | scan of the evidence folder |
| w-screenshots | 11 screenshots, none blank | `screenshots\` |

The engine and memory labels sit at the right of the status strip in every screenshot, for example `screenshots\01-labels-up.png` and `09-labels-restored.png`.

## What is wired

- **Engine:**
  - `pickEngine` in `server.js` sends every run to OpenCode.
  - `/api/engines` returns `["opencode"]`, and every bot file says `"engine": "opencode"`.
  - The `direct` loop runs only with `allowDirectEngine: true` in `settings.json`, which is off by default.
  - When OpenCode is down the run fails clearly, with no silent fallback.
- **OpenCode config:** `scripts\opencode-config.js` builds it, and `start.ps1` starts OpenCode through `scripts\opencode-serve.ps1`. Per bot it registers:
  - `studio_<bot>`: Studio's own MCP at `/mcp/<bot>`, with `remember` and `save_artifact`.
  - `cognee_<bot>`: `memory\mcp_server.py` with `MEMORY_BOT=<bot>`, as `memory\API.md` gives it.
  - All 6 MCP servers report `connected` in OpenCode's `GET /mcp`.
- **Memory:**
  - The `remember` tool calls Cognee `/v1/add` and queues `/v1/cognify` in the background.
  - Before each turn, Studio runs `GRAPH_COMPLETION` + `CHUNKS` search and injects the result.
  - The UI memory list (`/api/memory/<bot>`) reads Cognee.
  - When the service is down, Studio uses the flat list and says so.
- **Key:** read from `memory\.env`, then the env var, then `memory\.env.example`. It is never logged.
- **UI:** two labels in the status strip, "Engine: OpenCode x.y" and "Memory: Cognee". Each says "down" when its service is down. That is the only UI change.

## Not wired or not proven

- **Old evidence:** the backend run from earlier (`evidence\2026-12-07T13-32-35`, 40 of 40) was for the `direct` engine. Its `code-unchanged` row now fails, because this wiring changed `server.js` and the engines. That run is history now, and its checks no longer describe the live engine.
- **Cognee's own remember tool:** `cognee_<bot>_memory_remember` (from `mcp_server.py`) is switched off. It runs cognify inline for 30-90 s and would block the reply. Bots remember through `studio_<bot>_remember`, which adds now and indexes in the background. Search, list and forget from `mcp_server.py` stay on, but in this run the agent did not call them itself. An earlier test run showed it calling `cognee_scribe_memory_search` and getting the fact back.
- **New bots:** a bot made after OpenCode started gets its MCP servers only after OpenCode restarts. Studio's own recall and injection work for it at once.
- **Memory key:** `memory\.env` does not exist, so the key comes from `memory\.env.example` (the dev default). Create `memory\.env` with a new `MEMORY_API_KEY` to change it.
- **Graph answers:** the `GRAPH_COMPLETION` answer is only as good as the stand-in model. Here it found the fact, and in an earlier run it said "Got it.". `CHUNKS` passages go in the prompt too, so a stored fact still reaches the model.
- **Reply chips:** the suggested-reply side call still goes straight to Ollama, labelled `studio-suggest`. It is not part of the run.
- **Process lifetime:** `start.ps1` starts the services as child processes. They stop when that window or my runtime ends.
