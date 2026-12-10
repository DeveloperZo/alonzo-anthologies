C1 evidence, round BXA. Judged at c5c07e0 (branch mac-studio-split; repo HEAD now d7a14be, descendant of c5c07e0; d7a14be touches server.js only for URL 400 / Factory confirm / WHL_ROOT).
Export: git archive c5c07e0 studio -> scratch lab (no server started, no Factory POST, no Factory script).
Forbidden list (server.js:79): HERE (studio), SERIES/harness, SERIES/memory, SECRETS (%USERPROFILE%\.studio\secrets or STUDIO_SECRETS_DIR). 4 folders. Enforced by tools/_safe.js:14-23 (setFloors, fail closed), used by /api/file (server.js:~596), read_file/list_dir/write_file; botRoot=safeBotRoot (bots-api.js:133) for prompt root/OpenCode dir; safeStoredDir for thread.ocDir. OpenCode read deny: scripts/opencode-config.js:36 (listed keys printed by node: studio/*, ../harness/*, ../memory/*, secrets/*, plus *.env*).
Not on list: ~/.studio/history; STUDIO_DATA if set outside studio (default HERE/data is inside studio); notes/, evidence/ elsewhere in series; Studio bot files if STUDIO_BOTS set elsewhere.
Live GET 2026-12-09T04:22:58-06:00, default-root bot "builder" (root empty), live repo HEAD d7a14be, server `node server.js` pid 103836 started 04:20:11 (after c5c07e0 commit 04:15):
 403 studio/package.json, studio/settings.json, studio/data/threads, studio/../studio/package.json, %2F-encoded, %73tudio (encoded s), harness/package.json, memory/package.json, ..%2F..%2FUsers/awill/.studio/secrets/x
 403 body: "path is inside a forbidden folder (Studio, harness, memory or secrets)" - also for nonexistent studio/nonexistent.zz (so 403 is the rule, not a missing file)
 200 .gitignore (ordinary file served = control); 404 README.md (no such file in default root).
Tests from scratch copy: qa/bots-api-test.js 165 passed 0 failed (exit 0); qa/bots-server-test.js 26 passed 0 failed (exit 0). Raw: bots-api-test.out.txt, bots-server-test.out.txt.
run_command gap: run_command_bypass.txt - check() is text match only; wildcard, string concat and gci-lookup spellings are ALLOWED by the check (code comment says best effort; real gates are approval 'ask' and OpenCode deny). cwd = root is not checked against floors.
Private server copy not started (not needed; server test loads handler in-process on temp dirs).
Controls: allowed file 200; nonexistent forbidden-folder path 403; check() bypass strings show the check can pass what it should not.
