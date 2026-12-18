# Architecture zoo series

<!--
Purpose: Entry point for the architecture zoo series: what it is, where its direction is written down, the related work it builds on, and what is still open.
Status: draft
Owner: zo
Human id: architecture-zoo-readme
Update trigger: when the direction changes, a chapter is started, or an open item is settled
Last updated: 2026-12-18
-->

Status: direction only. No chapters drafted. Created 2026-12-18.

**Thesis (Zo):** The ultimate purpose of architecture is to understand,
manipulate, and predict the cost of change.

The direction, in Zo's words, is in [planning/PLAN.md](planning/PLAN.md):
the adaptation table, the four parts, the Meadows mapping, the
repository interface example and a possible opening.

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
| [Systems diagrams, DIA-300 to 324](../../_KNOWLEDGE/Diagrams/systems/README.md) | Stock-and-flow plates for Meadows' structures and traps, and Zo's transplanter notation |
| [Meadows Baseline Set](https://claude.ai/artifact/FeChV8nQWKt6JLbmocZ3Si) | Private page, opens only for Zo |

## Working rules

- Zo writes the voice. Wording in the plan is Zo's and is not rewritten.
- Any explainer made for this series is visual first.

## Open items for Zo

1. **Which animals.** The MediumArticle definition allows only Meadows'
   own five species and says not to invent another. This series uses
   architectural species (CSR, CQRS, Saga and so on). Either the series
   gets its own format, or the definition gets an exception.
2. **Which shape.** The same definition fixes five beats for every
   article. The plan rejects giving every animal an identical template.
3. **The opening's count.** It starts with "Two architects", then
   describes a third. Left as written.
4. **Two animals missing from the table.** Transaction Scripts and
   Vertical Slice Architecture appear in the parts, but have no row in
   the adaptation table.

## Changelog

- 2026-12-18: Series created with Zo's direction. No chapters.
