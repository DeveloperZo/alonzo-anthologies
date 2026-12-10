# C2 adversary evidence, round roundA3g1
Times (local, CST): start 22:53; studio restarts 22:56:53 and 22:57:55 (builder edited server.js 22:54:21, layers.html 22:56:36, viewport.js 22:56:53 in the working tree); end 23:02.
Builds seen: 4016f4db (22:53-22:57), 76cb1115, 4eded98e (22:58-23:01).
Raw pulls at 22:54:07: raw-metrics.txt, raw-slots.json, raw-health.json, raw-requests.json (1740), raw-samples.json (Studio key + habanero key + history key read from the secrets folder, never printed).
Browser reads of / at 22:55 and 23:01 (build 4eded98e): headline 6.68M home, 1740 requests, Factory 5.56M, Studio 934k, unattributed 192k, Claude 629k, items 1323, total 7.31M, 198 per M. Console op returned no messages (may not record resource errors).
Meter 127.0.0.1:8099 unreachable from this PC (HTTP000), so no meter cross-check. Habanero /slots rate comparison (C7) not in my list.
Scripts: L8-test.js, L4-factory-kiro.js, raw-claude.js, N1-probe.js, L8-claude.js (prints old Nov transcripts, ignore; final sums at the end).
Reproduce commands: curl -H "x-studio-key: <key>" "http://127.0.0.1:4321/api/viewport/flows?from=1796709600&to=1796770000" (C6); curl -s http://127.0.0.1:8099/api (L6); curl -i http://127.0.0.1:4321/studio (L15); node L8-test.js <dir> (L8).
