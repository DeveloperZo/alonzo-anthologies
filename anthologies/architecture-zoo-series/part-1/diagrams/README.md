# Part I boards

<!--
Purpose: What the ten whiteboard drawings claim, where their content comes from, and how to redraw them.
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
| DIA-501A to D | One better sauce, and a menu nobody touched becomes wrong | Made up. The tested version is the refund rule in `../../ticket-office/` |
| DIA-502 | The more people know a detail, the more a change to it reaches | Made up, shaped after Parnas 1972 |
| DIA-503 | Closer is quick and yours to look after; farther is less work until it is not there | Reasoned |
| DIA-504 | One way of organizing people suits one change and not another | Made up. Compare `../../ticket-office/CHANGES-2-3.md` |
| DIA-505A | Sharing turns a coincidence into a rule | Made up |
| DIA-505B | One switch with two meanings on eight computers | SEC order 34-70694, paragraphs 13 to 17 |
| DIA-506 | What relies on a thing builds up like water in a bath | Reasoned, not measured |

Red marks what changed, who has to change, or the odd one out. Blue is the tutor asking or concluding.
Every letter and line is a drawn stroke (`hand.mjs`), so no font is needed. To redraw: `node boards.mjs .`
