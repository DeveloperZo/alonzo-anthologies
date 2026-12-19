# Architecture zoo series

<!--
Purpose: Entry point for the architecture zoo series: what it is, where its direction is written down, the related work it builds on, and what is still open.
Status: draft
Owner: zo
Human id: architecture-zoo-readme
Update trigger: when the direction changes, a chapter is started, or an open item is settled
Last updated: 2026-12-19
-->

Status: design with one observed refund change, a draft opening in the blueprint, proposed plates, and a full first draft of the Part I article. Created
2026-12-18.

**Thesis (Zo):** The ultimate purpose of architecture is to understand,
manipulate, and predict the cost of change.

Keep this thesis verbatim. The series investigates the causes of change
cost, how architectural decisions alter it, and what we can predict before
making a change. The ticket office illustrates the argument; it is not
a universal architecture benchmark.

| File | What it holds |
| --- | --- |
| [planning/PLAN.md](planning/PLAN.md) | The direction Zo posted, word for word |
| [planning/BLUEPRINT.md](planning/BLUEPRINT.md) | Proposed design: the thesis and its limits, the method, Part I in detail, and the stages |
| [planning/EVIDENCE.md](planning/EVIDENCE.md) | Sources, how far each was read, and the gaps |
| [planning/KEYSTONES.md](planning/KEYSTONES.md) | One keystone statement for each chapter, and how far each has been checked |
| [ticket-office/](ticket-office/) | The example program, its tests, the first change with its prediction and result, and two later changes |
| [part-1/](part-1/) | Draft of the Part I article, six sections told through one restaurant kitchen, each point shown in the kitchen and then in software, with eight whiteboard boards |
| [diagrams/proposals/](diagrams/proposals/) | Plates waiting for Zo |

## The four parts

| Part | Question |
| --- | --- |
| I: The Cost of Change | What actually makes software expensive to change? |
| II: Drawing Boundaries | What should have to change together? |
| III: What the System Knows | How does the representation of information affect the cost of change? |
| IV: Surviving the Environment | How does architecture respond when its environment changes without permission? |

## Related work

| Item | What it offers this series |
| --- | --- |
| [MediumArticle definition](../../_META/Definitions/MediumArticle.md) | The repo's format for reading a subject as "a specimen from the systems zoo" |
| [Systems diagrams, DIA-300 to 324](../../_KNOWLEDGE/Diagrams/systems/README.md) | Stock-and-flow diagrams of Meadows' structures and traps, and Zo's proposed change to the notation |
| [Meadows Baseline Set](https://claude.ai/artifact/FeChV8nQWKt6JLbmocZ3Si) | Private page, opens only for Zo |

## Working rules

- Claude drafts and Zo rewrites the final prose. The plan's wording is not changed.
- Any explainer made for this series leads with diagrams.

## Open items for Zo

1. **Part I prose.** Review the draft article in `part-1/`. Meadows' book still needs a page reference.
2. **Comparative specimens.** Demonstrate actual alternative arrangements only when a claim requires them. Fix and test the purchase invariant before comparing concurrency.
3. **Plates.** Review the proposed concepts; none is accepted yet.

## Changelog

- 2026-12-19: Rewrote chapter 1 for a 15-year-old after Zo found the first draft unclear.
- 2026-12-18: Drafted Part I chapter 1 in the whiteboard tutor style Zo chose.
- 2026-12-18: Protected the thesis and CSR tenets, corrected the interpretation of the first experiment, and tightened the narrative direction without changing the four-part plan.
- 2026-12-18: Added the keystones, the first ticket office version and change, and a draft of DIA-501.
- 2026-12-18: Blueprint rewritten after three rounds of review. Metaphor plates withdrawn.
- 2026-12-18: Added the blueprint and the evidence file.
- 2026-12-18: Series created with Zo's direction. No chapters.
