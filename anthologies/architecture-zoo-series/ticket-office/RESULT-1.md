# Result of change 1

**The change.** 16 non-blank lines added or rewritten in 3 of 14 files, 4 old
lines removed. The program has 509 non-blank lines afterwards. All 17 tests pass.

| Prediction | Where it was written | Result |
| --- | --- | --- |
| `services/ticket.mjs`, `services/report.mjs` and `services/event.mjs` change. Nothing else does | `PREDICTION-1.md`, committed before the change | Right |
| The change touches more groups when the code is grouped by layer than by command and query | `../planning/BLUEPRINT.md`, DIA-501, before any code existed | **Wrong, and the other way round.** One layer of three. Two of five commands and two of six queries, joined by one shared rule and one new fact in the ticket record |

**What was not expected.**

- The report changed although it has no import in common with the refund code except the error types. It was linked by the ticket record. Its figure could be worked out from the ticket total until the new rule made the refunded amount something to store.
- The organizer's cancellation gained a line although its own rule did not change. This one was a choice: the report could have guessed the total for tickets with no amount recorded. Without the line or the guess, one test fails.

**What weakens it.**

- The home model wrote the first version and 12 of 14 tests passed. I finished it by hand, already knowing which change was coming.
- The home model tried the change twice and passed 13 of 17 tests each time. I made the final edit. It changed the ticket service and the report in the same places.
- The blueprint asks for a second agent to argue for the CSR style before the freeze, and for a writer who has not seen the plan. Neither was done.
- Commands and queries are told apart by which requests run each method, in one scripted session. The program has no separate read model and no event streams.
- This is one change to one small program.
