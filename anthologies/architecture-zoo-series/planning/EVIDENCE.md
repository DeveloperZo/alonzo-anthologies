# Architecture zoo series: evidence

<!--
Purpose: What the series can cite, how far each source was read, and what is still missing.
Status: draft
Owner: zo
Human id: architecture-zoo-evidence
Update trigger: when a source is opened, a claim is added, or a gap is closed
Last updated: 2026-12-18
-->

No source goes into prose until it has been opened in full. **Read** means
the text was opened on 2026-12-18. **Partly read** means an abstract, or a
machine extraction of part of it. **Found** means only a search summary was
seen.

## Sources

| Source | What it supports | State |
| --- | --- | --- |
| Martin Fowler, "Who Needs an Architect?", *IEEE Software*, July/August 2003. https://martinfowler.com/ieeeSoftware/whoNeedsArchitect.pdf | Architecture as what people perceive as hard to change; Johnson on the price of making everything easy to change; removing irreversibility | Read |
| MacCormack, Lagerström, Dreyfus, Baldwin, "A Methodology for Operationalizing Enterprise Architecture and Evaluating Enterprise IT Flexibility", HBS Working Paper 15-060, 2015. https://dash.harvard.edu/server/api/core/bitstreams/7312037d-7f8c-6bd4-e053-0100007fdf3b/content | Coupling and the cost of change, measured (below) | Partly read |
| Menzies, Nichols, Shull, Layman, "Are Delayed Issues Harder to Resolve?", 2016. https://arxiv.org/abs/1609.04886 | No evidence, across 171 projects, that issues always cost more the later they are fixed. A warning against quoting the rising cost curve as law | Partly read (abstract) |
| Martin Fowler, "Design Stamina Hypothesis", 2007. https://martinfowler.com/bliki/DesignStaminaHypothesis.html | Design effort pays back in later speed. Fowler says there is no objective proof | Read |
| Martin Fowler, "Microservice Premium", 2015. https://martinfowler.com/bliki/MicroservicePremium.html | Microservices add cost and risk that only a complex system repays. Cites no data | Read |
| Martin Fowler, "Event Sourcing", 2005. https://martinfowler.com/eaaDev/EventSourcing.html | Rebuilding state from events; external systems cannot tell a replay from the real thing | Read |
| Martin Fowler, "CQRS". https://www.martinfowler.com/bliki/CQRS.html | For most systems CQRS adds risky complexity | Found |
| Overeem, Spoor, Jansen, Brinkkemper, "An Empirical Characterization of Event Sourced Systems and Their Schema Evolution", 2021. https://arxiv.org/abs/2104.01146 | Interviews with 25 engineers about 19 systems; schema evolution among the hardest problems | Found |
| D. L. Parnas, "On the Criteria To Be Used in Decomposing Systems into Modules", *CACM* 15(12), 1972. https://www.cse.sc.edu/~mgv/csce590f20/ParnasCriteria.pdf | Hiding decisions likely to change | Found |
| Colfer and Baldwin, "The Mirroring Hypothesis", 2016. https://dash.harvard.edu/bitstream/1/33785675/1/colfer,baldwin_mirroring-hypothesis.pdf | Mirroring is common inside firms, not universal, and not supported by studies of open collaborative projects | Found |
| Garcia-Molina and Salem, "Sagas", 1987. https://www.cs.princeton.edu/research/techreps/598 | Compensating transactions in place of one long transaction | Found |
| AWS, "Reducing the Scope of Impact with Cell-Based Architecture". https://docs.aws.amazon.com/wellarchitected/latest/reducing-scope-of-impact-with-cell-based-architecture/what-is-a-cell-based-architecture.html | Cells and the router they share | Found |
| Jimmy Bogard, "Vertical Slice Architecture", 2018. https://jimmybogard.com/vertical-slice-architecture/ | Low coupling between slices, high coupling within one | Found |
| Frederick Brooks, "No Silver Bullet", 1986. https://www.cs.dartmouth.edu/~cs50/Reading/NoSilverBullet.pdf | Essential and accidental difficulty, the nearest ancestor of structural and incidental | Found |
| Hyrum's Law. https://www.hyrumslaw.com | With enough consumers, every observable behavior is depended on | Found |

## The one measured study so far

Working Paper 15-060 is the closest thing found to a test of the thesis.

- **Setting.** The research division of one biopharmaceutical firm: 407 components and 1,157 dependencies. 272 components sat in the main connected flow, 135 were peripheral.
- **Cost.** Service owners estimated effort for five kinds of change, on a six-step scale. 77 applications were usable.
- **Finding.** Being in the tightly connected core predicted higher cost (p = .005). Counting direct dependencies added nothing once that was known.
- **Size of the effect.** Adjusted R² was 0.18 with the controls alone and 0.26 with core membership added.
- **Limits.** One firm, and costs estimated by survey, not recorded.

Before any figure is printed, check it against the PDF. The text was
machine-extracted and the regression coefficients did not survive, so none
are given here. The paper's own count of core applications in the sample
also differs between a table (58) and the text (59).

## Gaps

1. **Booch's definition.** The wording varies between secondary sources. Find it in Booch's own writing or credit it with that caveat.
2. **Mirroring.** Secondary sources disagree on how many studies the review covered (102 or 142). Take the number from the published paper.
3. **Meadows.** Every use of her terms needs a page reference from the book.
4. **No source yet** for the modular monolith, bulkheads, durable workflows, or changing a saga while it is running.
5. **Recorded cost.** Look for a study that used actual effort, not estimates. A search for Sturtevant's work on architectural complexity did not return the paper itself.
6. **Against the thesis.** Look for evidence that architecture mattered little compared with people, tests or tooling.

## Changelog

- 2026-12-18: Created.
