# Architecture zoo plates: proposals

Four drafts of two plates for Zo to accept or reject. None is accepted. Run `node <name>.gen.mjs <out.svg>` (fonts are fetched once and embedded).

| File | Plate | Tradition |
| --- | --- | --- |
| `502d-cornerstone` | DIA-502 | Aaron Douglas's silhouettes, cut as a protest linocut |
| `502c-weaving` | DIA-502 | Bauhaus weaving workshop |
| `506a-changes` | DIA-506 | Seventeenth-century bell-ringing book |
| `506c-three-inks` | DIA-506 | Printer's progressive proof |

| Plate | Claim | Basis | Leaves out |
| --- | --- | --- | --- |
| DIA-502 | Four decisions reach 14 modules in Parnas's first design and 4 in his second. The two storage decisions make 10 of the 14 and 2 of the 4 | Parnas 1972. The totals are our count of the modules the paper says must change (`parnas.mjs`) | Sorting once up front, which has no count for the first design. The order of the shifts, which the second design fails to hide |
| DIA-506 | Charge first leaves two states where the buyer is charged but lacks a seat or a ticket, charge second leaves one, charge last leaves none | Every order and state listed by `states.mjs`, not measured on a running system | Card authorization, and how a half-finished sale is finished or undone |

The generators stop with an error if the drawn counts differ from the data.

Checked: the row order in `506a-changes` is the one printed in Tintinnalogia (1668), Project Gutenberg 18567.
Not checked: nobody who knows the tradition has looked at the head in `502d-cornerstone`. That should happen before print.

Rejected, and kept only in this folder's git history: the first pair of plates, and a line-printer listing of DIA-502 that was accurate but barely engaging.
