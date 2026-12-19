# Architecture zoo plates: proposals

No plate is proposed at the moment. Seven drafts of DIA-502 and DIA-506 were rejected on 2026-12-18 and are in this folder's git history. The verdicts and what they mean for the next attempt are in `_KNOWLEDGE/Context/working-with-zo.md`.

The data behind them was checked and stands:

- `parnas.mjs`: which modules must change for each of four decisions in the two designs of Parnas 1972. 14 module changes against 4. Each of the two storage decisions reaches 5 modules in the first design and 1 in the second. The totals are our count.
- `states.mjs`: every order of the three writes in a ticket sale. Charge first leaves two states where the buyer is charged but lacks a seat or a ticket, charge second leaves one, charge last leaves none.
