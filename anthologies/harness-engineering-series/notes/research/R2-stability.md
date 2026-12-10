# R2. Stability engineering for Studio

Author: Gatekeeper worker, 2026-12-07. Item it_f5061f0f. Angle: what makes an agent UI rock solid, and what Studio lacks.
Studio code read: `studio\server.js` (637 lines), `studio\engines\opencode.js` (114), `studio\public\app.js` (668), `notes\POSTMORTEM-studio.md`, `QA-REPORT.md`, `WIRING-EVIDENCE.md`, `API.md` (grep only). Live OpenCode 1.19.6 at 127.0.0.1:4400 probed with GET only (`/global/health`, `/doc`, `/session`, `/session/status`, `/permission`, `/event` for 2 s, `/api/session/active`, `/api/session/{id}/history`). Nothing was stopped, written or started.
Facts carry a source or a measurement. Recommendations are marked **Rec**. Model answer quality is not judged anywhere here.

## 0. Verdict

Studio's run is tied to one HTTP response. When the browser closes, reloads or loses the network, the server aborts the run (`server.js:591`). Nothing in Studio can re-attach to a run, replay what it said, or recover after a restart. These were **reproduced on a private lab copy** (section 2.1): closing the stream mid-run ends the run and drops the text the user watched arrive; a clean close of OpenCode's event stream makes Studio report `finished` while OpenCode keeps working; a silent stream hangs the run; a killed Studio comes back with the thread `idle`, the reply uncollected and the open approval forgotten; two sends on one thread lose a whole reply; an edit or delete during a run is undone by the run. Two of my first-pass readings were wrong and are corrected in 2.1 (a killed OpenCode does fail honestly; the run counter does not duplicate).

The fix is not a new framework. It is three rules:

1. The run belongs to the server, not to the request. A run keeps going with zero viewers.
2. Every fact about a run is one numbered line in an append-only log. A screen is a replay of that log from a number.
3. After any restart, Studio compares its log with OpenCode's own record and closes every run that has no live owner, with an honest state.

## 1. What the industry does (research)

### 1.1 Resume and replay patterns

| Product / spec | What it does | Evidence |
|---|---|---|
| SSE spec (WHATWG) | Server may tag each event with `id`; on reconnect the browser sends `Last-Event-ID`; server may send `retry`; comment lines (`:`) every ~15 s keep proxies from dropping the link; an event without a blank line after it is discarded, so a cut stream never delivers half an event. | [HTML Living Standard 9.2](https://html.spec.whatwg.org/multipage/server-sent-events.html), Last Updated 5 Dec 2026, read 2026-12-07 |
| Vercel AI SDK resumable streams | Official guide (read in full): a closed tab, a reload, or `stop()` only closes the HTTP connection and "should not cancel the underlying generation". The app must build: storage of an `activeStreamId` per chat, Redis plus the `resumable-stream` package, a POST that creates the stream (`consumeSseStream`), and a GET `/api/chat/[id]/stream` that returns 204 when nothing is active or resumes the stream. `useChat({resume:true})` calls that GET on mount and again when the page becomes visible after a network disconnect. The default transport treats a resumed stream as a **full replay** and resets the interrupted message on the first `start` chunk, which prevents duplicated text; a separate **stop endpoint** must persist the partial reply, cancel the work and clear the active stream only if the id still matches (guards a stale stop). Streams expire in Redis. Takeaway for Studio: disconnect is not stop; stop is its own command with an id check. | [AI SDK: Chatbot Resume Streams](https://ai-sdk.dev/docs/ai-sdk-ui/chatbot-resume-streams) (read 2026-12-07), [vercel/resumable-stream](https://github.com/vercel/resumable-stream), [Ably on what it covers](https://ably.com/vercel/vercel-ai-sdk-resumable-stream-what-it-covers-and-what-it-doesnt) |
| LibreChat | Docs (read in full): generation runs on the server regardless of the browser; reopening shows everything so far, then the rest live; the same chat in two tabs or devices shows the same stream; single instance keeps streams in memory, several instances need Redis. The docs state the limit: "the response survives your connection, not the server": if the process stops, the generation stops. Its bugs are instructive: replaying a buffer on top of a snapshot that already contained it duplicated text (PR 12225), and a stale reorder counter after the last unsubscribe broke the next resume (PR 13117). Studio can do better than the stated limit because OpenCode keeps working when Studio dies (measured, T4 below). | [docs](https://www.librechat.ai/docs/features/resumable_streams), [PR 12225](https://github.com/LibreChat-AI/LibreChat/pull/12225), [PR 13117](https://github.com/LibreChat-AI/LibreChat/pull/13117) |
| Open WebUI | Streams over a WebSocket. Issue 33277 (read in full, root cause from its author's reading of v0.12.3/0.12.4 code): the server writes the finished message with `done=1` to its database and only then sends the `chat:completion{done:true}` frame fire-and-forget; if the client misses the frame it is never re-sent. A reconnect-recovery routine exists but is best-effort (gives up on the first failed status fetch), repairs only the latest unfinished message, and runs once. The same report lists a fix PR (#26320) closed unmerged. Issue 32204 (read in full): after a server restart the server lists no running task for the chat and the stored reply is unfinished (`done` false, empty) while the page still shows Stop. Other reports: text streamed before a dropped model connection vanishes on reload (#35142), refresh mid-stream shows a reply that starts mid-sentence (#29596), backgrounded PWA stuck on dots (#26315). Takeaway: persist first and emit second is right, but the client must be able to ask "what is this run's state" and the answer must come from the server, and recovery must retry. | issues [33277](https://github.com/open-webui/open-webui/issues/33277), [32204](https://github.com/open-webui/open-webui/issues/32204), [35142](https://github.com/open-webui/open-webui/issues/35142), [29596](https://github.com/open-webui/open-webui/issues/29596), [26315](https://github.com/open-webui/open-webui/issues/26315) |
| OpenCode (the engine) | See 1.2. Same failure family in its own web UI. | below |
| Claude Code | Each session is a plain JSONL transcript under `~/.claude/projects/<encoded-cwd>/`; the desktop sidebar is only a derived index that can break while the transcripts stay intact. Failures: null-byte padding from an interrupted append silently truncates context on resume (#49876); concurrent writes from several tabs corrupt a file (#20992); a lone surrogate in one line poisons every later resume (#70618); orphaned tool-call/tool-result pairs make every request 400 (repair tool exists). | [gist: index vs transcripts](https://gist.github.com/yurukusa/9781d825e3ad06e21fce110aaba9b5df), [#49876](https://github.com/anthropics/claude-code/issues/49876), [#20992](https://github.com/anthropics/claude-code/issues/20992), [#70618](https://github.com/anthropics/claude-code/issues/70618), [session-repair](https://github.com/wan-huiyan/claude-code-session-repair) |
| Codex CLI | Open-source Rust crate `codex-rs/rollout`. `RolloutRecorder` "writes canonical session rollout items to JSONL"; the file name is `rollout-<timestamp>-<conversation_id>.jsonl`; callers talk to it through a channel (`tx: Sender<RolloutCmd>`) and one `writer_task`, so there is a single writer; `thread/revert` keeps the thread id and creates a new immutable rollout file; a `state_db` module sits beside it as an index. Community readers put the files under `~/.codex/sessions/YYYY/MM/DD/` (the doc comment in the source shows `~/.codex/sessions/rollout-...jsonl`; the dated sub-folders are from the reader write-up, not from the source I read). Readers report: a file being written has a last line without a newline, so hold it back; torn writes and corrupted rollouts after upgrades (#45150); no identity outside the app-server API is durable (#45251); command output stored four times, one session reached 1.4 GB (#42345); no reliable "turn finished vs process died" marker, so readers infer it. | [recorder.rs at main](https://github.com/openai/codex/blob/main/codex-rs/rollout/src/recorder.rs) (read 2026-12-07), [discussion 45392](https://github.com/openai/codex/discussions/45392) (read in full), [format notes](https://github.com/kvsankar/agent-history/blob/master/docs/codex-format.md) (snippet only) |
| Event sourcing | State is a fold over an append-only event list; snapshots are a cache; each event has a per-stream sequence number; consumers store the last number they handled and ask for "after N". | general pattern, no single source cited |

Lessons that apply directly:
- Log first, derive the screen from it (Claude Code's index-vs-transcript split, and the AI SDK buffer's limit).
- Number every event and dedupe by number on the client (LibreChat's duplication bug is a missing number).
- A snapshot plus a live tail must meet at an exact number (LibreChat PR 12225).
- A single writer per log (Claude Code #20992).
- A terminal event can be missed, so the client must ask the server for the run's state, not wait for the event (Open WebUI #33277, #32204, OpenCode #17680).
- Torn last line must be survivable (Claude Code #49876).

### 1.2 OpenCode server: what it gives us (measured and cited)

Measured on the live 1.19.6 server, GET only:

| Fact | Evidence |
|---|---|
| Session storage is on the server side and listable: `GET /session` returned 142 KB of sessions. `GET /session/{id}/message` and `/diff`, `/todo` exist. Sessions survive across Studio runs. | `/doc` OpenAPI paths, `/session` 200 |
| `GET /event` (v1 firehose) sends `data:` frames only. First frame was `{"id":"evt_...","type":"server.connected"}`. There is **no SSE `id:` field**, so a browser or client cannot use `Last-Event-ID` against it. The `evt_` id is inside the JSON body, there is no `after` parameter. | raw bytes read with `curl -N -m 2` and Format-Hex |
| `GET /session/status` returned `{}` (all idle) and `GET /permission` returned `[]`. So a client can ask "is anything running" and "what is waiting for approval" at any time. | measured 08:34 CST |
| A v2 surface exists: `GET /api/session/{id}/event?after=` (durable events after an aggregate sequence), `GET /api/session/{id}/history?limit&after=` (finite pages after an exclusive sequence), `GET /api/session/active` (foreground drains owned by this process; absent means inactive), `POST /api/session/{id}/wait`, `POST .../interrupt`, `GET /api/permission/request`. Sync endpoints (`/sync/history`) return events with `seq` per aggregate. | `/doc` operation descriptions |
| **T-OC1 settled (private OpenCode 4491, section 2.1):** for a session created and prompted through the v1 routes (what Studio uses) and holding two messages, `GET /api/session/{id}/history`, `/api/session/{id}/message` and `/api/session/{id}/event?after=0` all return empty, while `GET /api/session/{id}` finds the session and v1 `GET /session/{id}/message` returns both messages. So **v2 history/events do not cover v1 sessions; do not build on them.** What does work: `POST /sync/history` with body `{}` returns per-session events with a `seq` (`session.created.1`, `session.updated.1`, `message.updated.1`, `message.part.updated.1`; 44 events over three sessions, max seq 9 to 18; text deltas are not included). Per its description, a body mapping session id to last seq returns only newer events. | measured 2026-12-07 |
| `prompt_async` returns at once and the work continues inside OpenCode with no listener. So OpenCode already runs detached from Studio. | Studio's own use, `opencode.js:48` |

Known OpenCode failure reports (the engine has the same bug family; Studio must not inherit it):
- `/global/event` ignores `Last-Event-ID`; events during a gap are lost ([#25657](https://github.com/anomalyco/opencode/issues/25657)). A fix for the missed-events case exists ([#13947](https://github.com/anomalyco/opencode/issues/13947), cited from #39352).
- A stream can die silently with no error, so reconnect logic never fires ([#39352](https://github.com/anomalyco/opencode/issues/39352), [#13655](https://github.com/anomalyco/opencode/issues/13655), and a watchdog in [telegram-bot PR 123](https://github.com/grinev/opencode-telegram-bot/pull/123/changes)).
- After a stream break or server restart a message stays "in flight" forever (no `time.completed`), the UI spins, and recovery emits no event ([#17680](https://github.com/anomalyco/opencode/issues/17680), read in full).
- Leaked SSE connections grew memory to 7 GB and froze the server ([#17628](https://github.com/anomalyco/opencode/issues/17628)).
- `PATCH /config` disposes the instance and closes the directory-scoped `/event?directory=` stream while `/global/event` keeps going ([#36495](https://github.com/anomalyco/opencode/issues/36495)). Studio subscribes with `?directory=` (`opencode.js:29`).
- A Stop that times out followed by a reconnect can swallow the next turn's end ([t3code PR 14744](https://github.com/pingdotgg/t3code/pull/14744)).
- Sleep/resume and idle heartbeat mismatch cause churn ([#17769](https://github.com/anomalyco/opencode/issues/17769)).
Dates: all issues retrieved 2026-12-07; the search listing shows them opened between Feb and Aug 2026. Whether each is fixed in 1.19.6 is **not verified**.

Consequence: OpenCode is a good place for the work to happen and a poor single source of truth for "what the user saw". Use its `GET /session/{id}/message`, `/session/status` and `/permission` as truth for what the engine did and is doing now, and treat its event stream as a hint that wakes Studio up.

## 2. Studio's stability flaws (file:line)

Severity: **S1** loses or lies about user work today; **S2** wrong under a plausible failure; **S3** wear and scale.

| # | Sev | Flaw | Where | Evidence |
|---|---|---|---|---|
| F1 | S1 | Run lifetime is the HTTP response: `res.on('close', () => ac.abort())`. Close the tab, reload, drop Wi-Fi, and the run is aborted and OpenCode gets `POST /session/{id}/abort`. | `server.js:591`, `opencode.js:111` | Postmortem measured: reload at 4 s gives "Stopped 4s", no reply, no indicator (`50-reload-mid.png`). Reasoned from code for network drop. |
| F2 | S1 | No re-attach. `chat()` runs inside the POST handler (`await chat(...)`, `server.js:593`). `RUNS` stores one `send` bound to that one response (`server.js:314`). There is no route that streams an existing run, no event buffer, no sequence numbers, and `send` writes `event:`/`data:` with no `id:` (`server.js:592`). | `server.js:307-316, 589-595` | Code read; no GET route for a run stream exists in `handler`. |
| F3 | S1 | Silent false "finished" and silent hang. If the OpenCode `/event` stream ends **cleanly**, `rd.read()` returns `done`, the loop breaks (`opencode.js:52`), the partial text is saved (`opencode.js:106`) and `chat()` marks the run `finished` (`server.js:369`). If the stream stays open but goes quiet, the loop waits forever. There is no idle watchdog and no check of `GET /session/status`. A hard kill of OpenCode is **not** in this class: it surfaces as an error (see section 2.1, R2-T2). | `opencode.js:51-53, 106`, `server.js:369` | **Reproduced** (R2-T3a, R2-T3b): clean close gave `finished` with 769 chars while OpenCode was still `busy`; silence left the run `running` for 90 s while OpenCode had finished 14,159 chars. |
| F22 | S1 | New, found by reproduction. Partial reply text is lost on every abnormal end. `texts` is saved only after the loop exits normally (`opencode.js:106`) or when a tool starts (`opencode.js:67`). A client close, a Stop, or any thrown error jumps to the `catch` (`opencode.js:109-111`) and the text so far is dropped. The user saw it stream, then it is gone after reload. | `opencode.js:50, 106-111` | **Reproduced** (R2-T1, R2-T2, R2-T3b, R2-T4): thread holds only the user message, OpenCode holds 938, 254-delta and 9,152-char replies. |
| F4 | S1 | No recovery on boot. Nothing scans threads for a run that was in progress. `thread.state` is written only at the end (`server.js:370`), so a crash leaves the previous value (`finished`) next to an unanswered user message. This is the "Finished header with no reply" in comp 2. `RUNS` is empty after restart. The OpenCode session may still be running, and its output is never collected. | `server.js:349, 370, 634-636` | Code read; matches the postmortem comp 2 reading. Thread state counts on disk now: finished 18, stopped 1, failed 3, no state 4 (measured). |
| F5 | S1 | Thread file is rewritten whole, in place, non-atomically: `fs.writeFileSync(f, JSON.stringify(o))`. A crash or disk-full during the write leaves a truncated file. `readJson` swallows the parse error and returns the default, so the thread silently disappears from lists and search. No temp file, no rename, no backup. | `server.js:43-44, 184-185` | Code read. Same class as Claude Code #49876. |
| F6 | S1 | Lost updates, two copies of a thread. Handlers call `getThread(id)` which reads a fresh object from disk, while a live run mutates its own in-memory object and saves it whole. `PUT /api/threads/:id` (`server.js:582`) loads, edits `model`, saves: either it or the run overwrites the other. Two `POST .../chat` on one thread (two tabs, or double click) load two objects, both do `thread.runs + 1` (same run number), both write, and `RUNS.set` keeps only the last. There is no "run already active" check. | `server.js:345, 582, 589` | Code read. |
| F7 | S1 | Delete during a run. `DELETE /api/threads/:id` unlinks the file (`server.js:581`); the live run's next `saveThread` recreates it. The run is not aborted. The OpenCode session is never deleted by Studio (only `abort` is ever called), so OpenCode accumulates orphan sessions. | `server.js:581`, `opencode.js:111` | Code read; no `DELETE /session` call in `opencode.js`. |
| F8 | S2 | Exceptions between `re.state('running')` and the `try` leave `RUNS` populated forever and the thread shown as running. `memory.health()`, `memory.recall` has its own catch, but `saveThread` (`server.js:352, 358`) and any throw in `runEvents` are outside the `try`. The `.catch` at `server.js:593` sends an error but never runs `RUNS.delete`. | `server.js:349-371, 593` | Code read. |
| F9 | S2 | Approval wait blocks the event reader. `await host.ask(...)` is inside the `while (!idle)` read loop (`opencode.js:93-95`), for up to 10 minutes (`server.js:240`). While waiting, nothing reads the OpenCode stream: events back up in the socket, a second permission request waits behind the first, and a stream timeout on the OpenCode side is not noticed. `APPROVALS` is in memory (`server.js:227`), so a Studio restart forgets approvals that OpenCode still holds (`GET /permission` would list them). | `opencode.js:51-101`, `server.js:227-240` | Code read. |
| F10 | S2 | Memory recall stalls the start of a run and ignores Stop. `memory.recall` may wait 120 s (GRAPH_COMPLETION) and `memory.call` has no abort signal (only `AbortSignal.timeout`). A Cognee service that is up (`/health` ok) but wedged holds the run in "running" with no event. | `server.js:68-72, 100-103, 354-357` | Code read. Cognee half-up not tested. |
| F11 | S2 | `suggest()` runs after the engine finished and before the run is closed (`server.js:368`), calls Ollama directly with no timeout (only the client signal), and the final state and `done` event wait on it. A hung or busy Ollama keeps a finished run "running". It also competes with the model for the one GPU. | `server.js:285-300, 368-371` | Code read. |
| F12 | S2 | Steer after the first `session.idle`. The turn loop ends at the first `idle` (`opencode.js:102-103`) and unsubscribes. A steer sent just before idle is queued in OpenCode via `prompt_async` and runs after the listener is gone: its output is never stored. | `opencode.js:9-17, 102-108`, `server.js:470-472` | Reasoned from code; race not reproduced. Mark as risk. |
| F13 | S2 | One firehose per run. Each turn opens its own `GET /event?directory=` and filters by `sessionID` in Studio (`opencode.js:29, 56`). N parallel runs mean N full subscriptions each parsing every other run's deltas. #17628 shows leaked subscriptions can freeze OpenCode, and #36495 shows `?directory=` streams can be closed by a config patch. | `opencode.js:29, 56` | Code read; issues cited above. |
| F14 | S2 | No back-pressure. `res.write` return value is ignored (`server.js:592`), so a slow or stalled browser makes Node buffer every delta in memory. No heartbeat, so an idle stream behind any proxy is cut and the server cannot tell a dead client from a quiet one except on `close`. | `server.js:592` | Code read. |
| F15 | S2 | Scheduler runs one job at a time with no timeout. `schedBusy` plus `await runScheduled` means one scheduled run that waits on OpenCode forever blocks every later schedule. Non-interactive runs auto-reject all approvals (`opencode.js:91`), which is safe but silent. | `server.js:411-415, 403` | Code read. |
| F16 | S2 | Memory indexing timers live in process memory. A restart between `add` and the debounced `cognify` leaves facts stored but never indexed, with no record that indexing is owed. | `server.js:83-97` | Code read. |
| F17 | S3 | Synchronous disk work on the event loop per event: `fs.appendFileSync` of every non-delta OpenCode event (`opencode.js:59`), every Cognee call with full request and response (`server.js:79`), every usage row (`server.js:278`). Logs grow without rotation: `opencode-events.jsonl` 542 KB, `ollama-log.jsonl` 133 KB, `memory-log.jsonl` 65 KB (measured). The full system prompt including recalled memory is logged each run (`opencode.js:47`). | as listed | measured sizes |
| F18 | S3 | List and search read and parse every thread file on every call; the UI polls the list every 5 s per tab (`app.js:666`) and approvals every 3 s (`app.js:664`). Fine at 26 threads (1 MB total, measured); linear growth after. | `server.js:186-189, 505-510` | Code read, measured |
| F19 | S3 | No idempotency on send. A client retry after a dropped response runs the prompt twice. Today the UI does not retry, so the flaw appears only when reconnect is added. | `server.js:589-595` | Design note |
| F20 | S3 | Two copies of the conversation (Studio's `thread.messages` built from events, OpenCode's own message store) with no reconciliation. A missed event means the copies differ forever. | `opencode.js:60-108` | Code read |
| F21 | S3 | The page recovers only by polling: no `visibilitychange`, no `online` event, no stream reconnect (`app.js:423-425` reads one fetch body). An error after headers are sent just ends the stream without telling the browser (`server.js:627`). | `app.js:423-452, 663-666`, `server.js:627` | Code read |

What is already sound (keep): one run state vocabulary exists (`run.state`: running, waiting, finished, failed, stopped, `server.js:314`); approvals are a registry reachable by any tab (`GET /api/approvals`); non-interactive runs fail closed; a thread's OpenCode session id and directory are persisted before the prompt (`opencode.js:27`); subscribe-before-prompt ordering is right (`opencode.js:29` before `48`), which avoids missing the first events; Stop reaches OpenCode (`opencode.js:111`).

## 2.1 Reproduction on a private lab (2026-12-07, 14:36 to 15:10 CST)

**Setup.** A copy of `studio\server.js`, `engines\`, `public\`, `tools\`, `scripts\` in a scratch folder, `node_modules` shared by junction, no `.git`. Its own data, bots (one bot `lab` working in an empty folder), settings, **Studio on 127.0.0.1:4391**, **OpenCode 1.19.6 on 4491** with its own `XDG_*` state, model `habaneropowder` (real, the 9B), memory pointed at a dead port (or a stub on 4498), a fault proxy on 4492. The live Studio 4321, OpenCode 4400 and Cognee 4477 received no request from the tests; afterwards `GET 4400/global/health` and `4321/api/health` still answered 200 and the live OpenCode process (pid 45496) was still running. Scripts and raw outputs are saved under `notes\research\R2-evidence\` (`lab-scripts\`, `logs\`). Studio's own logging is nearly silent, so evidence is the test client's event record plus `GET /api/threads`, the thread file on disk, and OpenCode's own `GET /session/status`, `/permission` and `/session/{id}/message`.

Results (C = confirmed, P = partly, R = refuted, N = not run):

| Test | Steps | Observed (raw) | Verdict on my reading |
|---|---|---|---|
| **R2-T1** reload / stream close mid-run (F1, F2, F22) | Thread 2b86436847. Ask for a 2,500-word story. 1 s after the first `delta`, abort the browser fetch (same effect as close or reload). | Client had received 194 deltas / 938 chars. List state `running` at +0 ms, `stopped` by +3 s and for 40 s after. Thread on disk: `["user"]` only, **no assistant message**. OpenCode record: assistant message `MessageAbortedError` with `text:938`. (`logs\T1c.txt`) A first attempt that closed 6 s in, before the model produced a token, ended `stopped` with no reply (`T1.txt`); one that closed after the model finished kept the full reply (`T1b.txt`). | **C** for F1 and F2 (run dies with the stream; no way back). **C** for F22: the 938 characters exist only inside OpenCode. Worse than the postmortem: not just "no reply", the partial text is also dropped from Studio's own thread. |
| **R2-T2** kill OpenCode mid-run (F3 as first written) | Thread 0f043b7903. After 175 deltas, `Stop-Process` the lab OpenCode (pid 37180). | Client stream ended with `error` then `done`; list and thread state `failed`; `thread.errors = [{message:"terminated"}]`; 254 deltas shown but thread holds only the user message. (`logs\T2.txt`) | **R** for "a killed OpenCode shows as finished": Node `fetch` throws on the connection reset, so the run fails honestly. **C** for F22 (text lost). Message `terminated` is unhelpful but true. |
| **R2-T3a** event stream closes cleanly mid-run (F3) | Fault proxy between Studio and OpenCode ends the `/event` response with a proper chunk terminator after 163 deltas (what a graceful server shutdown, idle timeout or proxy would do). | Studio ended the stream with `done`, **no `error` event**, thread state **`finished`**, 769 characters saved. At that moment OpenCode `/session/status` = `busy` and its record showed the assistant message **not completed**; the generation kept running unseen. Fifteen seconds later Studio's thread was still `finished` with 769 chars. (`logs\T3-end.txt`) | **C**. This is the "false finished" bug, with the exact trigger narrowed to a clean close. Also shows F20 (two copies diverge). |
| **R2-T3b** event stream goes silent (F3, #39352 class) | Proxy keeps the socket open but stops forwarding after 154 deltas. | After 90 s the Studio stream had received nothing more and had not ended; list state `running`. OpenCode meanwhile reported idle with a **completed** assistant message of 14,159 characters. Only a client abort ended it, as `stopped`, with no assistant message saved. (`logs\T3-silent.txt`) | **C**. |
| **R2-T4** kill Studio mid-run and restart (F4, F20, T-OC2) | Thread e8afae79d4. After 151 deltas, kill -9 Studio (pid 42028). Read the thread file directly; watch OpenCode for 15 s; restart Studio. | Client got `terminated`. File on disk: `{runs:1, ocSession:…}` with **no `state` field** and only the user message. OpenCode, with no Studio alive, **finished the generation**: assistant message completed, 9,152 chars, status idle. After restart `GET /api/threads` shows the thread as **`idle`** (not running, not failed), the user message unanswered, no notification, no approval, nothing collected from OpenCode. (`logs\T4.txt`) | **C** for F4. **T-OC2 settled: yes, OpenCode completes work with no listener**, so re-adoption and reconcile (3.5) are feasible. |
| **R2-T5** two sends on one thread (F6, F19) | Thread A: 1,500-word prompt. After the first delta a second `POST /chat` "Reply with exactly the word: pong" on the same thread. | Both were accepted (no 409, no queue), both streamed: A 1,292 deltas, B 1 delta. Final thread: `user#1 user#2 assistant("pong")`. **A's 1,292-delta story is not in the thread at all.** OpenCode record: `user, assistant(done), user, assistant(done)`. State `finished`. (`logs\T5-7.txt`) | **C**. No lock, and the two in-memory copies overwrote each other: one whole reply lost. The run counter was not duplicated (the second load saw `runs:1`), so that sub-claim in F6 is **R**. |
| **R2-T6** edit during a run (F6) | New run; after first delta `PUT /api/threads/:id {model:"edited-during-run"}` (the only edit route; there is no rename route). | PUT returned the new model and the file showed it. When the run ended, the thread's `model` was **undefined**: the run's save overwrote the edit. (`logs\T5-7.txt`) | **C** (lost update). Rename is not possible at all today, so "rename during a run" was tested with the one edit that exists. |
| **R2-T7** delete during a run (F7) | New run; after first delta `DELETE /api/threads/:id`. | `{ok:true}`, file gone; the run **kept streaming** (1,424 deltas) and finished; the file **came back** (zombie) and `GET` returned it. OpenCode listed **10 sessions** in the lab folder after about 15 runs; Studio never deletes one. (`logs\T5-7.txt`) | **C**. |
| **R2-T8** wedged memory service, then Stop (F10) | Stub Cognee: `/health` ok, `/v1/search` never answers. Start a run, press Stop (client abort) at 3 s. | No event after `run.state` for 3 s. List state stayed `running` 2 s, 10 s and 30 s after Stop. The thread file's `updated` shows `stopped` was written about **120 s** after the start (the 120 s recall timeout in `memory.recall`). (`logs\T8-wedge.txt`) | **C**: Stop is ignored for up to 120 s during recall. |
| **R2-T9** write failure after the run is registered (F8) | Stub Cognee that answers after 6 s; thread file made read-only at 1.5 s to force `saveThread` to throw. | Client got `error: EPERM…` then EOF. List state stayed **`running`** at +1 s and +15 s; thread `state` undefined. The run is never removed from `RUNS`. (`logs\T9-leak.txt`) | **C** for F8 (the stuck entry). The trigger was forced, not a real full disk. |
| **R2-T10** approval pending, then kill Studio (F9) | `lab` asked to write a file; OpenCode asked permission `edit`; Studio showed it in `/api/approvals` and state `waiting`. Kill -9 Studio, wait 8 s, restart. | Before: Studio and OpenCode `/permission` both listed `per_25100d…`. After restart: Studio `/api/approvals` = `[]`, thread state `idle`; OpenCode `/permission` still held the request **with the full diff**, session `busy` for 10+ s more. Only the Studio notification text remained. (`logs\T10.txt`) | **C**. The data to re-offer the approval is in OpenCode. (I rejected the request on my lab OpenCode afterwards; that call returned an error body and the session was then discarded with the lab.) |
| **R2-T11** truncated thread file (F5) | Cut one thread file (625 bytes) to 313 bytes by hand. | `GET /api/threads` dropped from 14 to 13 entries; `GET /api/threads/:id` and `POST …/chat` returned `404 no thread`; file left on disk. | **C for the effect** (a torn file makes the thread vanish with no error). **Not reproduced: the real trigger** (a crash inside `writeFileSync`), which I did not catch; the file was cut by hand. |
| **T-OC1** v2 history | See section 1.2. | v2 history/message/event empty for v1 sessions; `/sync/history` has sequenced events. | **Settled**, v2 is not usable for Studio's sessions. |
| F12 steer after idle; F13 N subscriptions; F14 back-pressure; F15 scheduler hang; F16 cognify timers; F17 log growth; F18 list cost; F19 retry double send; F21 page polling | | | **N**: not run. F17 sizes are measured on the live data folder (read only). F19 is by construction (see R2-T5, two sends are both accepted). F13 and F14 are code reads. |

What the reproduction changed in my reading:
1. F3 was too broad. A killed OpenCode fails honestly. The false `finished` needs a clean close of the event stream; a silent stream needs a watchdog. Both exist in practice (proxy, idle timeout, `/global/dispose`, #36495 closes `?directory=` streams, #39352 silent death).
2. F22 is new and affects every failure case: the user loses text they watched arrive, and it is not recoverable from Studio's own data.
3. F6's duplicate-run-number claim is refuted; the lost-update and double-run claims stand, with a worse result than I wrote (a whole reply vanished).
4. OpenCode keeps working through a Studio crash (R2-T4, R2-T10), so Studio's recovery can be built on OpenCode's own record.

## 3. Reference architecture for Studio

### 3.1 Principles

1. **Studio owns the conversation; OpenCode owns the work.** Source of truth for what the user sees, who was asked, which bot answered, and run status is Studio's log. Source of truth for what the engine did and is doing (files changed, tool outputs, is a session busy, what permission is open) is OpenCode, read through `GET /session/{id}/message`, `/session/status`, `/permission`. Studio's log may be rebuilt from OpenCode for a run; the reverse is impossible. This follows from "the interface is the harness, build only what it lacks" (lesson on file) and keeps one engine.
2. **A run is a server object.** It starts from a command and ends in a terminal state. No viewer is required for it to progress.
3. **One writer per log.** The Studio process is the only writer; all handlers go through one in-process function per thread (a queue), never through `getThread/saveThread` copies.
4. **Replay, not buffer.** Every screen state is a fold of numbered events from the log. Reconnect is "events after N".
5. **Unknown outcomes become explicit states** (`interrupted`, `lost`), never `finished`.

### 3.2 Data model (files, no new dependency)

```
data/
  threads/<tid>/events.jsonl     append-only, one JSON event per line, seq starts at 1 per thread
  threads/<tid>/snapshot.json    cache: messages, runs, title, state, last_seq. Rebuildable. Written atomically.
  main/events.jsonl              main-chat log (see 3.6)
  runs/<rid>.json                run record (small, atomic): state, bot, thread, oc_session, started, ended, last_seq, error
  approvals/<aid>.json           open approvals mirror (so a restart can re-offer them)
  index.json                     thread list projection (id, title, bot, state, updated, last_seq, one-line result)
```

Event line (one per line, written with a single `appendFile` call, `\n` terminated):

```json
{"seq":57,"ts":"2026-12-07T14:34:29.1Z","thread":"t1","run":"r9","type":"tool.end","data":{...},"oc":{"msg":"msg_..","part":"prt_..","evt":"evt_.."}}
```

Event types (superset of today's events, so the UI RunModel keeps working): `user.message`, `run.queued`, `run.started`, `run.state`, `text.delta` (batched, see below), `text.final`, `tool.start`, `tool.end`, `file.change`, `approval.requested`, `approval.resolved`, `steer`, `usage`, `plan.update`, `error`, `run.ended`, `reply.posted`, `recovered`.

Rules:
- **Delta batching:** write `text.delta` to the log at most every 100 to 250 ms or 512 bytes, with the joined text; the live SSE may send finer chunks that carry the same `seq` of the batch they belong to. The log stays small and replay is cheap.
- **Torn line tolerance:** on read, discard a final line that does not parse; on write, if the file does not end in `\n`, write `\n` first. Never rewrite a log in place.
- **Atomic snapshots and run records:** write to `file.tmp`, `fsync`, rename.
- **Oversized values** (tool output over 4 KB) go to `threads/<tid>/blobs/<sha>.txt`, the event holds the hash (same idea as Studio's artifacts, `server.js:149`).
- **Rotation:** diagnostics logs (`opencode-events`, `memory-log`, `ollama-log`) rotate by size (for example 5 MB, keep 3) and move off the sync path (a write stream).

Storage choice, **Rec**: JSONL + atomic snapshots. It matches Claude Code's proven shape, needs no dependency, is greppable, and the single-writer rule removes the concurrent-write corruption seen in Claude Code #20992. If thread count passes a few thousand or search gets slow, move the index to SQLite (the Node built-in `node:sqlite` exists only in recent Node releases; **not checked** against this machine's Node version).

### 3.3 Run lifecycle

States: `queued`, `starting`, `running`, `waiting` (approval or question), `stopping`, and terminal `finished`, `failed`, `stopped`, `interrupted`.

| From | Event | To | Notes |
|---|---|---|---|
| (none) | send accepted | `queued` | Only one active run per thread; a second send while active is a **steer** (409 today) or queued as the next run (Rec: queue, show it) |
| `queued` | slot free (max N parallel, Rec N=3) | `starting` | slot count protects the one GPU |
| `starting` | OC session ensured, prompt accepted by OC | `running` | recall happens here with a hard 15 s budget and abort signal; failing recall is a logged warning, not a stall |
| `running` | permission or question asked | `waiting` | the wait is an event, not an `await` inside the reader |
| `waiting` | decision or timeout/reject | `running` | |
| `running`, `waiting` | user Stop | `stopping` then `stopped` | `stopping` ends when OC reports idle or after 10 s (then mark `stopped` and flag the OC session "unsettled", per t3code PR 14744) |
| `running` | OC idle with no error | `finished` | |
| any live | OC error or Studio error | `failed` | |
| any live | Studio restarted, OC session not busy, no terminal evidence | `interrupted` | reason recorded: `studio-restart`, `engine-stream-lost`, `engine-down` |
| `interrupted` | user "Continue" | new `queued` run on the same session | |

A run record always has `last_event_at`. A **watchdog** (every 5 s) marks a `running` run `interrupted` if both hold: no OC event for 60 s AND `GET /session/status` says idle or the call fails. OC events are only a wake-up hint; the status call decides. This is the fix for silent stream death (#39352).

Terminal states are written exactly once, by one function, which also emits `run.ended`, removes the run from the live table, and posts `reply.posted` (3.6). Every path (including thrown errors) goes through a `finally`.

### 3.4 Reconnect protocol

Commands (never streams):
- `POST /api/threads/:tid/runs` with header `Idempotency-Key: <uuid>` and body `{message, bot?}`. Returns `202 {run, seq}` at once. Same key returns the same run. (Replaces streaming `POST .../chat`; keep the old route as a thin shim for old clients and tests.)
- `POST /api/runs/:rid/stop`, `POST /api/approvals/:aid`, `POST /api/runs/:rid/steer`.

Reads:
- `GET /api/threads/:tid/events?after=N` as `text/event-stream`:
  - each frame has `id: <seq>`, so the browser's own `Last-Event-ID` works with the native `EventSource`;
  - `after` in the URL wins over the header (for `fetch`-based clients);
  - the server first replays events with `seq > N` from the log, then switches to live with no gap by taking the log's last seq under the same lock, then sending live events strictly after it;
  - `retry: 2000`, and a comment `: hb` every 15 s;
  - if `N` is older than the oldest retained event (after compaction) the server sends `event: reset` with the current snapshot and `last_seq`, and the client replaces its state;
  - write with `res.write` return value respected; if the buffer stays full for 5 s, drop that subscriber (it will reconnect with `after`), never the run.
- `GET /api/threads/:tid` returns the snapshot with `last_seq` (the page draws it, then opens events with `after=last_seq`; this is the exact meeting point LibreChat got wrong).
- `GET /api/events?after=N`: the global stream (thread list changes, run states, approvals) with the same rules, so the 3 s and 5 s polling loops (`app.js:664-666`) go away.

Client rules: keep `last_seq` per open thread; ignore any event with `seq <= last_seq`; apply in order; on `error`/close, back off 0.5 s, 1 s, 2 s up to 10 s, with jitter; reconnect also on `visibilitychange` to visible and on `online`; if no frame (event or heartbeat) for 30 s, close and reconnect (the client-side watchdog); a draft in the composer is kept in `localStorage` per thread; an unsent message shows "Not sent. Retry" with the same idempotency key.

### 3.5 Restart recovery (boot sequence)

1. Open the logs, truncate any torn last line, rebuild any snapshot older than its log.
2. Read `runs/*.json` whose state is non-terminal. For each, with its OC session id:
   - `GET /session/status` and `GET /permission` from OpenCode (if OpenCode is down, mark the run `interrupted: engine-down` and retry the check on a 5 s timer; do not start new runs until OpenCode answers);
   - session **busy**: re-adopt. Reload the message list `GET /session/{id}/message`, append any parts newer than the last stored `oc.part` (dedupe by OC part id), resubscribe to OC events, state `running`;
   - session **idle**: reconcile from the message list (it may have finished while Studio was down), append the missing events, write the terminal state (`finished` if the last assistant message has `time.completed` and no error, else `interrupted`);
   - open permissions found in `/permission` for this session: recreate the approval, state `waiting`.
3. Ledger pending side jobs: a `memory-todo.json` of bots owed a cognify; re-queue.
4. Emit `recovered` events and a notification: "Studio restarted. 2 runs resumed, 1 interrupted."
5. Only then open the HTTP port.

OpenCode's session does survive Studio's death: measured in R2-T4 (the generation completed, 9,152 chars, with Studio dead) and R2-T10 (the permission request and busy session were still there after Studio was killed). The only reason runs die with the viewer today is that Studio calls `abort` when its own signal fires (F1). Open point: in R2-T10 the session stayed `busy` waiting for the permission; whether OpenCode times such a request out by itself was not observed.

### 3.6 Main chat and bot threads: staying consistent

User model: one main conversation, the harness routes to a bot, the bot answers inline with a short result and a link; the thread holds the full work.

- **Thread log = full truth for that run.** The bot's work and reply live only there.
- **Main log = pointers.** Main chat has its own `main/events.jsonl` with `user.message`, `route.decided {bot, thread, run, why}`, and `reply.posted {run, thread, text_short, state}`. `text_short` is derived by Studio from the thread's final assistant text when the run reaches a terminal state, not written by the bot, and keyed by `run` so it is posted at most once (idempotent).
- **Projection, not duplication.** The main chat view renders `reply.posted` as a card whose body is read from the thread snapshot, with the status chip live from the global stream. If the main log is lost it can be rebuilt by folding thread logs (each `user.message` has `origin: main`).
- **Failure ordering:** a thread can exist with a run and no `reply.posted` (crash between the two). Boot recovery scans runs with a terminal state and no `reply.posted`, and posts it. A `reply.posted` can never exist without a terminal run, because it is written after.
- **Routing decision is an event** (`route.decided`), so reload shows the same bot, and "wrong bot, redirect" is a new event, not an edit.
- **Needs-you** (approval or question in a thread) appears in the main chat as one `needs.you` item derived from the open approvals table, not copied text, so it disappears when the approval resolves from any tab.

### 3.7 Parallel runs, back-pressure, offline

- Run slots: global max 3 live runs (config), per-bot max 1; the rest are `queued` with a visible reason ("waiting for a free slot, 1 ahead"). Rationale: one model server; also bounds OpenCode subscriptions.
- **One** OpenCode subscription for the whole Studio: `GET /global/event` (it keeps going when `/event?directory=` streams are closed by config changes, #36495), demuxed by `sessionID` in Studio, with its own reconnect and a watchdog (no frame in 45 s means resubscribe and run a `GET /session/status` reconcile for every live run). This removes F13.
- Per-subscriber queue cap (for example 1000 events or 2 MB); over the cap, drop the subscriber, not the run.
- Reads of thread lists come from `index.json` in memory, not from parsing every file (F18).
- Offline UI: a persistent banner "Reconnecting..." with the time since the last frame; composer stays enabled, sends queue locally; `Engine down` and `Memory down` are separate, plain-language states drawn from `/api/health`; a run started while OpenCode is down is refused with the existing no-silent-fallback message, not queued.
- Cognee down: recall is skipped with a visible "memory unavailable, answering without it" notice on that run (an event), remember goes to the flat list and to `memory-todo.json`.

### 3.8 Source-of-truth table

| Thing | Truth | Reason |
|---|---|---|
| Thread list, titles, bot, run state shown to the user | Studio log + index | UI contract, survives engine swap |
| What the user typed and when | Studio log | |
| Routing decisions, main chat cards | Studio main log | |
| Tool calls, outputs, diffs of a run | OpenCode message store, copied into the Studio log with OC part ids | engine did the work; copy lets Studio replay when OC is down |
| Is a session busy right now | OpenCode `/session/status` | only the engine knows |
| Open permission requests | OpenCode `/permission`, mirrored in `approvals/` | restart re-offers them |
| Files on disk | the filesystem | never inferred from logs |
| Memory facts | Cognee (flat file is a labelled fallback) | |

## 4. Failure-mode table

| # | Failure | Effect today | Design that prevents it | Test that proves it |
|---|---|---|---|---|
| 1 | Browser tab closed or reloaded mid-run | Run aborted, no reply (F1, measured) | Run owned by server; events log; viewer optional | T1 |
| 2 | Network drops 10 s then returns | Same as 1 (stream closes) | `EventSource` with `Last-Event-ID`, replay after N, heartbeat | T2 |
| 3 | Reconnect duplicates or skips text | Not possible today (no reconnect). LibreChat hit it | seq on every event, client ignores `seq <= last`, snapshot and tail meet at `last_seq` | T3 |
| 4 | Studio killed mid-run | Run state stays `finished` or old value; user message unanswered; OC may keep running unseen (F4) | boot recovery: re-adopt or reconcile from OC, else `interrupted` | T4 |
| 5 | Studio killed mid file write | Truncated thread JSON; thread vanishes (F5) | append-only log, atomic snapshot, torn line tolerated | T5 |
| 6 | OpenCode killed mid-run | **Measured (R2-T2): run ends `failed: "terminated"`, partial text lost (F22).** My first reading ("shown finished") was wrong for a hard kill | keep partial text in the log; `interrupted: engine-down`; auto-retry on OC return | T6 |
| 6b | OpenCode event stream closes cleanly mid-run | **Measured (R2-T3a): `finished` with a partial reply while OpenCode is still busy** | watchdog + `/session/status` decides the end, never stream EOF | T6b (R2-T3a script) |
| 7 | OpenCode stream dies silently | **Measured (R2-T3b): run `running` for 90 s+, OpenCode already done, nothing saved** | 45 s no-frame watchdog, resubscribe, reconcile | T7 |
| 7b | Browser closed mid-reply | **Measured (R2-T1): run `stopped`, partial text only in OpenCode** | server-owned run, text batches in the log | T1 |
| 8 | OpenCode restarted (config patch) | `?directory=` stream closed (#36495), run hangs | use `/global/event`, reconcile on reconnect | T8 |
| 9 | Two tabs open the same thread | Second tab sees nothing live; two sends cause double run (F6) | both tabs subscribe to the same log; one active run per thread; second send queues or steers | T9 |
| 10 | Double click on Send or retry | Two runs (F19) | `Idempotency-Key` | T10 |
| 11 | Thread edited or deleted during a run | Lost update; zombie file (F6, F7) | single writer per thread; delete aborts the run and deletes the OC session; edit goes through the same queue | T11 |
| 12 | Approval pending, Studio restarts | Approval forgotten; OC waits forever (F9) | mirror in `approvals/`, re-offer from `/permission` on boot; timeout is a state | T12 |
| 13 | Approval pending, tab closed | Approval card is reachable via `/api/approvals` but the reader is blocked (F9) | wait is an event; reader never blocks | T13 |
| 14 | Cognee up but wedged | Run stalls up to 120 s, Stop ignored (F10) | 15 s recall budget, abort signal, event "memory skipped" | T14 |
| 15 | Cognee down | Falls back to flat list (works); indexing owed is lost on restart (F16) | `memory-todo.json` | T15 |
| 16 | Ollama or model server hung | Run waits; `suggest` can hold a finished run open (F11) | per-run idle watchdog; suggestions off the critical path with 8 s cap | T16 |
| 17 | Slow or stalled browser | Server buffers unbounded (F14) | respect `write` return, per-subscriber cap, drop subscriber | T17 |
| 18 | Five parallel runs | 5 firehoses; blocked reader; GPU contention (F13) | slots, one global subscription | T18 |
| 19 | Disk full | Throw outside `try`, run stuck in memory (F8) | `finally` closes every run; append failure becomes a visible `failed: storage` and refuses new runs | T19 |
| 20 | Long idle then laptop sleep/wake | Stale UI until poll (F21) | `visibilitychange`/`online` reconnect; heartbeat | T20 |
| 21 | Scheduled run hangs | All schedules blocked (F15) | per-run timeout and slot rules shared with interactive runs | T21 |
| 22 | OC leaves message "in flight" after crash (#17680) | spinner forever | reconcile at boot from `time.completed`; Studio shows its own run state, not OC's | T22 |
| 23 | Log grows without bound | 0.7 MB of diagnostics today (F17) | rotation, off the sync path | T23 |

## 5. Stability test plan (chaos style)

Scope: the system, not the model. Use a scripted fake model where possible (a tiny Ollama-compatible stub that emits N tokens at a fixed rate and can be told to pause, tool-call, or fail), so results are deterministic and fast; one pass uses the real `habaneropowder-64k` to check the glue. Run against a **scratch copy** of Studio (`STUDIO_DATA`, `STUDIO_PORT`, and a second OpenCode on another port), never the live 4321/4400. The live services are read-only for this programme.

Harness: Node test runner plus Playwright (already in `studio\.browsers`). Helpers: `killProcess(name)`, `startProcess`, `blockPort(port)` (a TCP proxy that can pause, drop, or delay), `readLog(tid)`, `assertContiguous(seqs)`.

Invariants checked after every scenario (the oracle):
- I1 seq values of a thread are 1..n with no gap and no repeat in the log.
- I2 what the page shows equals the fold of the log (compare rendered text to `snapshot.json`).
- I3 no run is left in a non-terminal state when no process owns it.
- I4 no thread file fails to parse; `index.json` matches the files.
- I5 the number of user messages equals the number of runs started (no double send).
- I6 the user never sees `finished` for a run whose last event is not `run.ended`.

| ID | Scenario (steps) | Pass when |
|---|---|---|
| T1 | Start a 30 s run (stub). At 5 s, reload the page. | Page re-attaches, shows text so far, continues; run ends `finished`; I1, I2 |
| T2 | At 5 s block the browser-to-Studio proxy for 10 s, then restore. Repeat with a 120 s outage. | After restore, text continues with no repeat and no gap; banner showed Reconnecting; I1, I2 |
| T3 | Open the SSE with `after=0`, read 20 events, drop, reconnect with `Last-Event-ID: 20`, compare with a full replay. Also reconnect at every event boundary of a 200-event run. | Concatenation equals the full log; zero duplicates |
| T4 | At 5 s kill -9 Studio. Restart it. | Within 10 s the run is `running` again (re-adopted, OC session busy) or `finished`/`interrupted` with the right reason; the page re-attaches; I3 |
| T5 | Kill -9 Studio at random moments during 200 runs (fault injection every 50 ms to 2 s). Also truncate the last byte of a log by hand. | Every thread loads; at most the last partial event is lost; I4 |
| T6 | Kill the scratch OpenCode mid-run. Wait 10 s. Restart it. | Run shows `interrupted: engine-down` within 15 s (never `finished`); after OC returns, "Continue" works; I6 |
| T7 | Put a TCP proxy between Studio and OpenCode `/global/event` that accepts the connection and then goes silent. | Studio resubscribes within 45 s and the run completes through reconcile; I6 |
| T8 | During a run, `PATCH /config` on the scratch OpenCode. | Run completes; no hang |
| T9 | Two Playwright pages on one thread. Send from page A. | Page B shows the same live text; B's send is queued or steers; one run at a time; I5 |
| T10 | POST the same `Idempotency-Key` 5 times in parallel. | One run; same run id returned each time |
| T11 | During a run: rename the thread, change its model, then delete it. | No zombie file; run aborted; OC session deleted; no throw in logs |
| T12 | Request an approval (stub tool needing permission). Kill Studio. Restart. | Approval card is shown again; deciding it unblocks the OC session |
| T13 | Request an approval, close the tab, approve from a second tab after 2 min. | Run continues; no timeout events before the limit |
| T14 | Point Studio at a Cognee stub that accepts `/health` but never answers search. | Run starts within 16 s; "memory skipped" event; Stop works during recall |
| T15 | Stop Cognee. Run, remember a fact, restart Studio, start Cognee. | Fact is indexed after Cognee returns (todo drained); every run during the outage shows the notice |
| T16 | Stub the model to hang forever after the first token. | Idle watchdog marks the run `failed: model-idle` after the configured time; Stop works |
| T17 | A client that opens the SSE and never reads. Run 60 s of output. | Studio memory stays flat (under a set bound); subscriber dropped; run unaffected |
| T18 | Start 6 runs at once. | 3 run, 3 `queued` with reasons; all finish; one OC subscription (count sockets); I1 for each |
| T19 | Fill the data volume (a small RAM disk or a quota) mid-run. | Run ends `failed: storage`; no stuck `running`; recovery after space is freed |
| T20 | Put the machine to sleep (or suspend the browser tab via CDP) for 2 min mid-run, wake. | Page catches up within 3 s of wake; I2 |
| T21 | A scheduled job whose run hangs; a second job due. | The second runs on time; the first times out with a notification |
| T22 | Make OC leave an assistant message without `time.completed` (kill OC at a chosen part). Restart OC and Studio. | Studio shows `interrupted`, no spinner; I3 |
| T23 | 10,000 runs of the stub. | Diagnostics logs stay under the cap; list endpoint stays under 50 ms |
| T-OC1 | **Done** (section 1.2, 2.1): v2 history is empty for v1 sessions; use `GET /session/{id}/message` and `POST /sync/history` instead. | Settled |
| T-OC2 | **Done** (R2-T4): work completes with no listener. | Settled |

Status of this plan after the lab run: T1, T4 (partly), T6, T9, T10, T11 were run in their **current-behaviour** form (they fail today, evidence in 2.1). They become regression tests that must pass after the fix, using the same scripts in `R2-evidence\lab-scripts\`. T2, T3 (reconnect with `Last-Event-ID`), T5, T7, T8, T12 to T23 need the new endpoints or were not run.

Soak: 8-hour run with a stub that starts a run every 30 s, kills Studio every 7 min, drops the network every 11 min, and kills OpenCode every 29 min; end state must satisfy I1 to I6 for every thread. This is a gate for "stable", not a one-time check.

Each test writes its evidence (log excerpts, screenshots of the banner and the recovered page, seq audit) under a per-run folder, so a pass can be reviewed without rerunning.

## 6. Implementation order (Rec, smallest first, each shippable)

1. Detach the run from the response (stop calling `ac.abort()` on `res.close`; add `GET /api/threads/:id/events`), add seq numbers and the log. Fixes F1, F2. Test T1 to T3.
2. `finally`-closed terminal state, per-thread queue, atomic writes. Fixes F5 to F8, F19. T5, T10, T11, T19.
3. Watchdog and `/session/status` reconcile; boot recovery. Fixes F3, F4. T4, T6, T7, T22.
4. Approvals as events, mirror, boot re-offer. Fixes F9. T12, T13.
5. One global OC subscription, slots, back-pressure. Fixes F13, F14. T9, T17, T18.
6. Recall budget, suggest off the critical path, scheduler timeouts, memory todo. Fixes F10, F11, F15, F16. T14 to T16, T21.
7. Rotation and index. F17, F18.

## 7. The line

| Capability | Verdict | Reason and evidence |
|---|---|---|
| Runs that survive tab close and reload | PROVIDE | Server-owned run plus replay; LibreChat does it in open source, AI SDK has a reference library. No model needed. |
| Resumable streams with no gap or repeat | PROVIDE | SSE `id` and `Last-Event-ID` are in the HTML standard; the failure cases are documented (LibreChat PR 12225). |
| Recovery after a Studio restart | PROVIDE | Measured: OpenCode finishes a run with Studio dead (R2-T4) and keeps open permission requests (R2-T10); `/session/status`, `/permission`, `/session/{id}/message` and `/sync/history` exist. LibreChat's docs state its own streams do not survive a server stop; Studio can go further because the engine is a separate process. |
| Recovery after an OpenCode restart | PROVIDE-LITE | Studio can mark `interrupted` and offer Continue on the same OC session. In-flight tool calls inside OpenCode are not resumable by us (OpenCode #17680 shows the engine itself leaves them orphaned). |
| Parallel runs with queueing and back-pressure | PROVIDE | Plain Node code plus slots; the one real limit is the single model server, a hardware limit and not a lock. |
| Approvals that survive reload and restart | PROVIDE | OpenCode lists open permissions (`GET /permission`, measured `[]`). |
| Cross-device or multi-user live sync | PROVIDE-LITE | Same log and stream works for several tabs on one host. Multi-host fan-out (Redis, like LibreChat's replica mode) is not needed for one machine. |
| Event log durability | PROVIDE | JSONL + atomic snapshot. Claude Code's failure reports show the traps (torn lines, concurrent writers) and each has a known guard. |
| Exact byte-for-byte resume of a model's token stream after the model server dies | FRONTIER-LOCKED in the narrow sense | No local or hosted engine we use resumes a half-finished generation from a cut connection; what is possible is to keep the text so far and start a new turn. Evidence: none of the cited products does it either; they replay what was produced. Weak lock: it is an engine property, not a frontier-model one. |
| Server-side (cloud) background agents when the desktop is off | FRONTIER-LOCKED (infrastructure) | Needs an always-on host. With habanero on Dec 22 to 31 this becomes PROVIDE for one user. |

## 8. Skills we are missing

| Skill | Purpose | What it would check |
|---|---|---|
| `studio-chaos-run` | Execute the T-list against a scratch Studio and scratch OpenCode, with the fake model and the fault proxy | Starts scratch services on spare ports, injects each fault, evaluates I1 to I6, writes an evidence folder, refuses to touch 4321/4400 |
| `event-log-audit` | Prove a thread log is sound | seq contiguity, torn last line, snapshot equals fold, every run has one terminal event, every `reply.posted` has a terminal run |
| `restart-recovery-check` | Kill and restart Studio at chosen points and assert recovery | the boot sequence in 3.5 for each run state; no run left non-terminal; approvals re-offered |
| `sse-reconnect-probe` | Black-box test of any SSE endpoint | `id:` present, `Last-Event-ID` honoured, `after` honoured, heartbeat cadence, duplicate and gap detection across forced drops |
| `opencode-engine-probe` | Read-only fact-finding on an OpenCode server | version, OpenAPI diff against last known, `/session/status`, `/permission`, v1 vs v2 history coverage (T-OC1), a canary list of known issue behaviours |
| `ui-resilience-run` | Playwright pack for reload, two tabs, offline, sleep | what the page shows against the log; banner states; draft kept; no duplicate text |
| `run-state-oracle` | One definition of the state machine used by tests and code | allowed transitions in 3.3; flags any state shown that the log does not support |

## 9. Not verified, and risks

- Reproduced in the lab (section 2.1): F1, F2, F3 (clean close and silence), F4, F5 (effect only), F6 (lost update, double run), F7, F8, F9 (restart part), F10, F20, F22. Refuted: "a killed OpenCode shows as finished" and the duplicate run number. **Not run:** F11 (hung Ollama), F12 (steer after idle), F13 (parallel subscriptions), F14 (slow client), F15 (scheduler), F16 (cognify timers), F17/F18 (scale), F21 (page-level reconnect and polling, no Playwright pass), the approval-blocks-the-reader part of F9, a real disk-full, a real crash inside a file write, any real OpenCode idle-timeout.
- The lab used the 9B stand-in and Studio's code as copied at 14:36 CST; the live Studio may have been edited since. Test client closes the HTTP stream with `AbortController`; a real browser reload also closes it, but I did not drive a browser.
- Open WebUI points rely on the issue authors' reading of the code (issue 33277 names the server and client behaviour for v0.12.3/0.12.4); I did not open the Open WebUI source tree. Whether OpenCode issues cited in 1.2 are fixed in 1.19.6 is not checked, though R2-T3a and T3b show the Studio side of the problem is real regardless.
- Codex: crate and file naming are from the open-source `recorder.rs` at main; the dated directory layout (`YYYY/MM/DD`) is from community write-ups.
- Node version is 20.18.0 (measured); `node:sqlite` is not available in Node 20, so JSONL is the right default here.
- Line numbers refer to the working tree at `mac-studio-split` as read on 2026-12-07.
- The lab servers, proxy, stub and scratch folder were stopped and deleted at the end (section 10).

## 10. Cleanup and evidence kept

- Stopped at 15:12 CST: private Studio (4391), private OpenCode (4491), fault proxy (4492), Cognee stub (4498). Port check afterwards: none of the four listening.
- Deleted: the lab folder in the session scratch (the `node_modules` junction was removed first, so the real `studio\node_modules` is intact: checked).
- Checked afterwards: live OpenCode `GET /global/health` returned healthy 1.19.6, live Studio `GET /api/health` returned 200, live OpenCode process still running. The live services received only GET requests during the probing in sections 1.2 and 0 (first pass); the second pass sent them nothing.
- Kept, inside this report's own folder: `notes\research\R2-evidence\lab-scripts\` (the test scripts and fault tools: `lab.js`, `t1.js`, `t1c.js`, `t2.js`, `t3.js`, `t4.js`, `t5.js`, `t8.js`, `t10.js`, `proxy.js`, `cognee-stub.js`) and `notes\research\R2-evidence\logs\` (raw output of each run). The scripts hard-code the lab ports 4391/4491/4492/4498 and a lab-relative data folder, so they cannot reach the live services by accident; the lab's start scripts were not kept.
