# Prediction for change 1, written before the change was made

Program: `csr/`, 14 files. (The first commit of this note said 15. That was a miscount.)

**Expected to change**

- `services/ticket.mjs`: the quote and the cancellation both return the ticket total today, so both must move.
- `services/report.mjs`: it works out refunds as the total of every cancelled ticket. That stops being true.
- `services/event.mjs`: once the report needs the amount really refunded, the organizer's cancellation has to record it too, although its own rule did not change.

**Expected to stay still**

- `app.mjs`, every controller, every repository, `services/hold.mjs` and `services/errors.mjs`.

**What would prove this wrong**

A change in any file of the second list, or no change in any file of the first.

**Limits.** The person predicting had read the program and finished its last two failing tests by hand, so this is not a blind prediction. The home model that makes the change is not shown this file.
