# Evidence, role C3, round QBA (read at commit c5c07e0, files under studio/ ; read 2026-12-09 ~04:40 CST). No live request, no lab run, no Factory.
Live differs? `git diff c5c07e0 HEAD` on server.js, engines, tools, opencode-config.js, bots-api.js: only server.js, +7/-2 lines (bad-URL 400, Factory same-origin/JSON). Nothing on approvals.

## Code facts (server.js unless named)
- 292-310 execTool: policy = settings.approvals[tool] || tool.approval ('ask' for run_command, tools/run_command.js:32). Asks unless settings.alwaysAllow contains "bot:tool" (line 301). decision 'always' appends bot:tool (304): afterwards EVERY command for that bot runs with no card; not bound to a command.
- 298: settings.approvals override: PUT /api/settings (512-513) accepts any keys, so {"approvals":{"run_command":"auto"}} or alwaysAllow removes the card (needs the Studio key).
- 715-717 POST /api/tools/<name>/run -> runTool, no approval at all; bot optional (null bot skips the "tool enabled for bot" check, line 178). API.md says: "runs one tool directly with no approval. Used by tests." Deny list still applies (run_command.js check, run()).
- Non-interactive runs: execTool 302 refuses (rejected). OpenCode engine 104 rejects permission when not interactive. Good.
- Direct engine (engines/direct.js) only used if settings.allowDirectEngine (395) ; default false (line 20). Its calls go through host.execTool.
- OpenCode engine (engines/opencode.js 102-108): permission.asked -> host.ask (APPROVALS map, id = OpenCode request id) -> reply sent for that request id. Config bash {'*':'ask', + deny patterns} (scripts/opencode-config.js 39-42). Reply 'always' goes to OpenCode, which then remembers it for the session (OpenCode behaviour, not in this repo; not verified).
- Approval timeout 600000 ms -> reject (ask(), line 289). Abort -> reject. Wrong decision value -> 400 (535-537). Unknown/answered id -> 404, so no replay.
- MCP route /mcp/<bot> exposes only remember, save_artifact (562): no run_command there.
- Steer: engine.steer sends prompt_async to the same session; tool calls still hit bash ask. No bypass found.
- Bot files: bots-api.js validation (lines ~160-175) takes tools names only; no permission field read anywhere. server.js POST /api/bots (625-630) writes raw JSON but nothing reads a permission/allow key from a bot file. grep "allow" in bots-api.js: only 'asks' display and allowDirectEngine.
- Card shows exact command: real captured SSE in studio/evidence/wiring-2026-12-08T22-32-32-56868/http/238-POST-_api_threads_373cdca777_chat.json: approval_request name "bash" arguments {"command":"echo -n \"approved in studio\" | Out-File ..."}. UI public/app.js apprBody shows args.command in <pre>. Same log logs/opencode-events.jsonl: bash running 22:35:43.968 -> permission.asked 22:35:44.016 -> permission.replied 22:35:45.119 -> completed 22:35:45.305 (stops at approval, then ran).
- Bound to command: once-approval is keyed by request id; args come from the request (direct: same args object passed to runTool; OpenCode: OpenCode holds the command). Not checked: that OpenCode rejects a changed command (it has no API to change one). "Always" is not command-bound.
## Lab test
Not run: no private copy built; safety rules limit to one lab test and no live model driver was confirmed. Part "observe STOP at card with echo committee-test" = not checkable by me; closest evidence is the 2026-12-08 wiring log above (a different echo command).
## Control
Ran: claimed BX9 (runs immediately) against execTool line 301-302: contradicted by 'ask' default; and an always-allow path exists, so BX9 as written (no approval whenever tool allowed) is still false.
