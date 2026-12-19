# Changes 2 and 3

<!--
Purpose: What the second and third changes to the ticket office did, and how to check them.
Status: draft
Owner: zo
Human id: architecture-zoo-ticket-office-changes-2-3
Update trigger: when either change or its programs are edited
Last updated: 2026-12-19
-->

Both start from `csr-change-1`. They were made for the Part I article after its argument was planned,
so they illustrate it. They are not predictions, and they compare no architectures.

## Change 2: keep the records on disk (`disk/`)

Only the three repository files changed. The program passes 17 of 17 tests, and a ticket bought
before a restart can be cancelled after it. The first version made a new empty folder at every start, so it lost its records;
a review caught it. Every save rewrites a whole file and nothing protects against overlapping writes.

## Change 3: sell until 15 minutes after the start

| Version | Edit | Ten minutes after the start |
| --- | --- | --- |
| `six-copies/` | The three checks that control selling, in three files | A latecomer can buy. The event cannot be called off |
| `one-copy/` | One shared `hasStarted`, then one edit to it | A latecomer can buy. The event can be called off, and 110.00 is refunded on two tickets |

Some behavior tests fail by design, because change 3 alters the rule they check: one for `six-copies`,
two for `one-copy`. The second one is the unwanted effect.

## To check, from this folder

```
node ../part-1/diagrams/restart.mjs disk
TICKET_APP=disk node tests/behavior.mjs ../part-1/diagrams/restart.mjs tiered
node ../part-1/diagrams/late.mjs six-copies
node ../part-1/diagrams/late.mjs one-copy
```
