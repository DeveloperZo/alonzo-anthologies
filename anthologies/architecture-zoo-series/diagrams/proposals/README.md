# Architecture zoo plates: proposals

One draft is kept as the starting point and is not accepted: `502a-printout`, DIA-502 as a 1970s line-printer listing. Zo called it the best of the set but barely engaging. Six other drafts of DIA-502 and DIA-506 were rejected on 2026-12-18 and are in this folder's git history. The verdicts are in `_KNOWLEDGE/Context/working-with-zo.md`.

Run `node 502a-printout.gen.mjs <out.svg>`. `kwic.mjs` builds the index and `glyphs.mjs` holds the printer's letters.

The data was checked:

- `parnas.mjs`: which modules must change for each of four decisions in the two designs of Parnas 1972. 14 module changes against 4. Each of the two storage decisions reaches 5 modules in the first design and 1 in the second. The totals are our count.
- `states.mjs`: every order of the three writes in a ticket sale. Charge first leaves two states where the buyer is charged but lacks a seat or a ticket, charge second leaves one, charge last leaves none.
