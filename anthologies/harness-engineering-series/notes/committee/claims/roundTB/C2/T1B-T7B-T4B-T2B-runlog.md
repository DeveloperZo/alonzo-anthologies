# C2 adversary, round TB: run log (raw readings copied from the terminal)

Private copy: `git archive HEAD` of studio into C:\Users\awill\.kiro\crew\scratch\5987e6df\labC2TB\studio, port 4538, its own data, bots, secrets and memory dirs, fake Factory root C:\sl (a short path; WHL via settings.whlDir). No junctions were made. Private Studio ran from 03:52 to about 04:16 CST. Live readings were GET only, with the cookie studio_k read from the key file and never printed. Factory was never started. Live Start and Stop were never pressed. A valid confirm was sent only to the private copy, and it ran stub scripts in C:\sl.

Setup slip, now fixed: settings.json was first written by PowerShell 5 with a UTF-8 BOM, so the private copy fell back to DEFAULTS (whlDir = the real F:\Programming\williams-home-library). During that window it only READ the real Factory folder. No valid confirm was sent then (every T2 refusal case was refused before factoryControl), so no real script ran. Settings were rewritten without a BOM and the server was restarted at 04:07:12. All T1 results below come after that restart.

## T1 (private, after the fix)
- Plain lookalikes at 04:08:04. PIDs 79696 and 105840 ran `powershell -NoProfile -Command Start-Sleep 400 # supervisor.ps1` and `... # pipeline.py run`. Result: `state=stopped | processes: 0 supervisor, 0 runner`. PASS.
- Real-shaped supervisor at about 04:08:20. PID 108476 ran `powershell -NoProfile -File C:\sl\Factory\pipelines\supervisor.ps1`, the same shape that pipelines\start.ps1 line 2 builds. Result: `state=starting | processes: 1 supervisor, 0 runner`, belt state=starting. PASS.
- BREAK 1 at 04:08:44. PID 97900 ran `powershell -NoProfile -Command Start-Sleep 400 # see C:\sl\Factory\pipelines\pipeline.py run`. Result: `state=error | 0 supervisor, 1 runner`. A comment-only shell counts as a runner.
- BREAK 2 at about 04:09:00. PID 34004 ran `powershell -NoProfile -Command Start-Sleep 400 # notes -File C:\sl\Factory\pipelines\supervisor.ps1 x`. Result: `state=starting | 1 supervisor, 0 runner`, belt starting.
- Cause: viewport.js line 719. The SUP and RUN regexes are unanchored, so they match the path text anywhere in a powershell or python command line. probe() on line 717 only excludes Get-CimInstance, Get-Process, Select-String, Where-Object, findstr and -match.
- Reproduce: run C:\Users\awill\.kiro\crew\scratch\5987e6df\labC2TB\stubs4.ps1 against a private copy whose whlDir is C:\sl, then GET /api/factory/status.
- Live reading at 10:09:35Z: `status 200 state=stopped why=no supervisor and no runner process`.

## T7 (private)
- 378 requests (21 ids x 18 method/route pairs, including PUT, DELETE and POST) returned only 400 or 404. The exceptions were id `constructor`, which is strict, so its 200s on /history and /try are in scope and correct. See T7B-matrix-rerun.txt.
- BREAK at 03:56 and again at 04:15:20. `GET /api/bots/%E0%A4%A` sent WITHOUT any key gives ECONNRESET, and the Studio process exits: `URIError: URI malformed at server.js:481 const p = decodeURIComponent(url.pathname);`. That line is the same at 1eb446d (481) and HEAD (482). Every request after it gets ECONNREFUSED. See T7B-crash-err-log-previous.txt.
- Reproduce on a private copy only: `node scripts\crash.js`.
- Real bots load: builder, habanero, scribe, opencode-builder and qa-smoke-mlaa3 return 200 on GET, /detail and /history.
- Preview: POST /api/bots/newform/try returns 200 `{"id":"zz-try-newform"}`. The zz-try id then returns 404 on GET, detail, PUT, DELETE and history. Its own /try works and returns 200. The list hides it. DELETE /try removes it. A bad id on /try returns 400.

## T4
- Live at 10:09:47Z. `/api/viewport/factory/status` returns `"start_command":"powershell -NoProfile -File F:\\Programming\\williams-home-library\\Factory\\pipelines\\start.ps1"`. The same route and field exist at 87d179c (server.js 678, viewport.js 673).
- Private at 10:14:59Z. POST /api/factory/start with a valid confirm returns `"ran":"C:\\sl\\Factory\\pipelines\\start.ps1"`, so live would return the absolute F:\ path.
- Clean: /api/factory/status, stories, floor, belt, viewport jobs and output, packet (keys id,name,bytes,lines,modified,text) and card (keys id,diff,reason,judge {verdict:"accept",reasons:[]}) had no drive-letter path outside file text or diff. All 10 bad ids (.., ., empty, %2e%2e, ..%2f.., a%5cb, C%3A%5CWindows, %2Fetc, a%5Cb, %252e%252e) returned 400 on packet id, card id and packet name.

## T2 (private)
- Every case returned 400 on both start and stop: malformed, truncated, null, [], a string, an empty body, {}, a wrong confirm, text/plain, form-urlencoded, no content type, and a 3 MB body. No 415 and no 500 was returned.
- Every press was logged. There are 24 refusal lines plus 4 later lines: an accepted start (result "ran"), an accepted stop whose stub exited 3 (result "script failed"), and 2 refusals. See T2B-private-factory-control.jsonl.
- The live file was read only: 3 lines, last written 2026-12-09 03:03:35, all refusals.
