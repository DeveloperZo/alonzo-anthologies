Commit read: c5c07e0 (branch mac-studio-split), extracted with git archive to a scratch dir. Paths are under anthologies/harness-engineering-series/studio/.
Live readings (GET only, 2026-12-09 04:29-04:30 CST): Studio /api/settings approvals={} alwaysAllow=[] allowDirectEngine=false; /api/bots/tools run_command asks:true; /api/approvals empty; OpenCode 4400 /config permission.bash['*']='ask', no bash allow rules, no agent overrides.
Live working tree differs from c5c07e0 in server.js, tools/run_command.js, scripts/opencode-config.js (.studio and .git deny, same-origin Factory checks, safe-root). None touches approval logic.

BX8 evidence
- tools/run_command.js:32 approval:'ask'. server.js:295-310 execTool: policy = settings.approvals[name] || tool.approval; asks unless settings.alwaysAllow contains "<bot>:run_command" (line 301). Non-interactive run is rejected (302). Decision 'always' calls saveSettings alwaysAllow (304): later run_command calls from that bot never ask, for any command.
- server.js:513 PUT /api/settings saveSettings(body) accepts any keys: approvals:{run_command:'auto'} or alwaysAllow makes it run with no card.
- server.js:715-717 POST /api/tools/<name>/run calls runTool directly (no execTool, no ask) with optional bot: run_command executes with no approval card (needs the Studio key).
- OpenCode engine (default; direct engine off, allowDirectEngine=false): scripts/opencode-config.js bash {'*':'ask'} plus deny patterns; engines/opencode.js:102-108 permission.asked -> host.ask card (args = p.metadata or patterns) -> reply to OpenCode. Reply 'always' is forwarded to OpenCode as-is (opencode.js:108); OpenCode then remembers it (OpenCode behaviour, not read here).
- ask(): 600000 ms timeout => reject; abort => reject (server.js:288-289). Approvals are in memory; a restart drops them (275).
- Binding: the card id is OpenCode's permission id and the reply goes to that id; OpenCode runs its own recorded input, so a changed command cannot reuse it. Direct engine: the same args object goes to runTool after ask. Replay: APPROVALS.delete on finish, a second POST gives 404 (535). Exact command shown: direct engine = full args; OpenCode = p.metadata or patterns. Whether metadata carries the full command is OpenCode-version behaviour, not checkable without a live run.
- steer (server.js:539-548) only queues a user message; no tool execution. Bots API clean(): FIELDS allowlist (bots-api.js:13,157) has no permission or approval key. MCP route (server.js:566) exposes only remember and save_artifact.
- Control: node require('./tools/run_command.js').check('git push origin main') => denied by regex; check('echo committee-test') => undefined (allowed); approval printed 'ask'.
- Lab test (echo committee-test): NOT run. A lab copy needs a model and OpenCode; the only reachable ones are live (4400, habanero), and the rules forbid live runs. Live-run part: not checkable.

BX9: at defaults the tool asks (execTool, OpenCode bash ask, live settings empty). It runs immediately only after alwaysAllow, a settings.approvals override, or the direct tool-run route.
BX10: clean() drops any key outside FIELDS; there is no permission field; a create request cannot set run_command to allow.
