# Part I boards

<!--
Purpose: What the nine whiteboard drawings claim, where their figures come from, and how to redraw them.
Status: draft
Owner: zo
Human id: architecture-zoo-part-1-boards
Update trigger: when a board or a ticket office program changes
Last updated: 2026-12-19
-->

Drafts. Zo liked the board style on 2026-12-18 and the ticket example on 2026-12-19, and asked
for the whole article. No board is accepted yet. An earlier board, DIA-501E, was dropped.

| Board | Claim | Source |
| --- | --- | --- |
| DIA-501A to D | One new refund rule, and a report nobody touched goes wrong | Run: `figures.mjs` |
| DIA-502 | Four changes to Parnas's two designs | Parnas 1972, "Changeability". Reasoned by him, not timed |
| DIA-503 | One switch with two meanings on eight computers | SEC order 34-70694, paragraphs 13 to 17 |
| DIA-504 | The refund rule changed three deciding files, the move to disk three remembering files | Files compared by `boards.mjs` |
| DIA-505 | Six identical lines answer two questions | Run: `late.mjs` |
| DIA-506 | What relies on a word builds up like water in a tub | Reasoned, not measured |

Red marks what changed, or the odd one out. Blue is the tutor asking or concluding.
Every letter and line is a drawn stroke (`hand.mjs`), so no font is needed.

`boards.mjs` runs the programs and stops if a result no longer matches a drawing. To redraw, from this folder:

```
mkdir programs
cp -r ../../ticket-office/{csr,csr-change-1,disk,six-copies,one-copy} programs/
cp -r programs/csr-change-1 programs/old-report
cp programs/csr/services/report.mjs programs/old-report/services/report.mjs
node boards.mjs programs .
```
