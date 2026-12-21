# Architecture zoo plates: proposals

A draft of DIA-501, and two of DIA-502 from a finished style exercise. None is accepted.

`501-same-application`: three views of the same CSR ticket office, with the path of one refund rule. The counts describe different units (layers, requests and deployment); they do not compare CSR against independently implemented CQRS or microservices. The edited parts come from `git diff`, and what each request runs, reads and writes from `requests.mjs`. The release of expired holds, which runs before every request, is left out. The generator stops if the program no longer matches the drawing. From this folder: `node requests.mjs ../../ticket-office/csr-change-1 requests.json`, then `node 501-same-application.gen.mjs ../../ticket-office/csr ../../ticket-office/csr-change-1 requests.json 501-same-application.svg`. The PNG is that SVG rendered at 3600 pixels wide.

`502e-decks`: the program as two decks of punched cards, seen from above. The marker went on when the decks were new, so replaced cards break it. Drawn by `cards.py` (numpy and Pillow, with IBM Plex Sans Condensed 400 and 600 saved beside it as `plex400.ttf` and `plex600.ttf`). Which modules change is from the paper. The decks, the module sizes and the number of cards are invented. The red card is punched in Hollerith code with the words printed on it.

`502a-printout`: a 1970s line-printer listing. Zo called it the best of the set but barely engaging. Six other drafts of DIA-502 and DIA-506 were rejected on 2026-12-18 and are in this folder's git history. The verdicts are in `_KNOWLEDGE/Context/working-with-zo.md`.

Run `node 502a-printout.gen.mjs <out.svg>`. `kwic.mjs` builds the index and `glyphs.mjs` holds the printer's letters.

The data was checked:

- `parnas.mjs`: which modules must change for each of four decisions in the two designs of Parnas 1972. 14 module changes against 4. Each of the two storage decisions reaches 5 modules in the first design and 1 in the second. The totals are our count.
- `states.mjs`: every order of the three writes in a ticket sale. Charge first leaves two states where the buyer is charged but lacks a seat or a ticket, charge second leaves one, charge last leaves none.
