# INCIDENT: my private-copy T2 test started the REAL Factory (C3, round TB)

What happened (times UTC):
- 09:51:44 private Studio copy started on port 4399 with STUDIO_DATA, STUDIO_SETTINGS, STUDIO_SECRETS_DIR and WHL_ROOT pointing at F:\Programming\_c3lab.
- 09:52:57.294 my T2 case "text/plain content type, body {"confirm":"start"}" was sent with chunked transfer (no content-length). The private copy answered 200 and ran F:\Programming\williams-home-library\Factory\pipelines\start.ps1 (the REAL one). Same at 09:52:57.512 for the "no content-type" case. The stop cases then ran the real stop.ps1 (09:52:57.697, .861), but the supervisor deletes STOP when it starts (supervisor.ps1 line 5), so Factory kept running.
- Why the private copy reached the real Factory: viewport.js line 27 `const WHL = S().whlDir || 'F:\\Programming\\williams-home-library'` reads settings.whlDir, not the WHL_ROOT env var that factory-belt.js line 6 uses. My lab settings had no whlDir.
- Real effects: 2 supervisors (PIDs 87656, 107056, created 03:52:57 local), relay start-relay.ps1 + litellm (PIDs 73620, 60356, 91408, 82980, created 03:52:59), runner py.exe 72080 / python.exe 83228 (03:53:18) running real jobs for about 75 s; runs\pid now 83228; runs\summary.json rewritten 03:54:33; run.out.log appended; usage.jsonl may have new rows.
- Live GET at 09:53:03Z read state "starting" (T2-INCIDENT-live-status-after.txt).

What I did to restore:
- 03:53:5x local: created F:\Programming\williams-home-library\Factory\pipelines\STOP (same effect as stop.ps1; STOP had been present since 04:45:42Z before). Workers finished and the supervisor and runner exited by 03:55:00.
- 03:55:14 local: stopped the relay processes by exact PID (73620 powershell start-relay, 60356 litellm.exe; 91408 and 82980 exited with them). Nothing left matching supervisor/pipeline/litellm.
- 09:55:18Z live GET: state "stopped", "no supervisor and no runner process" (T2-INCIDENT-live-status-restored.txt).
- Then set whlDir in F:\Programming\_c3lab\settings.json to the lab folder before any further private test.

Not restored: STOP file timestamp is now 03:53 local rather than 04:45Z; runs\pid, summary.json, run.out.log and any usage.jsonl rows from the 75 s run remain (usage.jsonl was 1343 lines at 09:50:57Z, 1348 after: 5 real job rows added by the accidental run). The live factory-control.jsonl was NOT touched (the presses went to the lab data folder).
