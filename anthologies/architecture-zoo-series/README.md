# Architecture zoo series

<!--
Purpose: Entry point for the architecture zoo series: what it is, where its direction is written down, the related work it builds on, and what is still open.
Status: draft
Owner: zo
Human id: architecture-zoo-readme
Update trigger: when the direction changes, a chapter is started, or an open item is settled
Last updated: 2026-12-18
-->

Status: design, with a first trial of stages 2 and 3. No chapters drafted. One plate proposed. Created
2026-12-18.

**Thesis (Zo):** The ultimate purpose of architecture is to understand,
manipulate, and predict the cost of change.

| File | What it holds |
| --- | --- |
| [planning/PLAN.md](planning/PLAN.md) | The direction Zo posted, word for word |
| [planning/BLUEPRINT.md](planning/BLUEPRINT.md) | Proposed design: the thesis and its limits, the method, Part I in detail, and the stages |
| [planning/EVIDENCE.md](planning/EVIDENCE.md) | Sources, how far each was read, and the gaps |
| [planning/KEYSTONES.md](planning/KEYSTONES.md) | One keystone statement for each chapter, and how far each has been checked |
| [ticket-office/](ticket-office/) | The example program, its tests, the first change, the prediction and the result |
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

1. **The method.** The blueprint proposes a small ticket office program,
   with plates and figures taken from real changes to it.
2. **The opening's count.** It starts with "Two architects", then
   describes a third. Left as written in the plan.
3. **The adaptation table.** Transaction Script and Vertical Slice
   Architecture appear in the parts but have no row.

## Changelog

- 2026-12-18: Added the keystones, the first ticket office version and change, and a draft of DIA-501.
- 2026-12-18: Blueprint rewritten after three rounds of review. Metaphor plates withdrawn.
- 2026-12-18: Added the blueprint and the evidence file.
- 2026-12-18: Series created with Zo's direction. No chapters.
