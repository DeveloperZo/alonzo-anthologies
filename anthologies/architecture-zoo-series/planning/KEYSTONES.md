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

> The art of architecture is about dictating and controlling the cost of change.

| Check | Result |
| --- | --- |
| Source | Partly. Parnas shows a design deciding how many modules a change reaches. In the 2015 study of one firm, adding structure to the model raised the share of estimated cost it explained from 18 to 26 percent |
| Program | Partly. One refund rule stayed in one layer of three, and the whole program still had to ship |
| Counterexample | "Dictating" goes too far. Parnas also describes a change his better design could not accommodate. Nobody dictates which change arrives |

Proposed wording, for Zo to accept or refuse:

> Architecture decides where the cost of a change lands. It does not decide which change arrives.

## Part I: The Cost of Change

| Chapter | Role | Statement | Source | Program | Where it stops being true |
| --- | --- | --- | --- | --- | --- |
| 1. Architecture as a system | Perspective | An architecture shows itself when the application is asked to become something different. | Parnas compares two designs by the changes asked of them | Yes, DIA-501 | Load and failure can reveal it too, with no change asked |
| 2. Defining change and its cost | Ground | "Easy to change" means nothing until you name the change. | Parnas: the count depends on which of five changes is asked | Not yet, only one change made | A program small enough to be cheap for any change |
| 3. Dependencies as pathways | Ground | An import shows one way a change can travel. Shared data is another. | None | Yes. `services/report.mjs` changed, and neither it nor `services/ticket.mjs` imports the other | Reworded. The first version counted only imports |
| 4. CSR | Expand | Layers can make it cheap to replace a layer and expensive to add a field. | In part. Bogard, for the second half | Not yet | A field that only one layer uses |
| 5. Transaction Scripts and Domain Models | Expand | Rules that interact have to meet somewhere. The design chooses where. | None. Fowler's 2002 book is not opened | Not yet | Rules that never interact |
| 6. Structural and incidental complexity | Perspective | Two copies that match today are not yet one rule. | None | Not yet | Copies generated from a single source |

## Part II: Drawing Boundaries

| Chapter | Role | Statement | Source | Program | Where it stops being true |
| --- | --- | --- | --- | --- | --- |
| 1. Business and technical boundaries | Ground | A module boundary is a bet about what will change together. | Parnas: start from decisions likely to change | Not yet | Boundaries set by law or contract |
| 2. Modular Monoliths | Ground | A boundary that nothing enforces is a folder. | In part. Shopify's boundaries were still incomplete in 2020 | Not yet | A team whose habits do the enforcing |
| 3. Microservices | Expand | Separate deployment buys independence only while the contract stays compatible. | None | Not yet | Services released together on purpose |
| 4. Vertical Slice Architecture | Expand | Slicing by feature moves coupling inside the feature. It does not remove it. | Bogard | Not yet | Features that share nothing |
| 5. Organizational independence | Perspective | When a change crosses teams, part of its cost is agreement. | In part. Colfer and Baldwin link structure to working ties, not to the cost of agreeing | Not yet | Changes that a standing agreement already covers |
| 6. Maintaining and crossing boundaries | Perspective | A boundary costs something even on the days nothing changes. | Parnas: the second design's efficiency cost | Not yet | Boundaries that vanish when the program is built |

## Part III: What the System Knows

| Chapter | Role | Statement | Source | Program | Where it stops being true |
| --- | --- | --- | --- | --- | --- |
| 1. Current-state persistence | Ground | A row updated in place forgets what it replaced. | None | Yes. A cancelled seat reads `free`, like a seat never sold | Reworded. An audit table can remember, but the row cannot |
| 2. CQRS | Expand | Two models can change separately, and something has to keep them consistent. | Fowler | Not yet | Two models over one table |
| 3. Event Sourcing | Expand | Stored events let you ask new questions of old facts, and make the shape of those facts hard to change. | Fowler; Overeem and others | Not yet | Questions about facts that were never recorded |
| 4. Authoritative and derived information | Ground | A derived value can be worked out again. An authoritative one has nothing to be worked out from. | Fowler, rebuilding state from events | Yes. The report worked out refunds from ticket totals until the new rule made the refunded amount a fact to store | Reworded. The first version said derived data may be wrong for a while, which a ledger would not allow |
| 5. Concurrency and consistency | Perspective | Split the data across two commits and there is a moment when the halves can disagree. | Garcia-Molina and Salem | Not yet. A small model, `../diagrams/proposals/states.mjs`, shows it, but the ticket office does not | A single commit covering both |
| 6. Forgetting and remembering | Perspective | When a buyer asks to be forgotten, every copy is another place to look. | Overeem and others, privacy | Not yet | Reworded. One cascading delete can handle the copies it knows about |

## Part IV: Surviving the Environment

| Chapter | Role | Statement | Source | Program | Where it stops being true |
| --- | --- | --- | --- | --- | --- |
| 1. Sagas and durable workflows | Ground | Undoing a step is new work. It does not return the system to the past. | Garcia-Molina and Salem | Yes. A cancelled sale stays in the report, and the buyer does not get the fee back. This is one program, not a saga | Steps nobody else has seen |
| 2. Failure propagation | Ground | Failure travels through what is running, which may not match what the code imports. | None | Not yet | A program with one process and no outside calls |
| 3. Bulkheads and cells | Expand | A cell does not prevent a failure. It limits how many customers share it. | AWS | Not yet | Failures in what the cells share, such as the router |
| 4. Capacity, geography and demand | Expand | More traffic is a change that nobody had to ask for. | None | Not yet | Traffic the design was built to take |
| 5. Adaptation and overengineering | Perspective | Flexibility is paid for whether or not the change ever comes. | Johnson, quoted by Fowler | Not yet | Flexibility that comes free with the language or platform |
| 6. When to change species | Perspective | Moving to a new architecture is a change too, and the old one sets its price. | None | Not yet | A program small enough to write again |

## Where this stands

| | Part I | Part II | Part III | Part IV | Total |
| --- | --- | --- | --- | --- | --- |
| Passed all three checks | 1 | 0 | 1 | 1 | 3 |
| Passed two | 2 | 3 | 5 | 2 | 12 |
| Passed only the counterexample | 3 | 3 | 0 | 3 | 9 |

Part II has no program check at all. The ticket office has no module
boundaries, services or slices yet.

## Changelog

- 2026-12-18: Created. Reworded after the counterexample check, then again after an outside review that also removed four stretched sources.
