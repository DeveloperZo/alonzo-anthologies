# Part I boards

<!--
Purpose: What the eight whiteboard drawings claim, where their content comes from, and how to redraw them.
Status: draft
Owner: zo
Human id: architecture-zoo-part-1-boards
Update trigger: when a board or the article changes
Last updated: 2026-12-19
-->

Drafts. Zo liked the board style on 2026-12-18 and asked for a kitchen example on 2026-12-19.
No board is accepted yet. The restaurant is made up, so its boards explain and do not prove.

| Board | Claim | Source |
| --- | --- | --- |
| DIA-501A, B | The menu depends on the sauce, so a change to the sauce is also a change to the menu | Made up. The tested version is the refund rule in `../../ticket-office/` |
| DIA-501C | One computer still depended on the old meaning of a switch | SEC order 34-70694, paragraphs 13 to 17 |
| DIA-502 | When one person knows a detail, one person has to learn its change | Made up, shaped after Parnas 1972 |
| DIA-503 | Each place to keep things has its own cost | Reasoned |
| DIA-504 | One arrangement suits one change and not another | Made up. Compare `../../ticket-office/CHANGES-2-3.md` |
| DIA-505 | A change to a shared part changes everything that shares it | Made up. The tested version is `six-copies` and `one-copy` |
| DIA-506 | The same change needs more checking as more depends on it | Reasoned, not measured |

Red marks what changed, who has to change, or the odd one out. Blue is the conclusion.
Every letter and line is a drawn stroke (`hand.mjs`), so no font is needed. To redraw: `node boards.mjs .`
