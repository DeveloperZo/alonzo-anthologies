# Grill and trivalidation of PLAN-studio-v2

Date 2026-12-07. Reviewer: Gatekeeper worker (changed no code). Methods: `serennovas-plan-grill`, `serennovas-trivalidate`.
Result: the plan is sound in shape but not yet buildable as written. 25 criteria in, 24 kept or changed, 1 split, 1 added, 5 sub-parts cut. 9 slices became 6. 13 missing routes became 7. The plan file has been revised in place (see its "Grilled" note).

## 1. Read at

- Repo `F:\Programming\alonzo-anthologies`, branch `mac-studio-split`, commit `1c6867a5a428b82620ce4e314530c783d8f10255`.
- The working tree is ahead of that commit: the backend job has uncommitted edits in `studio/server.js`, `studio/engines/opencode.js`, `studio/public/app.js`, `studio/settings.json`, `studio/tools/remember.js`. I read the working tree for those files, and say "working tree" where it matters. `studio/WIRING-EVIDENCE.md` did not exist when I finished; the wiring claims below are from code, not from its evidence.
- Live: `http://127.0.0.1:4321/api/threads` answers (GET only). OpenCode at `127.0.0.1:4400`: `/global/health` = `{"healthy":true,"version":"1.19.6"}`; `/doc` (OpenAPI) read for the route list. Nothing was written to either.
- Inputs read: PLAN-studio-v2.md (all), POSTMORTEM-studio.md (sections 1 to 7), QOL-RESEARCH.md (MUST list, lines 149 to 200), studio/API.md, memory/API.md. Not read: PARITY.md, the three comp PNGs (their content is described in post-mortem section 5, which I used instead), the rest of QOL-RESEARCH. This is a limit of this grill.

## 2. Premises and verdicts

| P | Premise (load-bearing) | Checks and evidence | Verdict |
|---|---|---|---|
| P1 | A run dies when the page's stream closes, so reload kills it | `server.js:584` `res.on('close', () => ac.abort())`; `opencode.js` last lines: on `signal.aborted` it POSTs `/session/<id>/abort`. Post-mortem reload row. | true |
| P2 | Fixing P1 needs OpenCode to replay events | False. OpenCode runs the session on its own server (`prompt_async` returns at once; `opencode.js` line 48). Only Studio's reader of `/event` is tied to the browser. The fix is in Studio: run owns its own AbortController, events buffered with a sequence number. OpenCode replay is not needed for reload. | false (plan's risk 1 is overstated; M1/M2 are Studio-side only) |
| P3 | Studio is OpenCode-only now, so direct-engine text in the plan is dead | `server.js:20` defaults `engine:'opencode'`, `allowDirectEngine:false`; `settings.json` `engine:"opencode"`. API.md still calls direct "frozen: fallback and test engine". | true; plan's M5, M7 and criterion text about the direct engine are removed |
| P4 | `dataDir` for a test copy may not exist (M13) | `server.js:6-8` `STUDIO_DATA`, `STUDIO_SETTINGS`, `STUDIO_BOTS`; `:60` `STUDIO_MEMORY_DIR`. | false (M13 is built). But the rig also needs a second OpenCode with a stub provider (see P5). |
| P5 | A stub Ollama server is enough to test | Studio does not call the model; OpenCode does, via provider `ollama` (`opencode.js` `providerID:'ollama'`, `/config/providers`). A second Studio on 4322 still points `opencodeUrl` at the one shared OpenCode on 4400, with its config baked from `scripts/opencode-config.js`. The test rig therefore needs a second `opencode serve` whose provider `baseURL` is the stub, and the stub must emit OpenCode-compatible tool calls (edit, bash, todowrite). | not buildable as the plan says; S0 must include this. Cost is the main S0 risk |
| P6 | Edit and resend can use OpenCode "session revert" | `/doc` lists `POST /session/{id}/revert`, `/unrevert`, `/fork`, `DELETE /session/{id}/message/{id}`. OpenCode's revert also restores the files the reverted turns changed (its documented purpose; not run by me). `fork` copies the session up to a message and touches no files. | change: use `fork`, not `revert` (revert may undo the user's file edits and the plan lists file undo as out) |
| P7 | Studio can cut its thread at a message | `opencode.js` stores no OpenCode message id; Studio's `thread.messages` only carry `run`. Fork needs the OpenCode id of the user message. Studio sends only the last user message to OpenCode (`const user = thread.messages[last].content`); history lives in OpenCode's session. | false as stated; add: record the OpenCode message id per user message (from `message.updated`) |
| P8 | Switching agent keeps history | `opencode.js` line 27: `if (!thread.ocSession || thread.ocDir !== dir)` creates a NEW OpenCode session when the new agent's root differs. Studio keeps its copy of the messages but OpenCode (which holds the real context) starts empty. System prompt and model are per prompt (`prompt_async` body), so same-root switching works. | false for agents with different roots; criterion 16 needs a decision (below) |
| P9 | Stop works through a Studio route | OpenCode `POST /session/{id}/abort` exists (`/doc`), and Studio already calls it, but only from the closing-connection path. No stop route exists in API.md. | true (route is easy; M3 stays) |
| P10 | Queue/steer is supported by OpenCode | API.md: steer queues a `prompt_async` on the busy session; Studio has `steer` in `opencode.js`. UI says "not available yet" (`public/app.js:386,388`, working tree). Whether OpenCode applies it mid-loop or after the loop is not shown in any file I read. | not checkable without running it; criterion 7 is built so it passes either way (queue held by Studio, "Send now" = steer) |
| P11 | The context meter has numbers | `server.js:272` `u.ctx_max = final._ctx || ctxMax`; `opencode.js` reads `/config/providers` `limit.context` and `step-finish` tokens. | true |
| P12 | Auto-title does not exist | `server.js:340` `if (thread.title === 'New thread') thread.title = userText.slice(0, 48)`. | false: built (48 chars). Plan's M4 auto-title is cut; criterion 11 drops "never identical titles" (two chats starting with the same text legitimately match) |
| P13 | Plan data exists for a Plan panel | `opencode.js` maps `todo.updated` to `plan.update`; OpenCode has `GET /session/{id}/todo`. Untested by anyone (API.md says so). | true in code, untested in use; needs a criterion (plan said none required it, so a panel with no test is gold-plating) |
| P14 | The changed-files list can be built from tool metadata | `opencode.js` takes `md.diff` from tool results. A shell command that changes files (bash) gives no diff. OpenCode has `GET /session/{id}/diff`. | change: use the session diff for the list |
| P15 | Memory: the first request holds the recalled fact and the chip opens its text; Forget removes it | `server.js:350` recall is `GRAPH_COMPLETION` (memory/API.md: 14 to 20 s, an LLM answer); `thread.recalled = {store, query, answer}`: one answer string, no fact ids. `/v1/forget` needs an id from `/v1/list`. | false as written: criterion 20 rewritten; recall type should be `CHUNKS` (0.2 s). 20 s added to every turn would sink criterion 5's feel |
| P16 | Ctrl+N works as new-chat in a browser | Browsers keep Ctrl+N, Ctrl+T, Ctrl+W for themselves in a normal tab; a page does not get the key. Not checked in this grill (no browser run); stated from known browser behaviour. | not checkable from the repo; replace with a key that pages can get (Ctrl+Shift+O). A spec would fail under Playwright's real Chrome |
| P17 | A stranger can decide each criterion | See section 3 column "Decidable". | mostly true after changes |
| P18 | OpenCode approvals map to Once / Always / Reject | `opencode.js` passes `{reply: decision}` with once/always/reject to `/permission/<id>/reply`; `/doc` lists that route. `alwaysAllow` in settings is for the direct engine only. | true; criterion 17's "persists in `alwaysAllow`" is false for OpenCode (its own memory of "always" decides); rewritten |
| P19 | A restart leaves nothing running | The OpenCode session survives a Studio restart and may keep writing files while Studio shows "Interrupted". | false; M6 must abort those sessions at startup |

## 3. Criteria (a row each)

Engine dependency: T = OpenCode documents or provides it (cited), F = Studio only, N = not checkable here. Decidable: can a stranger decide pass or fail in a browser from the stated action and observable.

| # | Verdict | Engine | Decidable | Reason |
|---|---|---|---|---|
| 1 | change | F | yes | "run" banned everywhere also bans the tool name "Run command" and "running" dots. Ban only the old UI labels (Run facts, Start a run, Instruction, Resume a recent run). |
| 2 | keep | F | yes | Pixel bounds are measurable. |
| 3 | keep | F | yes | |
| 4 | change | T (N for what OpenCode really sends) | yes via stub log only | The product cannot show what OpenCode sent (OpenCode builds it). The check reads the stub's request log. "Show request" in the UI is reduced to Studio's own part: system prompt, model, recalled text (M7 shrinks). |
| 5 | change | T | yes | Add: tool row expands to show input and output (research MUST "expandable"). Add: Studio adds at most 2 s before the prompt reaches the stub (stub log time stamps). This is the pre-mortem fix: pre-run recall of 14 to 20 s made every turn feel dead. |
| 6 | change | T (`/abort`) | yes | Add: after Stop no more files change (stub keeps trying to write; none arrive) and OpenCode `/session/status` is idle. |
| 7 | change | N | yes | Split in two parts so it passes under either OpenCode behaviour: queued message (held by Studio, sent after finish) and Send now (steer). Remove "not available yet" wording. |
| 8 | change | F (T for the abort at restart) | yes | Reload part is the riskiest item (P1/P2). Restart part: partial text must be saved while streaming (today only at tool boundaries), and startup aborts live OpenCode sessions (P19). "Retry" must not duplicate the user message in OpenCode: fork first (P6). |
| 9 | change | T | yes | Two failure cases: model unreachable (OpenCode `session.error`) and OpenCode down (message exists in `opencode.js`). |
| 10 | keep | F | yes | |
| 11 | change | F | yes | Drop "never the same text for different first messages" (impossible when the first 60 characters are equal). Auto-title is built; only rename is new. |
| 12 | change | T (`DELETE /session/{id}`) | yes | Delete also aborts and deletes the OpenCode session. Fails-if now includes "OpenCode session still running". |
| 13 | keep | F | yes | `GET /api/search` exists (API.md); jump-to-message needs the message index in the result. |
| 14 | keep | F | yes | |
| 15 | change | T (`/fork`; F for the rest) | yes | Use fork at the OpenCode id of the user message before the edited one (P6, P7). Notice also states that files already written are not rolled back. Regenerate stays (same code path, one button) as a kept NICE item, flagged cuttable. |
| 16 | change | T for model and agent per prompt | yes | A switch to an agent with a different root starts a new OpenCode session (P8). Default: the chip offers only agents with the same root as the chat; others start via "New chat from this one". Otherwise the test "history kept" fails. |
| 17 | change | T | yes | "Always" is OpenCode's own memory; test: second identical request in the same chat does not ask. Drop `alwaysAllow`. |
| 18 | change | T (`GET /session/{id}/diff`) | yes | List comes from the session diff (catches bash edits). IDE link rule unchanged. `kiro://` still not click-tested (not checkable here). |
| 19 | keep | F | yes | |
| 20 | change | N (Cognee, wiring in flight) | yes, once wired | Chip shows the recalled text (what Studio has: an answer or chunks, not ids); Forget is in the chat's memory list (`/v1/list`, `/v1/forget`). Switch recall to `CHUNKS`. Waits on the Cognee wiring only. |
| 21 | keep | T | yes | Meter source true (P11). "New chat from this one" = M9, the one model-call route; first to drop if time runs out (research: compact is 4 of 12). |
| 22 | change | F | yes | Cut /undo, /export, /rename, /archive (each repeats a control that exists). Keep /new, /model, /agent, /compact and the `@` picker. |
| 23 | change | F | yes | Ctrl+N cannot work in a tab (P16): use Ctrl+Shift+O. Cut Ctrl+Up/Down. Keep palette, `?` sheet, Up for last message, Esc, Tab focus. |
| 24 | change | F | yes | Export is built in the browser from `GET /api/threads/<id>`; no route. Contrast check stays. |
| 25 | change | F | yes | Banned strings now match the audit; crawler covers 4 screens. Add: "no screen holds more than one primary composer". |
| 26 (add) | add | T (`todo.updated`, `/session/{id}/todo`) | yes | Plan: when the agent writes a todo list, a Plan list shows in the side panel and updates. Research MUST ("override to MUST"); the plan drew the panel but no criterion tested it. Needs the stub to emit a todowrite call. |

## 4. Coverage both ways

Forward (post-mortem missing-core list, 10 rows, and research MUST rows):

| Source row | Covered by |
|---|---|
| PM-4 1 survive reload | 8 |
| PM-4 2 pinned composer, working indicator | 2, 5 |
| PM-4 3 copy, edit, regenerate, time, model | 14, 15 |
| PM-4 4 title, rename, delete, archive, date groups | 11, 12, 13 |
| PM-4 5 send while it works | 7 |
| PM-4 6 new-chat screen | 1, 3 |
| PM-4 7 switch agent or model | 16 |
| PM-4 8 @, slash, paste image | 22; **paste image: out** |
| PM-4 9 context meter, compact, export, palette | 21, 24, 13, 23 |
| PM-4 10 show request | 4 (reduced) |
| MUST group by project/folder | **out**: one repo. Folder chip on the composer exists. Return when 2+ folders. |
| MUST paste or drop images and files | **out**, see owner question |
| MUST plan/todo | 26 (added) |
| MUST approvals, tool calls folded and expandable | 17, 5 |
| MUST per-chat status dot, parallel | 19 |
| MUST theming, local models, memory | 24, unchanged, 20 |

Backward (every criterion traces to a source): each has a source in its table cell; 26 traces to the research MUST row. Criteria with no source beyond taste: the 5,000-line stream test (cross-check 5c) traces to QR 4 "freeze list" which I did not read in full: kept, marked unchecked.

## 5. Slices (a row each)

| Slice (old) | Verdict | Reason |
|---|---|---|
| S0 Tests first (all 25 specs red) | change | Writing 25 specs plus a stub that drives OpenCode before any code is the largest hidden cost (P5). New S0: rig (second OpenCode + stub with edit, bash, todowrite), plus specs only for 6, 8, 9, and a spike of the detached run. Other specs are written, by someone other than the slice builder, just before their slice. |
| S1 Server durability | merge into S0 | The riskiest item must come first, and it is small (Studio-side detach, sequence-numbered events, stop route, startup abort). |
| S2 Shell and conversation | keep as new S1 | |
| S3 Chat management | merge with S4 into new S2 | Both are small UI over 3 routes. |
| S4 Message actions | merge into new S2 | |
| S5 Control | keep as new S3 | with 7, 16, 17, 18, 19, 26 |
| S6 Changes and context | split | Changes (18, 26) go to S3; meter and "new chat from this one" go to S4 |
| S7 Memory, commands, keys, export | keep as new S4 | |
| S8 Cut and prove | keep as new S5 | |

## 6. Routes (missing, old M1 to M13)

| Old | Verdict | Reason |
|---|---|---|
| M1 detach run, M2 events?after, M3 stop | merge to R1 | One change: run owns its controller, buffer with seq, `GET .../events?after=`, `POST .../stop`. |
| M4 title/archived/bot, auto-title | change to R2 | Auto-title built (P12). Keep `PUT` with `title`, `archived`, `bot`; `GET /api/threads` returns `archived`. |
| M5 rewind | change to R3 | OpenCode fork, with the stored message id (P6, P7). |
| M6 interrupted | change to R4 | Add: abort orphan OpenCode sessions; save partial text while streaming. |
| M7 request | change to R5 | Studio's own part only (system prompt, model, recalled text). |
| M8 files | keep as R6 | confined like `/api/file`. |
| M9 summary and seed | keep as R7 | Droppable. |
| M10 export | cut: unneeded | Built in the browser. |
| M11 | cut: unneeded | No route; was only a note. |
| M12 Cognee | keep | Dependency of 20 only. |
| M13 dataDir | cut: built | `STUDIO_DATA` exists. |

Delete thread must also abort and delete the OpenCode session (part of R2, no new route). Count: 13 to 7.

## 7. Order and risk

- Riskiest item (a reply continues after the browser closes) was S1 in the plan after a 25-spec S0. Now: S0 rig plus a spike of this one thing, with the 3 specs that prove it. If the spike fails nothing else is built.
- Which slices depend on the OpenCode wiring: all (it is the only engine); which on Cognee: criterion 20 only. A Cognee delay never blocks S0 to S3.
- Depends on a later step: S2's "Show request" (R5) needs R1's stored run data; fine, R1 is first.
- Hard to undo before a cheap check: edit-and-resend with `revert` can undo file edits. Fork avoids it.

## 8. Does OpenCode supply what the criteria need?

Source for all routes: the running server's OpenAPI at `http://127.0.0.1:4400/doc` (version 1.19.6) and the public [OpenCode server docs](https://opencode.ai/docs/server/), which now describe a newer `/api/...` surface (the docs fetch listed `/api/session/{id}/interrupt`, `/revert/stage`, `/model`, `/agent`, `/compact`, `/permission/{id}/reply`). Studio talks to the older routes of 1.19.6, which also exist in `/doc`. A server upgrade could change them: [a third-party note](https://github.com/probablysamir/drawa/pull/31/changes) says OpenCode v2 changes the prefix and events. Pin the version in the rig.

| Need | OpenCode route (1.19.6 `/doc`) | Verdict |
|---|---|---|
| Stop | `POST /session/{id}/abort` | true |
| Steer or queue | `POST /session/{id}/prompt_async` | not checkable here (when it applies) |
| Approvals | `GET /permission`, `POST /permission/{id}/reply` | true |
| Tool steps | events `message.part.updated` (used by `opencode.js`) | true |
| Usage and context | `step-finish` tokens, `/config/providers` | true |
| Edit and resend | `POST /session/{id}/fork`, `DELETE .../message/{id}`, `POST .../revert` | true (fork; revert has file side effects) |
| Plan | `todo.updated`, `GET /session/{id}/todo` | true, untested in use |
| Changed files | `GET /session/{id}/diff` | true |
| Delete | `DELETE /session/{id}` | true |
| Replay of events after reload | not needed (P2) | n/a |

## 9. Trivalidation (claims of the plan, each by three checks)

Commit read: `1c6867a` plus working tree (see section 1).

- "The plan's 25 criteria cover every post-mortem missing-core row and every research MUST." -> **false**. Contradiction: assume a row uncovered, search the table in section 4: Plan/todo had no criterion (now 26); paste image and group-by-folder are uncovered by choice. Contrapositive: walking from the MUST list back to the criteria found those three. Cases: PM-4 rows 1 to 10 all map after edits. Induction: not applicable. Corrected: "every row maps to a criterion except two named as out (paste/drop images, group by folder)".
- "Every criterion can fail and is decidable by a stranger." -> **false** before, true after. Contradiction: 23 (Ctrl+N unreachable in a tab) cannot pass, 4 ("Show request lists all earlier messages") is not what OpenCode exposes, 11 (unique titles) can fail while the product is right, 20 (fact ids) has no data behind it. Contrapositive: for each, what must be observable is fixed in section 3. Cases: one case per criterion.
- "Only M1/M2 changes are hard; OpenCode replay is the risk." -> **false** (P2).
- "Studio can run a test copy on another port" -> **false as stated** (P4, P5): env vars exist, the second OpenCode and stub tool-calls are missing.
- "Edit and resend uses OpenCode session revert" -> **false** as the safe choice (P6).
- "The direct and OpenCode engines both need handling" -> **false**; direct is off (P3).
- "The plan has 9 slices and 13 routes" -> **true**; the minimum that passes the same criteria is 6 slices and 7 routes. Cases: for each old slice, section 5; for each route, section 6.
- "Auto-title is missing" -> **false** (P12).
- "Recall gives fact texts" -> **false** (P15).
- "An agent switch keeps context" -> **false** across different roots (P8).
- "Steering works" -> **not checkable** (P10): needs a run with the stub that sends a message mid-reply and checks the order of events.
- Not checkable: Kiro deep link; Cognee wiring result; whether habaneropowder emits valid tool calls through OpenCode (live steps); browser key capture (P16, known behaviour, not run); the 390 px width; QR sections I did not read.

Changed: all items above are already applied to PLAN-studio-v2.md.

## 10. Pre-mortem

The user runs the 20 minutes and calls it bad. Most likely reason: each turn feels dead for 20 to 60 seconds. Causes Studio controls: a Cognee `GRAPH_COMPLETION` recall (14 to 20 s) before every prompt, a prompt that waits for OpenCode session start, and no sign of life. Criterion 5 now caps Studio's own delay at 2 s and requires the working row at 300 ms. The remaining cause (a 9B model that is slow) is not a criterion by the user's rule.
Second most likely: the live pass shows a tool call failing because habaneropowder writes malformed tool calls through OpenCode. This is model ability, so it is not a fail, but the script must not depend on a tool call succeeding in live steps 1 to 7.

## 11. Owner question (one)

Paste or drop images and files into the composer: in or out? Default: **out**. Reason: 9 of 12 products have it, but habaneropowder is not known to read images (not checked) and OpenCode's file-part route is not verified. `@` picks files already. If you want it, it becomes one criterion and one slice item after S3.
Decided earlier by the owner and kept: edit-and-resend discards later messages.

Working defaults the owner may override: regenerate stays (cheap); group-by-folder out; Ctrl+Shift+O for new chat; agent switch limited to the same root; recall type CHUNKS.

## 12. Revised slice list

| Slice | Content | Criteria |
|---|---|---|
| S0 | Rig (second OpenCode + stub with edit, bash, todowrite), R1, R4 spike, specs for 6, 8, 9 | 6, 8, 9 |
| S1 | Shell, NewChat, Conversation, Composer (send, Stop, draft, queue), language rename, hide old pages | 1, 2, 3, 5, 10 |
| S2 | R2, R3, R5: sidebar management, search, message actions, edit/regenerate | 4, 11, 12, 13, 14, 15 |
| S3 | Agent/model switch, approvals, dots, side panel (changes, plan), steer | 7, 16, 17, 18, 19, 26 |
| S4 | R6, R7, meter, memory chip (after Cognee), slash, keys, export, theme | 20, 21, 22, 23, 24 |
| S5 | Cut list, crawler, full suite, the 20-minute script by a reviewer | 25, all |

Grill rounds: 1. Stopped: a second round would re-attack only rows I changed; the facts that remain open need a running OpenCode (P10, P16), which the brief forbids.
