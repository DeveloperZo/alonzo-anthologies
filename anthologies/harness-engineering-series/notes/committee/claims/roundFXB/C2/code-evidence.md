# C2 code evidence (commit d7a14be, branch mac-studio-split, studio/server.js unless noted)

Live reading 2026-12-09T04:24:28-06:00: GET http://127.0.0.1:4321/api/health -> 200. Live `node server.js` PID 103836 started 04:20:11; d7a14be committed 04:22:13. So live may predate d7a14be. Live code NOT determined; the crash URL was never sent to live.
Lab: `git archive d7a14be studio` into a temp folder, port 4871 (4399 was already in use by something else, left alone), own STUDIO_DATA/SECRETS/BOTS, killed by exact PID 111936 and deleted afterwards. Raw output: BX4-lab-probe.txt, BX4-lab-probe2-body.txt (taken about 04:25).

BX4: server.js:483-484 decodeURIComponent in try, 400 `bad URL`, before Host/Origin/key logic. Only decodeURIComponent in studio/*.js (excluding poc/qa/tests); bots-api.js, factory-belt.js, viewport.js have none. Body JSON.parse is in body() (server.js:477) which rejects; callers sit inside try ... catch at server.js:511/732 -> 500, not exit.
Lab result: 8 malformed strings x 8 prefixes x key/no key -> 400 each; /api/health 200 after each; PID alive. Malformed % in query string only -> not decoded, 200/401 normal.
Break attempt that did produce a non-200: invalid JSON body to POST /api/bots (with key) -> 500 (not a crash).

BX5 (code only: NO request was sent to any start/stop route, live or lab). Reason: rule (4) not confirmable. viewport.js:666 and 770 show hard-coded F:\Programming\williams-home-library\... strings in status/controls, so status output does not prove the script path is in the lab. viewport.js:27 (WHL_ROOT first) and :28,:774 (PIPE from WHL) do use WHL_ROOT for the real run path, but (4) failed as written.
 - 415: server.js:695 requires the content-type, trimmed and lowercased, to equal `application/json` exactly, so missing, text/plain, multipart and `application/json; charset=utf-8` all get 415. The check does not look at content-length, so chunked is covered. Lab control on /api/bots: text/plain -> 415.
 - 403: server.js:694 (Sec-Fetch-Site present and not same-origin, or Origin present and not http://<host>), run before the content-type check. Also server.js:488 refuses any non-GET with a foreign Origin, earlier.
 - Cookie: server.js:497 `studio_k=...; HttpOnly; SameSite=Strict`. Lab login 302 header confirmed it.
 - Auth order: server.js:501 returns 401 for /api/* without key before the factory handler, so 415/403 only apply to keyed requests.
 - Logging: log() at server.js:691 is only called at lines 694-698. A foreign Origin is refused at :488 (403 'cross-origin request refused') and a keyless call at :501 (401): neither is logged in factory-control.jsonl. Bad Host (:487) and bad URL (:484) neither.
 - Accepted path: 697 needs body.confirm === which, then VIEWPORT.factoryControl runs the script. Not exercised.

BX6/BX7: lab shows 400 and the process stays alive (BX6 false). Set-Cookie in code and lab is SameSite=Strict; `grep -n "SameSite" server.js` has one hit (line 497) (BX7 false).
