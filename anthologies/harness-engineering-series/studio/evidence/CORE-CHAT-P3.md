# Studio chat, phase 3 (2026-12-09)

All on live http://127.0.0.1:4321, proven with real prompts, screenshots in `evidence/core-chat/`. Branch `mac-studio-split`, no pushes.

| # | Item | Proof |
|---|---|---|
| 1 | **Main conversation.** "Main" is pinned at the top of Threads and is the landing page. Each message is routed by a keyword rule router (`routeMessage` in `server.js`): writing words go to Scribe, code or file-change words go to Builder, anything else goes to habanero, and `@name` overrides. The chosen bot runs it in its own thread. Main shows one muted line ("Picked Scribe: it asks for writing or a page", or "You picked Builder: you wrote @builder"), the short result, and **Open thread**. Approvals show inline in Main. | `30-main.png`: three real messages went to scribe, habanero and builder |
| 1b | **Inkling shadow.** For each Main thread, `GET /api/main` looks up Inkling's logged suggestion in `williams-home-library/mac-studio/shadow/inkling-shadow.jsonl` (id `studio:<thread>:0`) and shows "Inkling (logged, not used) suggests X". Inkling never picks. | **Not shown yet: the shadow worker (`decision_maker.py watch`) is not running** (log last written 13:36, no python process). Starting it is a long-running job, so I did not start it. Command: `python F:\Programming\williams-home-library\mac-studio\bin\decision_maker.py watch` |
| 2 | **Duplicate Finished box removed.** One muted line is left ("Finished in 54s", "Failed", "Stopped"). The overflow at 1280 px is gone with the box. | `34-thread-diffcard-status.png` |
| 3 | **Test threads hidden.** Titles starting [test] and bots named test-* or qa-* are hidden by default; "Include [test]" shows them. A running or waiting thread is never hidden. Failed or stopped threads in Idle get a small marker. | `qa/core-chat-list-check.js`: default 0 test rows and 2 markers; with the chip 21 test rows and 8 markers (`35-test-toggle-markers.png`) |
| 4 | **Runs survive a Studio restart.** A running thread carries `thread.live`. On boot, `resumeLive()` re-attaches to its OpenCode session, re-surfaces a pending permission, and rebuilds the run from OpenCode's own record. The page re-attaches by itself. | `qa/core-chat-restart.js` (`restart-check.txt`): approval pending, StudioServer restarted (server PID 18888 to 48752), same approval id back, approved, file written, run finished. `qa/core-chat-restart2.js` (`restart-check2.txt`): restart 4 s into a model run, run finished with its answer |
| 5 | **Phone 390 px.** The status strip drops the Context meter on phones, so nothing clips. | `31-phone-main.png`, `32-phone-thread.png` |

Also done from the owner's steering note: the run summary box overflow is gone (the box was replaced by the status line), and failed or stopped threads have a marker inside Idle.

Tests after the change: bots-server-test 60/0, bots-api-test 173/0, runmodel 11/0. The reload script (``qa/core-chat-reload.js``) was re-run after the Main change and passes; the Keep/Undo script was not re-run.

## Restart note
Before this test, two Studio server stacks existed: an old `node --watch` started at 08:25 and the task's. A first "restart" through the task did not free the port, so it proved nothing and I discarded it. I stopped the stray processes, started StudioServer once through its task, and ran the real test above. `qa/studio-restart.ps1` restarts it: stop the task, end leftover `server.js` node processes (not KiroCrew's), start the task.

## Gaps
- The router is keyword rules. It will misroute (a writing word inside a code request goes to Scribe). Inkling's pick is shown only when its worker runs.
- After a restart the rebuilt thread has no change cards (the old text for Undo lived in memory of the old process; `data/undo` files exist only for runs that were not cut off) and the run's memory chip is kept from before.
- Steps of a resumed run show as one folded row built from OpenCode's record. Text streamed while Studio was down is not replayed live; it appears when the run ends.
- A routed run that ends with failed or stopped shows a status word in Main, not a marker in the thread list's Main row.
- Earlier gaps stay: Scribe memory lookup often exceeds 8 s; word-overlap memory floor; Undo is text files up to 1 MB; the replay buffer is in memory.

