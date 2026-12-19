# Chapter 1 boards

<!--
Purpose: What the four whiteboard drawings claim, where their figures come from, and how to redraw them.
Status: draft
Owner: zo
Human id: architecture-zoo-part-1-boards
Update trigger: when a board, the ticket office or the refund rule changes
Last updated: 2026-12-18
-->

Drafts. Zo asked for "the whiteboard college tutor style" on 2026-12-18. None is accepted yet.

| Board | Claim |
| --- | --- |
| DIA-501A | Under the old rule, the report and the money agree |
| DIA-501B | With only the quote and the cancellation changed, the report is wrong |
| DIA-501C | The ticket gains a line. Two parts changed for the rule, two for what it disturbed |
| DIA-501D | The same four changes, seen by layer, by writes and reads, and by release. One program, not three designs |

One board is built up over A to C. Red is only ever what changed. Blue is the tutor asking or concluding.
Every letter and line is a drawn stroke (`hand.mjs`), so no font is needed.

**Figures.** `figures.mjs` buys one 50.00 seat and cancels it two days before the event. `boards.mjs` runs it
on three programs and stops if the result no longer matches the drawing. The third program is `csr-change-1`
with `services/report.mjs` taken from `csr`. To redraw, from this folder:

```
cp -r ../../ticket-office/csr-change-1 stale
cp ../../ticket-office/csr/services/report.mjs stale/services/report.mjs
node ../../diagrams/proposals/requests.mjs ../../ticket-office/csr-change-1 requests.json
node boards.mjs ../../ticket-office/csr ../../ticket-office/csr-change-1 stale .
```
