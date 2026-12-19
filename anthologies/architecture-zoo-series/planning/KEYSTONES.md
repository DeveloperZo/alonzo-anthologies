# Architecture zoo series: keystone statements

<!--
Purpose: The statements each chapter is built around, and how far each has been checked.
Status: draft
Owner: zo
Human id: architecture-zoo-keystones
Update trigger: when a statement changes, or a check is passed or failed
Last updated: 2026-12-18
-->

Six statements for each part, one for each chapter. In every part, two
**ground** the story in a fact, two **expand** it, and two give
**perspective** on it.

## The three checks

1. **Source.** A source listed in `EVIDENCE.md` supports it.
2. **Program.** The ticket office in `../ticket-office/` shows it.
3. **Counterexample.** It was attacked with the strongest case against it, and reworded where the attack landed. The last column gives the limit that was left. All 24 have been through this one.

A check counts only when the support is direct. "In part" does not count. "Not yet" means the check has not been done, not that it failed.

## The series

> The ultimate purpose of architecture is to understand, manipulate, and predict the cost of change.

| Check | Result |
| --- | --- |
| Source | Partly. Parnas shows how different decompositions change the work required by particular changes. The 2015 study connects structure with estimated effort at one firm; structure explains only part of the variation |
| Program | Partly. The refund change affected three service files. The report shared a business assumption with the cancellation operation. All eleven requests are in one deployment unit. This is one implementation, not a comparative cost measurement |
| Counterexample | Structure alone does not determine effort or which change arrives. Two teams can experience different costs for the same change. A pattern can remove avoidable work without necessarily incurring a compensating cost elsewhere |

Keep Zo's thesis as written. The chapter tests understanding (why the work
was necessary), manipulation (what an altered arrangement changes) and
prediction (what the forecast gets right or wrong).

## Part I: The Cost of Change

| Chapter | Role | Statement | Source | Program | Where it stops being true |
| --- | --- | --- | --- | --- | --- |
| 1. Architecture as a system | Perspective | A change reveals what an architectural arrangement requires to move and what can remain undisturbed. | Parnas compares two designs by the changes asked of them | Yes, in one specimen: DIA-501 | Load and failure are environmental changes; this is not a comparison of implementations |
| 2. Defining change and its cost | Ground | The cost of changing a system depends on the particular change and requirements. | Parnas: the count depends on which of five changes is asked | Not yet, only one change made | A program small enough to be cheap for any change |
| 3. Dependencies as pathways | Ground | Change can travel through imports, contracts, shared meanings, runtime dependencies, deployment and ownership. | None | In part. The report and ticket services share a semantic dependency; other paths are not tested | Reworded. The first version counted only imports |
| 4. CSR | Expand | Separating responsibilities may localize changes. A new field may involve multiple responsibilities if they actually need it. | In part. Bogard, for the second half | Not yet | A field that only one layer uses |
| 5. Transaction Scripts and Domain Models | Expand | Interacting business rules must be coordinated; their placement affects how future rule changes propagate. | None. Fowler's 2002 book is not opened | Not yet | Rules that never interact |
| 6. Structural and incidental complexity | Perspective | Matching calculations may represent either one shared rule or distinct rules that happen to agree today. | None | Not yet | Copies generated from a single source |

## Part II: Drawing Boundaries

| Chapter | Role | Statement | Source | Program | Where it stops being true |
| --- | --- | --- | --- | --- | --- |
| 1. Business and technical boundaries | Ground | A module boundary is a bet about what will change together. | Parnas: start from decisions likely to change | Not yet | Boundaries set by law or contract |
| 2. Modular Monoliths | Ground | A module boundary reduces coupling only if the permitted dependencies are understood and maintained. | In part. Shopify's boundaries were still incomplete in 2020 | Not yet | A team whose habits do the enforcing |
| 3. Microservices | Expand | Separate deployment allows independent releases where contracts, state and operational dependencies permit them. | None | Not yet | Services released together on purpose |
| 4. Vertical Slice Architecture | Expand | Feature organization can localize use-case changes without removing coupling through shared rules and facts. | Bogard | Not yet | Features that share nothing |
| 5. Organizational independence | Perspective | When a change crosses teams, part of its cost is agreement. | In part. Colfer and Baldwin link structure to working ties, not to the cost of agreeing | Not yet | Changes that a standing agreement already covers |
| 6. Maintaining and crossing boundaries | Perspective | A boundary costs something even on the days nothing changes. | Parnas: the second design's efficiency cost | Not yet | Boundaries that vanish when the program is built |

## Part III: What the System Knows

| Chapter | Role | Statement | Source | Program | Where it stops being true |
| --- | --- | --- | --- | --- | --- |
| 1. Current-state persistence | Ground | A row updated in place forgets what it replaced. | None | Yes. A cancelled seat reads `free`, like a seat never sold | Reworded. An audit table can remember, but the row cannot |
| 2. CQRS | Expand | Separate read/write models can evolve independently where their contracts support it; independently maintained representations require consistency management. | Fowler | Not yet | Separate models can share the same authoritative store and need not entail asynchronous synchronization |
| 3. Event Sourcing | Expand | Stored events let you ask new questions of old facts, and make the shape of those facts hard to change. | Fowler; Overeem and others | Not yet | Questions about facts that were never recorded |
| 4. Authoritative and derived information | Ground | A derived value can be reconstructed from sufficient retained inputs. Authority names the source used to resolve a particular business fact, not whether it was ever calculated. | Fowler, rebuilding state from events | In part. The ticket office used stored ticket totals to infer refunds; it now records the requested amount after successful simulated refunds. Other authoritative representations are possible | Reworded. The first version said derived data may be wrong for a while, which a ledger would not allow |
| 5. Concurrency and consistency | Perspective | Split the data across two commits and there is a moment when the halves can disagree. | Garcia-Molina and Salem | Not yet. A small model, `../diagrams/proposals/states.mjs`, shows it, but the ticket office does not | A single commit covering both |
| 6. Forgetting and remembering | Perspective | When a buyer asks to be forgotten, every copy is another place to look. | Overeem and others, privacy | Not yet | Reworded. One cascading delete can handle the copies it knows about |

## Part IV: Surviving the Environment

| Chapter | Role | Statement | Source | Program | Where it stops being true |
| --- | --- | --- | --- | --- | --- |
| 1. Sagas and durable workflows | Ground | Compensation is another committed operation and may not erase the consequences of the first. | Garcia-Molina and Salem | In part. Cancellation is a new business action; the sale remains in the report and the fee may be retained. No saga has been implemented | Steps nobody else has seen |
| 2. Failure propagation | Ground | Failure travels through what is running, which may not match what the code imports. | None | Not yet | A program with one process and no outside calls |
| 3. Bulkheads and cells | Expand | A cell-local failure can have a smaller blast radius when the workloads and resources are isolated. | AWS | Not yet | Failures in what the cells share, such as the router |
| 4. Capacity, geography and demand | Expand | Workload changes can expose constraints without a change to the code or business rule. | None | Not yet | A workload increase within provisioned capacity may require no intervention |
| 5. Adaptation and overengineering | Perspective | Some adaptations incur ongoing or upfront cost even if the expected change never comes. | Johnson, quoted by Fowler | Not yet | Flexibility that comes free with the language or platform |
| 6. When to change species | Perspective | Changing the architecture itself has a cost influenced by the existing arrangement, migration requirements and guarantees. | None | Not yet | A program small enough to write again |

## Where this stands

The table records direct, partial and missing support for the individual
statements. Do not turn it into a pass-rate score: a conceptual example,
a program that implements the property, and a documented production case
answer different questions.

Part I has one observed refund change in CSR, not comparative specimens.
Part II has no program comparison. Part III has a limited current-state
example, not event sourcing or CQRS. Part IV has no distributed workflow
or isolated cells. The concurrency failure in the ticket office must be
resolved before comparing that property.

## Changelog

- 2026-12-18: Restored Zo's exact thesis, replaced unsupported absolutes with testable claims, and corrected the evidence grades for one implementation.
- 2026-12-18: Created. Reworded after the counterexample check, then again after an outside review that also removed four stretched sources.
