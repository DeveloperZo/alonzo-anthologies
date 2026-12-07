# Studio HTTP API

The backend in `server.js`. The web UI in `public\` uses only this API, and any other client can too.

- Base URL: `http://127.0.0.1:4321` by default. The port is `port` in `settings.json`.
- Bodies are JSON. A write with a body must send `content-type: application/json`, or it gets 415.
- The `Host` header must be `127.0.0.1:<port>` or `localhost:<port>` (plus `<host>:<port>` when `host` is set for LAN). Any other host gets 403. This blocks DNS rebinding.
- On a write (anything but GET/HEAD), a browser `Origin` must equal `http://<Host>`, or it gets 403. Requests with no `Origin` (curl, scripts) pass.
- LAN mode: when `host` is not loopback, `lanPassword` is required, sent as HTTP Basic auth with any username.
- Errors are `{ "error": "..." }` with a 4xx or 5xx status.
- **Studio key.** Every write to `/api/*` (anything but GET, HEAD or OPTIONS) needs the per-boot Studio key, sent as the `studio_k` cookie or the `x-studio-key` header. Without it the server answers 401.
  - The key is new each time Studio starts.
  - It is stored in `%USERPROFILE%\.studio\secrets\studio-key-<port>`, outside the repo.
  - The browser gets the cookie from `GET /login?k=<key>`, the link in `secrets\studio-login-<port>.url`. That route answers 302 to `/`, or 403 for a wrong key.
  - Without the cookie, `GET /` answers 401 with a page that points to the login link.
- **MCP token.** `/mcp/<bot>` needs `Authorization: Bearer <token>` from `secrets\studio-mcp-token`. Only OpenCode's MCP config holds that token.
- **OpenCode credential.** Studio calls OpenCode with Basic auth: user `opencode`, password from `secrets\opencode-server-password`.

## Health, settings, models

| Method | Route | Returns |
|---|---|---|
| GET | `/api/health` | `{ ok, root, baseUrl, model, modelPresent, engine:{name:'opencode', ok, version, url, error?}, memory:{ok, store:'cognee'|'flat', url, cognee?, error?} }`. `root` is the default work root: the git repo Studio lives in, unless `root` is set |
| GET | `/api/settings` | All settings, with code defaults filled in |
| PUT | `/api/settings` | Merge the given keys into `settings.json` and return the full settings. Only changed keys are written |
| GET | `/api/models` | Model names from `<baseUrl>/api/tags` (Ollama). `[]` if the server cannot be reached |
| GET | `/api/engines` | `["opencode"]`. `["opencode","direct"]` only with `allowDirectEngine: true` |
| GET | `/api/tools` | `[{ name, description, parameters }]`, loaded from `tools\*.js` |

Settings keys: `baseUrl` (model server, the one setting to change for habanero), `model` (default `habaneropowder`), `think`, `root` (`''` means the repo), `engine` (default engine), `opencodeUrl` (default `http://127.0.0.1:4400`), `numCtx`, `suggestions`, `approvals` (`{tool: 'ask'|'auto'}` overrides), `alwaysAllow` (`["bot:tool"]`), `baseFolders`, `theme`, `accent`, `font`, `fontSize`, `host`, `port`, `lanPassword`, `maxToolRounds`.

## Bots (files: `bots\<id>.json`)

| Method | Route | Body / returns |
|---|---|---|
| GET | `/api/bots` | `[{ id, name, emoji, model, engine, tools, instructions, options, root }]` |
| POST | `/api/bots` | `{ name, ... }` creates `bots\<slug(name)>.json`, returns 201 with the bot. 409 if it exists. Defaults: `model` = settings model, `tools` = `["remember"]` |
| GET / PUT / DELETE | `/api/bots/<id>` | Read, replace (the whole object) or delete |

`engine`: every run goes to OpenCode (`opencode serve` on `opencodeUrl`, started by `start.ps1`). The bot's instructions plus recalled memory go in OpenCode's `system` prompt, and other bots' MCP tools are switched off for that prompt. `direct` (Studio's own loop on Ollama `/api/chat`) runs only when `allowDirectEngine: true` AND the bot says `"engine": "direct"`: it is a test fallback, never used when OpenCode is down. If OpenCode is down the run fails with an `error` event ("OpenCode is down at ...") and no answer. `root`: an absolute folder that becomes this bot's work root (set from Projects).

## Threads and runs

A thread is one conversation with one bot. Each user message starts one **run** (`thread.runs` counts them).

| Method | Route | Body / returns |
|---|---|---|
| GET | `/api/threads[?bot=<id>]` | `[{ id, bot, title, created, updated, n, state, runs }]`, newest first. `state`: `running`, `waiting` (an approval is open), `finished`, `failed`, `stopped` or `idle` |
| POST | `/api/threads` | `{ bot }` returns 201 with a new thread |
| GET | `/api/threads/<id>` | The thread: `messages`, `model`, `state`, `runs`, `usage`, `recalled`, `ocSession` |
| PUT | `/api/threads/<id>` | `{ model }` sets this thread's model (`''` clears it) |
| DELETE | `/api/threads/<id>` | Delete |
| GET | `/api/threads/<id>/usage` | `{ calls, prompt, output, ms, runs:[{run,calls,prompt,output,ms}], rows }`: tokens stored on the thread |
| POST | `/api/threads/<id>/chat` | `{ message }` runs one turn and streams Server-Sent Events (below). Closing the connection stops the run |
| POST | `/api/threads/<id>/steer` | `{ message }` adds a user message to the RUNNING run: 202 `{ ok, run, engine, appliesAt }`, or 409 when no run is live. Direct engine: the message reaches the next model request (if a tool step is open, it waits for that result). OpenCode: queued on its session. A `steer` event goes on the run's stream. A direct run already in its last round ends without answering it |

Message shapes in `thread.messages`: `{role:'user', content, run}`, `{role:'assistant', content, tool_calls?:[{function:{name, arguments}}], model, engine}`, `{role:'tool', tool_name, content:<JSON result>}`. `thread.recalled` holds the memory fact ids injected into the latest run's prompt.

### Chat stream events

Every engine sends the same events. Each line pair is `event: <name>` and `data: <JSON>`.

Normalised events (the run model reads these):

| Event | Data |
|---|---|
| `run.state` | `{ thread, run, state }`: `running` at start, `waiting` while an approval is open, `running` again, then `finished`, `failed` or `stopped` |
| `step.start` | `{ id, tool, args, ts }`. `id` is `<run>.<n>` |
| `step.end` | `{ id, tool, result, ms }` |
| `file.change` | `{ step, path, added, removed, created }`, sent when a tool wrote a file (from its diff) |
| `plan.update` | `{ items:[{ text, state }] }`, OpenCode engine only (from its todo list, `todo.updated`). Also stored as `thread.plan`. Untested: no evidence run has had the model write a todo list yet |
| `steer` | `{ thread, run, message }` after a steer was accepted |
| `approval.resolved` | `{ id, decision, by }`. `by`: `user`, `stop` or `timeout` (10 min, which rejects) |
| `usage` | `{ kind:'chat'|'suggest', engine, model, prompt_eval_count, eval_count, total_duration (ns), ctx_max, done_reason }` |

Raw events (kept for simple clients):

| Event | Data |
|---|---|
| `delta` | `{ text }` streamed assistant text |
| `tool_call` / `tool_result` | `{ name, arguments }` / `{ name, result }` |
| `approval_request` | `{ id, name, arguments }`. Answer with `POST /api/approvals/<id>` |
| `artifact` | `{ id, version }` after `save_artifact` |
| `suggestions` | `{ items: [3 short replies] }` |
| `error` | `{ message }` |
| `done` | `{ aborted, engine, state }`, always last |

Not sent yet: `test.result` (no engine produces it), and `plan.update` from the direct engine (it has no plan tool).

## Approvals

| Method | Route | Body / returns |
|---|---|---|
| GET | `/api/approvals` | Every open approval from any run or tab: `[{ id, run, bot, tool, args, created }]`. `run` is the thread id |
| POST | `/api/approvals/<id>` | `{ decision: 'once'|'always'|'reject' }`. `always` adds `bot:tool` to `alwaysAllow`. 404 if it is not open |

Direct engine: tools with `approval: 'ask'` (`write_file`, `run_command`) ask unless `alwaysAllow` has `bot:tool`. OpenCode engine: OpenCode's own `permission.asked` events become approvals (`edit` and `bash` are set to `ask` in the generated OpenCode config). Scheduled runs have no one to ask, so they reject.

## Tools

| Method | Route | Body / returns |
|---|---|---|
| POST | `/api/tools/<name>/run` | `{ bot?, arguments }` runs one tool directly with no approval. Used by tests. The deny list and root confinement still apply |

Tools are confined to the bot's work root. `run_command` has a deny list, which is **best effort**: `git ... push`, recursive deletes, `.NET` deletes, `iex`, `-enc`, `..` paths, and absolute or home paths outside the root. The approval prompt is the real gate. Probes: `node tests\denylist.test.js`.

## Files

| Method | Route | Returns |
|---|---|---|
| GET | `/api/file?bot=<id>&path=<rel>` | `{ path, size, sha256, content, truncated? }` for a file in the bot's work root (400 KB cap). 403 outside it |

## Artifacts (files: `data\artifacts\<id>\v<n>.<ext>` + `meta.json`)

| Method | Route | Returns |
|---|---|---|
| GET | `/api/artifacts` | `[meta]` newest first. `meta`: `{ id, title, type, created, updated, current, versions:[{n, file, sha256, created, note, by}] }` |
| GET / DELETE | `/api/artifacts/<id>` | meta / delete |
| GET | `/api/artifacts/<id>/v/<n>` | `{ ...version, content }` |
| GET | `/api/artifacts/<id>/v/<n>/raw` | text/plain content |
| GET | `/api/artifacts/<id>/v/<n>/render` | A page for an iframe, served with `content-security-policy: sandbox allow-scripts`. Types: html, svg, markdown, mermaid |
| POST | `/api/artifacts/<id>/revert` | `{ version }` saves that version's content as a new version |

## Memory

| Method | Route | Returns |
|---|---|---|
| GET | `/api/memory/<bot>` | `[{ id, fact, ts, source, store }]`: the bot's Cognee items (`/v1/list`), or the local flat list (`store:'flat'`) when the service is down |
| DELETE | `/api/memory/<bot>?id=<id>` | Forget one fact (Cognee `/v1/forget`, or the flat list) and return the list |

Memory is the Cognee service in `memory\` (`memoryUrl`, default `http://127.0.0.1:4477`, started by `start.ps1`). Its key is read from `memory\.env` (`MEMORY_API_KEY`), then the `MEMORY_API_KEY` env var, then `memory\.env.example`. The key is never logged or returned.

- **remember:** the `remember` tool (and `studio_<bot>_remember` on OpenCode) calls `/v1/add` with the Studio bot id. It then queues `/v1/cognify` for that bot, `memoryCognifyDelayMs` (5 s) after the last add, in the background. The reply never waits for it, and a `memory` notification says when indexing ends.
- **recall:** before each run, Studio calls `/v1/search` twice: `GRAPH_COMPLETION` (the LLM answer, 14-20 s) and `CHUNKS` (top 3 stored passages). It puts both in the system prompt and records them in `thread.recalled = { store, query, answer }`. The stream carries a `memory` event `{ store, ok, recalled | error }`.
- **service down:** the run keeps going with the flat list (`store:'flat'`), and `/api/health` reports `memory.ok: false`.
- **Log:** every request and response (no key) goes to `data\memory-log.jsonl`.

## MCP for OpenCode

| Method | Route | Use |
|---|---|---|
| POST | `/mcp/<bot>` | Studio's tools for OpenCode as a JSON-RPC MCP server (`initialize`, `tools/list`, `tools/call`): `remember`, `save_artifact`. Calls are logged to `data\mcp-log.jsonl` |

`scripts\opencode-config.js` registers two MCP servers per bot with OpenCode:

- `studio_<bot>`: remote, this route.
- `cognee_<bot>`: local, `memory\mcp_server.py` with `MEMORY_BOT=<bot>`, from `memory\API.md`. It gives `memory_search`, `memory_list` and `memory_forget`.

`cognee_<bot>_memory_remember` is switched off because it runs cognify inline (30-90 s). Remembering goes through `studio_<bot>_remember` instead. A bot created after OpenCode started gets its MCP servers on the next OpenCode restart. Until then, Studio's own recall still covers it.

## Schedule, notifications, search, projects

| Method | Route | Body / returns |
|---|---|---|
| GET / POST | `/api/schedule` | list / `{ bot, prompt, everyMinutes, once? }` adds an item and returns the list. A 15 s server timer runs due items in a new thread. A `once` item pauses after it runs |
| POST | `/api/schedule/<id>/run` | Run now and wait for the run to end. Returns the item with `lastRun` and `lastThread` (with `deleted: true` if it was deleted meanwhile). 409 `{ error }` if its bot no longer exists; the item is then paused with `lastError` |
| PUT / DELETE | `/api/schedule/<id>` | `{ enabled }` / delete |
| GET / POST | `/api/notifications` | list (approvals, finished scheduled runs) / mark all read |
| GET | `/api/search?q=<text>` | `[{ thread, bot, title, role, snippet, ts }]`, the first match per thread across all bots (50 cap, needs 2+ characters) |
| GET / POST / DELETE | `/api/projects` | `{ favourites, baseFolders, git:[{name, path}] }` (git repos two levels under `baseFolders`) / `{ path, name? }` / `?path=` |

## Not built (asked in UI-NEEDS.md)

| # | Need | Status |
|---|---|---|
| 5 | Run undo (checkpoint and `POST /api/threads/<id>/undo`) | not built |
| 1 | `test.result`, and `plan.update` on the direct engine | not built: nothing produces them |

Landed from UI-NEEDS.md: #1 (run.state, step.start/end, file.change, plan.update on OpenCode), #2 (`GET /api/approvals`), #3 (`/api/threads/<id>/usage`), #4 (`/steer`), #6 (`thread.recalled`), #7 (`state` in the thread list).
