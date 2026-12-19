# Result of change 1

**The change.** 16 non-blank lines added or rewritten in 3 of 14 files, 4 old
lines removed. The program has 509 non-blank lines afterwards. All 17 sequential behavior tests pass. This is not a concurrency or external-payment guarantee.

| Prediction | Where it was written | Result |
| --- | --- | --- |
| `services/ticket.mjs`, `services/report.mjs` and `services/event.mjs` change. Nothing else does | `PREDICTION-1.md`, committed before the change | Right |
| The change touches more groups when the code is grouped by layer than by command and query | `../planning/BLUEPRINT.md`, DIA-501, before any code existed | **Wrong as a grouping forecast.** In the single CSR implementation, one layer, two commands and two queries are affected. These are different units of observation, not competing implementations or comparable costs |

**What the change revealed.**

- The report changed although it has no import in common with the refund code except the error types. It was linked by a shared meaning of the ticket record. The original calculation assumed cancelled tickets were fully refunded. The modified program records the requested refund amount after a successful simulated provider call. Persisting that amount is one design; a refund ledger or sufficiently complete historical inputs are alternatives. The test does not verify actual settlement.
- The organizer's cancellation gained a line although its own rule did not change. This one was a choice: the report could have guessed the total for tickets with no amount recorded. Without the line or the guess, one test fails.

**What weakens it.**

- The home model wrote the first version and 12 of 14 tests passed. I finished it by hand, already knowing which change was coming.
- The home model tried the change twice and passed 13 of 17 tests each time. I made the final edit. It changed the ticket service and the report in the same places.
- The blueprint asks for a second agent to argue for the CSR style before the freeze, and for a writer who has not seen the plan. Neither was done.
- Commands and queries are told apart by which requests run each method, in one scripted session. The program has no separate read model and no event streams.
- This is one change to one small program.

## Independent check, December 18, 2026

A fresh extraction of commit `e0a826d` was run through the public
`handle()` interface. The baseline passed 16/16 tests, the changed version
17/17. The three changed source files were verified by file hashes.

Two overlapping purchases of the same hold were then allowed to reach the
simulated payment provider before either completed. Both returned 201, two
charges were initiated, and the sales report counted two tickets and 11,000
cents of gross sales for one 5,000-cent seat plus its fee. The sequential
"will not sell the same hold twice" test did not detect this.

This is an implementation defect, not a CSR limitation. Treat exclusive
purchase of a hold as an invariant and exercise it before comparing
concurrency or failure-handling properties. Preserve this historical result
and do not count passing sequential tests as proof of equivalent guarantees.

The next specimen may correct the invariant within CSR, including through
the logical repository's persistence and coordination guarantees. Do not
claim an atomic guarantee across an external payment provider and local
state unless the implementation actually supports it.

Reproducer: `node tests/concurrency.mjs csr-change-1/app.mjs` (expected
failure against the original snapshot).
