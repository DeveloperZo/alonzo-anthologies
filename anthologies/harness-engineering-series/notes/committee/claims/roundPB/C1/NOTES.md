# C1 evidence auditor, round PB (readings 2026-12-09 02:18 to 02:24 CST)

Live Studio 4321: process 99372, start 02:04:11 at the start and at the end of my work. No restart during the check.
Write tests ran on a private copy (port 4399, own data/bots/secrets folders under the scratch dir). It was stopped and deleted afterwards; the one junction I made was removed with rmdir first.
The Studio key was never printed or saved.

## B1
Code: bots-api.js clean(): new bots get provider 'habanero', model must match ^habaneropowder, engine 'opencode' unless settings.allowDirectEngine. engines/opencode.js lines 6, 36-41: a bot with a provider is pinned, and the run is refused unless OpenCode's habanero provider baseURL equals settings.habaneroUrl (http://100.99.221.23:8081/v1). server.js 334 and 407: pinned bots skip the Ollama reply chips and Cognee.
Data: 81 repo-summariser usage rows, all model habaneropowder; ollama-log rows for them have engine=opencode. I could not read habanero or OpenCode provider config without auth, so the 8081 hop is shown by code only.
Weak spot: the model check is a prefix match, so "habaneropowder/../openai/gpt" was saved (B6-responses.txt). It still runs on the habanero provider.

## B2 (private copy, t3.js)
POST /api/bots/<id>/try made zz-try-<id> with the unsaved edit; the real bot file kept the old text; GET /api/bots and /overview showed 0 zz- ids; DELETE removed the scratch file.

## B3
Live now: 135 threads, 121 tagged in data/test-threads.json, 122 flagged test by the overview rule, 13 real. 101 tags are dated 06:xx Z (the original tagging); 20 more were added later (15 at 07Z, 5 at 08Z). So 101 of 111 was a snapshot near 00:54 local. As a present-tense statement it no longer matches. "Nothing deleted": every runs.jsonl row for a non-zz-try bot has a thread file; the 58 missing ones are all zz-try-* scratch threads that the API drops on purpose.

## B5 (live-out.txt)
API vs recomputed from data/threads usage rows: threads, today tokens and 7-day failed counts match for all 5 bots, with and without tests. Builder: 8 real threads, 3 failed in 7 days, 61,252 tokens (all dated 2026-12-07). The API 7-day sum is 61,252.

## B8
git diff --stat 3a6a3b8 -- bots is empty; git status for bots/ is clean. Working-tree blob hashes equal the 3a6a3b8 tree for all 5 files (builder 7d12fc4, habanero d7b371e, opencode-builder 733ba8d, qa-smoke-mlaa3 4003d66, scribe 42f991d). Exactly 5 files, no extras. Live /api/bots ids are the same 5.

## B9
qa/bots-clean.js: dry run unless --yes; kill list is ids starting test-/zz- plus ids named on the command line; refuses if the total is more than 3 (the cap is on the total, not on named ids alone). It also removes data/bot-history/<id>.json for ids it deletes. Commit 3a6a3b8 holds the 5 files (qa-smoke-mlaa3 is new in that commit, so it was never in git before, matching "rewritten"). Bot DELETE in the API only unlinks the bot file. 135 thread files present; no run of a real bot lacks its thread.

## B10
evidence/overnight/bots/*t-result.json: 30 runs of qa/bots-tasks.js. T1 is 3 actions every time, 26.5 to 48.9 s overall; the last 6 runs in time order (h2, i1, j2, k1, m1, final) are 29.8, 42.0, 34.3, 32.6, 32.2, 34.9 s. T3 is 1 action, tools 3 to 4, confirmed by a GET after the click. T2 is 0 actions: "Most: Builder 61k". Live now: today tokens are 0 for every real bot, so the band falls back to 7 days; recomputed 7-day: builder 61,252, scribe 50,740, opencode-builder 47,571.

## B11 / B12
B11: create with tools [read_file, bash] returned 400 "unknown tool: bash", no file written. Update with bash also 400.
B12: live data/backup has 6 timestamped dirs and log.jsonl (3 save + 3 delete lines for repo-summariser). Private copy: real-c1 save and delete each wrote a dir; the first holds the original text, the second the pre-delete text; log has both lines. Backups are skipped for ids starting test- or zz-, and for create (nothing to copy).
