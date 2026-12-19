# Architecture zoo plates: proposals

Two drafts for Zo to accept or reject. Run `node <name>.gen.mjs <out.svg>`.

| Plate | Claim | Basis | Leaves out |
| --- | --- | --- | --- |
| DIA-502, Who Has to Know | Decisions 1 to 4 reach 14 modules in Parnas's first design and 4 in his second. Ten of the 14 come from the two storage decisions | Parnas 1972. The totals are our count of the modules the paper says must change. Dashed ends are inferred | His warning that the second design runs slower if every function is a real procedure call |
| DIA-506, The Corners of a Sale | Each extra commit adds a half-finished state. Only the two sequences that charge last never leave a buyer charged without both a seat and a ticket | Enumerated by `states.mjs`, not measured on a running system | Card authorization, and recovery by compensation or an outbox |

`frame.mjs` and `flow.mjs` are adapted from the kitchen plates in
`_KNOWLEDGE/Diagrams/proposals/kitchen/`.
