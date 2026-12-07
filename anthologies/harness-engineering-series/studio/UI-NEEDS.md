# UI-NEEDS: what the front end asks the backend for

Owner of this file: the front-end job. The backend job owns `server.js`, `engines/`, `tools/`. Each row says what the UI shows today until it lands. Nothing is faked: missing data reads "not available yet".

| # | Need | Why (job) | Shape asked for | UI today |
|---|---|---|---|---|
| 1 | Normalised run events from both engines | J1 watch a run | SSE events `run.state{state}`, `step.start{id,tool,args,ts}`, `step.end{id,result,ms}`, `plan.update{items:[{text,state}]}` (optional), `file.change{path,added,removed}`, `test.result{passed,failed}` | Steps, changes and state are derived from saved messages by `public/runmodel.js` (labelled "derived" in the Changes tab). No plan card is shown, because no engine sends a plan |
| 2 | Approvals registry | J2 across runs | `GET /api/approvals` -> `[{id, run, bot, tool, args, created}]`; existing `POST /api/approvals/<id>` keeps working; in-stream `approval_request` also registers | Approvals tab lists only approvals raised in this tab; a "not available yet" line covers other tabs and Schedule |
| 3 | Token use per run, stored | J7, run header | `usage` records saved on the thread (or `GET /api/threads/<id>/usage` summing `data/ollama-log.jsonl` by thread) | Header says "tokens: not available yet" for runs not streamed in this tab; strip shows context and tok/s after the first reply |
| 4 | Steer a running run | J3 | `POST /api/threads/<id>/steer {message}` that injects a user message before the next model round | Send is disabled while running, with a tooltip; Stop works (aborts the stream) |
| 5 | Run Undo | J6 | Server-side checkpoint at run start (git stash or file snapshot) and `POST /api/threads/<id>/undo` | Changes tab shows "Undo for a whole run: not available yet" |
| 6 | Memory recalled for a run | J9 | Which facts were injected for this run (`thread.recalled: [id]`), later from Cognee | Memory tab lists the bot's facts; "recalled for this run: not available yet" |
| 7 | Run state on the list | J5 | `GET /api/threads` items carry `state` (running, waiting, finished, failed) and `updated` | List shows "running" / "needs you" only for runs live in this tab, else time since update |
