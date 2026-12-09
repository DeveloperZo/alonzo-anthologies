# Studio core chat: status (2026-12-09)

All six pieces are live on http://127.0.0.1:4321, each proven with a real prompt to a bot (tagged [test]) and a screenshot. Per the owner's later instruction, the two mockups and the dated comparison with Claude.ai / Claude Code / Kiro were skipped. Screenshots are in `evidence/core-chat/`. Branch `mac-studio-split`, no pushes.

| # | Piece | Commit | Live proof |
|---|---|---|---|
| 1 | Approve and Reject on the approval card (plain-words card with file name and coloured diff; memory lookup capped at 8 s) | efa4245 | Approve: file written, run finished (`05-approve.png`). Reject: no file, step says "user rejected", run finished (`06-reject.png`). `qa/bots-server-test.js` 60/0, `qa/bots-api-test.js` 173/0 |
| 2 | Reload-safe: the server owns the run (`LIVE` map, `GET /api/threads/:id/attach` replays then streams, `POST .../stop`) | 055cd37 | `qa/core-chat-reload.js`: sent a prompt, closed the tab while it waited for approval, thread stayed `waiting`, new tab showed the card, Approve, run finished, file written (`07`,`08`,`09`, `reload-check.json`) |
| 3 | Truthful states: step says "Writing x ... waiting for you"; Changes lists the pending write with a Review button; "Memory used" shows a real count | 81b1628 | `08-after-reopen.png`; `tests/runmodel.test.js` 11 pass |
| 4 | Diff cards with Keep and Undo (old text saved before the tool runs, in `data/undo/`) | 6690ebb | `qa/core-chat-undo.js`: edit of an existing file, card +1 -2, Undo, disk back to `original` (`10`,`11`); create then Keep, file stays, card "Kept" (`12`,`13`); Undo after an outside edit gives 409 and leaves the file alone (`undo-check.json`) |
| 5 | Memory chip with a relevance floor; bot file `memoryShared` overrides the global list | 8dd20da | "List the files..." gives chip "nothing relevant (6 unrelated left out)", Memory used none (`14`). A Serennovas BLAST question gives "3 notes (3 unrelated left out)" and a grounded answer (`15`) |
| 6 | Artifacts side panel: the page opens beside the chat with a version picker; the chat step has View | 0221d16 | Scribe saved "Seat Belts"; the panel opened on its own with v2 and the version list (`17-artifact-panel.png`) |

## Findings from the first look (before the fixes)
- A prompt sat on "Thinking..." for 100 s+: the Cognee graph lookup blocked the turn. The model answers in 3.4 s. Fixed in piece 1.
- Memory for "list files" was unrelated Serennovas skill text. Fixed in piece 5.
- Closing the page stopped the run. Fixed in piece 2.

## Known gaps (not fixed)
- Memory lookup for the Scribe bot often passes 8 s and is skipped; the chip says so. Cause not investigated (Cognee graph completion on the home model).
- The step row and the Changes panel still say "Created" when the file already existed (derived from the tool result). The diff card is correct.
- Relevance floor is word overlap, not meaning (comment `shortcut:` in `server.js`). Upgrade when Cognee returns scores.
- Replay buffer for a live run is in memory: a server restart ends a live run (comment in `server.js`).
- Undo covers text files up to 1 MB. Bigger files get a card with no Undo.
- The saved-thread view shows the memory chip below the messages; the live view shows it above the answer.
- Memory chip has no "forget" button; it links to the Memory tab.
- Phone width (390 px) not checked. No mockups made.
- A stop click on a run in `waiting` also ends it (tested by hand through the stop route, not in a script).

## Helpers
`qa/core-chat-shot.js`, `qa/core-chat-get.js`, `qa/core-chat-reload.js`, `qa/core-chat-undo.js`. They read the key file and never print it.


# Phase 2: one chat, not a Runs tool (2026-12-09)

| # | Change | Live proof |
|---|---|---|
| 1 | Rail and page say Chat. Left list is Threads, button is New chat, composer says "Message habanero, or @mention another bot" (new chat: "Ask anything. @mention a bot, or <bot> takes it"). | `20-chat-landing.png` |
| 2 | Default landing is Chat with a new empty chat; a fresh tab lands on the chat that needs you if one is waiting or running. Default bot is the one used last. | `20`, `08-after-reopen.png` |
| 3 | Threads grouped Waiting on you / Running / Idle, one line of the last reply each (`last` on `GET /api/threads`). "Resume a recent run" cards removed. [test] threads hidden unless "Include [test]" is on, but never while one is running or waiting. Idle shows 40, then "Show all". | `20`, `08-after-reopen.png` |
| 4 | Steps fold into one "N steps" row (live: "N steps, running", "waiting for you" when an approval is open). Diff card and approval card stay visible. | `21-chat-run.png`, `22-chat-finished.png` |
| 5 | Run facts sit under a Details toggle in the right panel. | `22-chat-finished.png` |
| 6 | Existing file edited by OpenCode now says Updated (OpenCode flags only new files). | `22-chat-finished.png` ("Updated 7 B") |
| 7 | 390 px: no sideways scroll, composer and bottom nav fit. | `23-phone-landing.png`, `24-phone-thread.png` |

Re-run after the change: bots-server-test 60/0, bots-api-test 173/0, runmodel 11/0, `qa/core-chat-reload.js` (close tab while waiting, reopen, approve, file written) pass, `qa/core-chat-undo.js` pass. Patch script used: `qa/core-chat-patch2.js`.

## Not done in phase 2 (gaps)
- No router: the harness does not pick a bot from the request. Default is the last-used bot; @name or the bot cards choose another. "Short inline result plus open thread" is not built; each chat is one thread, and the list shows its last reply.
- Idle is one group for finished, failed and stopped threads (no failed marker beyond the dot).
- At 390 px the status strip at the bottom clips the engine text; the run summary box can run past the right edge at 1280 px.
- Saved threads show the memory chip below the messages.
- Earlier gaps stay: Scribe memory lookup often passes 8 s; word-overlap memory floor; live-run replay buffer is in memory; Undo is text files up to 1 MB.
