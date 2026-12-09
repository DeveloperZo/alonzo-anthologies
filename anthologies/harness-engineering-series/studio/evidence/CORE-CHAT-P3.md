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


# Cleanup round (2026-12-09, after phase 3)

- **Main emptied.** Main held 6 test exchanges, not 3 (the 3 you named plus two restart tests and the sky-is-blue test, all mine). Ids: Main entries 11d76a7d, 7e0f209d, c38d4328, f3cb5b5c, be78965a, a84ed5a6; threads 4ed798c5bf, bb6c68274f, 048405bbf3, 044cc8e886, 2cab729ac7, 44cf729967. Screenshot: `40-main-clean.png`.
- **Backup:** `studio/data/backup/main-test-cleanup-2026-12-09T19-57-41-622Z/` (`main.json`, the 6 thread files, their undo folders, copies of the 2 artifacts, README.txt). Script: `qa/core-chat-p3-cleanup.js` (dry run first, then `--apply`, refuses if the ids differ).
- **Moved, not deleted:** the 6 exchanges now sit in one thread, `[test] Main test exchanges (moved out of Main 2026-12-09)` (id 2b882f2af4). The 6 threads were retitled with a `[test]` prefix, so the default list hides them.
- **Files the tests wrote:** none remain. Checked: `core-chat-test.txt`, `core-chat-main-test.txt`, `core-chat-restart-test.txt`, `core-chat-undo-a.txt`, `core-chat-undo-b.txt`, `seat-belts.html` and `notes/why-backups-matter.md` are all gone; `git status` shows no stray files. The scripts deleted their own files; I deleted `notes/why-backups-matter.md` (Scribe's note, untracked) and `core-chat-main-test.txt` by hand earlier, **without a backup of the note's text** (the artifact "Why Backups Matter" holds a version of it in the backup folder).
- **Test artifacts removed:** Scribe saved 2 artifacts from my test prompts: `seat-belts-84ea` and `why-backups-matter-a2aa`. Both moved out of `data/artifacts` into the backup folder. `hello-card-98e6` (Dec 7, not mine) stays.
- **Inkling suggestion line:** the line is built only when Inkling's logged suggestion has a bot name, so with no suggestion nothing is shown (`mainEntryHTML` in `public/app.js`). No code change needed.
- **Keep/Undo script re-run after the Main change:** pass (edit then Undo gives `original`; create then Keep stays; Undo after an outside edit gives 409).
