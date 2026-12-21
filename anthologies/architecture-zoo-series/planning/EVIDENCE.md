# Architecture zoo series: evidence

<!--
Purpose: What the series can cite, how far each source was read, and what is still missing.
Status: draft
Owner: zo
Human id: architecture-zoo-evidence
Update trigger: when a source is opened, a claim is added, or a gap is closed
Last updated: 2026-12-18
-->

All sources were opened on 2026-12-18. **Full** means the whole text was
read. **Part** means the passages behind the stated claim were read.

| Source | What it supports | Read |
| --- | --- | --- |
| D. L. Parnas, "On the Criteria To Be Used in Decomposing Systems into Modules", *CACM* 15(12), 1972. https://www.cse.sc.edu/~mgv/csce590f20/ParnasCriteria.pdf | Five changes compared across two designs; the second design's efficiency cost; start from decisions likely to change; a case the second design could not accommodate | Part |
| Garcia-Molina and Salem, "Sagas", 1987. https://www.cs.princeton.edu/research/techreps/598 | Other transactions may see a partial saga; compensation is semantic and may not restore the earlier state; some actions cannot be undone | Part |
| Frederick Brooks, "No Silver Bullet", *IEEE Computer* 20(4), April 1987. https://www.cgl.ucsf.edu/Outreach/pc204/NoSilverBullet.html | Essential difficulty is inherent in software; accidental difficulty is not | Part |
| U.S. SEC, *Knight Capital Americas LLC*, Release 34-70694, 2013. https://www.sec.gov/litigation/admin/2013/34-70694.pdf | A reused flag started old code on the one server of eight that missed an update; over $460 million lost | Part: paragraphs 1, 13 to 18 and 27 |
| npm, "kik, left-pad, and npm", 2016. https://blog.npmjs.org/post/141577284765/kik-left-pad-and-npm | One author withdrew 273 packages; builds that relied on left-pad failed for about two and a half hours | Full |
| Martin Fowler, "Who Needs an Architect?", *IEEE Software*, 2003. https://martinfowler.com/ieeeSoftware/whoNeedsArchitect.pdf | Johnson on the price of making everything easy to change; irreversibility as a driver of complexity, which Fowler credits to Enrico Zaninotto | Full |
| Martin Fowler, "Event Sourcing", 2005. https://martinfowler.com/eaaDev/EventSourcing.html | Rebuilding state from events; external systems cannot tell a replay from real processing | Full |
| Martin Fowler, "CQRS". https://martinfowler.com/bliki/CQRS.html | Reads and writes scale separately; keeping the models consistent; he warns that for most systems CQRS adds risky complexity | Full |
| Martin Fowler, "Microservice Premium", 2015. https://martinfowler.com/bliki/MicroservicePremium.html | Microservices add cost and risk. Cites no data | Full |
| Martin Fowler, "Design Stamina Hypothesis", 2007. https://martinfowler.com/bliki/DesignStaminaHypothesis.html | Effort spent on design keeps later work from slowing down. Fowler says there is no objective proof | Full |
| MacCormack, Lagerström, Dreyfus, Baldwin, HBS Working Paper 15-060, 2015. https://dash.harvard.edu/server/api/core/bitstreams/7312037d-7f8c-6bd4-e053-0100007fdf3b/content | Core membership predicted higher estimated change cost at one firm. Details below | Part |
| Colfer and Baldwin, "The Mirroring Hypothesis", *Industrial and Corporate Change* 25(5), 2016. https://dash.harvard.edu/bitstream/1/33785675/1/colfer,baldwin_mirroring-hypothesis.pdf | Mirroring means that technical dependencies match the ties between the people doing the work. 142 studies. 70% of the descriptive industry and firm studies strongly support mirroring. 56% of the descriptive open collaborative studies do not | Part |
| Menzies, Nichols, Shull, Layman, "Are Delayed Issues Harder to Resolve?", 2016. https://arxiv.org/abs/1609.04886 | No evidence in 171 projects that issues consistently cost more the later they are fixed | Part (abstract) |
| Jimmy Bogard, "Vertical Slice Architecture", 2018. https://jimmybogard.com/vertical-slice-architecture/ | Features touch many layers in a layered design; slices couple within a feature; the pattern needs a team that recognizes code smells | Full |
| Shopify, "Deconstructing the Monolith", 2019. https://shopify.engineering/deconstructing-monolith-designing-software-maximizes-developer-productivity and "Under Deconstruction", 2020. https://shopify.engineering/shopify-monolith | A modular monolith in production: a tax engine replaced, rules for a uniform interface style that added friction and were relaxed, boundaries still incomplete in 2020 | Full |
| Overeem, Spoor, Jansen, Brinkkemper, 2021. https://ar5iv.labs.arxiv.org/html/2104.01146 | 25 engineers interviewed, 19 systems discussed in detail. Five challenges: evolution, learning curve, missing technology, rebuilding projections, privacy. 8 of the 19 systems never change a stored event | Part |
| AWS, "Reducing the Scope of Impact with Cell-Based Architecture". https://docs.aws.amazon.com/wellarchitected/latest/reducing-scope-of-impact-with-cell-based-architecture/what-is-a-cell-based-architecture.html, with the sibling pages cell-design.html, cell-partition.html, cell-migration.html and why-to-use-a-cell-based-architecture.html | Each cell holds a complete workload and a router maps requests to cells. Moving a customer typically means copying the data, switching the authoritative copy, redirecting requests, then deleting the old copy | Part (5 pages of the whitepaper) |
| Temporal, "Workflow Definition". https://docs.temporal.io/workflow-definition | In Temporal, an unsafe change to a running workflow's code fails with a nondeterminism error | Full |
| Hyrum's Law. https://www.hyrumslaw.com | With enough users of an interface, someone will depend on every observable behavior | Full |

## The 2015 study

- **Setting.** The research division of one biopharmaceutical firm: 407 components and 1,157 dependencies.
- **Cost.** Service owners estimated the effort of five operations on a whole application (deploy, upgrade, replace, decommission, integrate) on a six-step scale. Integrating can include modifying the application. 77 applications were usable.
- **Finding.** Membership in the core, the largest group of components that all depend on each other directly or indirectly, predicted higher cost (p = .005). With core membership in the model, the count of direct dependencies did not improve the prediction.
- **Size.** Adjusted R² was 0.18 with control variables alone and 0.26 with core membership added. The controls include whether an application is N-tier, so 0.18 does not mean "no structure".
- **Limits.** One firm, and estimated cost, not recorded cost. Dependencies between applications are treated as running both ways, and the data has one cyclic group, which holds 58 of the 77 applications. Core membership therefore says little about the direction or distance a change travels. The text read was a machine extraction, so every figure is to be checked against the PDF before it is printed.

## Gaps

1. **Transaction Script and Domain Model.** Fowler's 2002 book has to be opened.
2. **Meadows.** Every use of her terms needs a page reference.
3. **Booch.** Search results credited a cost-of-change definition to him. No primary source was found, so the series does not cite it.
4. **Recorded cost.** No study using actual effort has been found.
5. **Other drivers of cost.** Seek evidence about the contribution of people, tests, tooling and organizational conditions alongside structure. The thesis concerns architecture's role, not an exhaustive causal model of every cost.
6. **Comparable implementations.** The refund experiment uses only CSR. The three diagram views are not alternative architectures. A passing sequential test suite does not establish equivalent concurrency or failure behavior.

## Changelog

- 2026-12-19: Added the SEC order on Knight Capital and npm's account of left-pad for Part I.
- 2026-12-18: Clarified the limits of the experimental evidence. Parnas's changeability comparison and the author's correction to circular-shift ordering were independently spot-checked against the original PDF (pp. 1055 to 1057). No new quantitative cost claim is introduced.
- 2026-12-18: Opened the sources known only from search summaries. Removed what could not be opened.
- 2026-12-18: Created.
