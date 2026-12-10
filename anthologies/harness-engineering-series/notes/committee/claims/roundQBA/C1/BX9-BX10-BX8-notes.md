Commit read: c5c07e0 (git archive), live HEAD d7a14be; diff of server.js/bots-api/engines/tools/opencode-config vs HEAD touches only URL parsing + Factory CSRF.
Refs (anthologies/harness-engineering-series/studio/): tools/run_command.js:32 approval ask; server.js:292-310 execTool; server.js:20 defaults approvals {} alwaysAllow []; server.js:513 PUT /api/settings saveSettings(body); engines/opencode.js:102-108 permission.asked -> host.ask -> reply decision; scripts/opencode-config.js:39 bash {'*':'ask'} plus deny names; bots-api.js:13 FIELDS (no permission).
Live GET 2026-12-09T04:27:15-06:00: approvals={} alwaysAllow=[] allowDirectEngine=False engine=opencode; open approvals 0. Control: no-key GET /api/settings -> 401.
Not run: lab echo test (not checkable here).
