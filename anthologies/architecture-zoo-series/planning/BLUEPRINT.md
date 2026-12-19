# Architecture zoo series: blueprint

<!--
Purpose: The working design of the series: the thesis and its limits, the method, Part I in detail, and the stages of work.
Status: draft
Owner: zo
Human id: architecture-zoo-blueprint
Update trigger: when a stage closes, a chapter changes its job, or a plate concept is approved or rejected
Last updated: 2026-12-18
-->

[PLAN.md](PLAN.md) is the direction Zo posted, word for word. This file is
Claude's proposal for carrying it out. Columns and quotations taken from the
plan are marked as the plan's. Other quotations are from the source named.
Cited lines come from the sources in [EVIDENCE.md](EVIDENCE.md), which says
how far each was read. Everything else is Claude's proposal or reasoning.

## 1. The thesis: purpose, prior work and limits

> The ultimate purpose of architecture is to understand, manipulate, and predict the cost of change.

Understand why a change costs what it does. Manipulate the arrangement to
change that cost. Predict which parts will move and which guarantees will
hold before the work begins.

Architecture can make a change cheaper, more expensive, safer or riskier.
It can shift work between people or stages of delivery, or remove it.
Cost is not determined by structure alone, and knowing the structure does
not tell us which change comes next.

Others have made parts of this argument, and Part I has to credit them:

- **Parnas, 1972.** He compared two designs of one small program by listing five decisions likely to change and saying which modules each change would touch.
- **Johnson, quoted by Fowler, 2003.** Making one thing easy to change makes the whole system a little more complex. Making everything easy to change makes it very complex.
- **MacCormack and colleagues, 2015.** They tested whether the structure of one firm's systems predicted the effort its service owners estimated for changes.

Three qualifications govern the comparisons. They are not replacements for the thesis:

| Claim in the plan | Limit | Basis |
| --- | --- | --- |
| "Ultimate purpose" | Compare designs against the same functional and nonfunctional requirements. Correctness, security, availability and performance are constraints, not expendable benefits. Load and failure are also environmental changes. | Reasoning |
| "None makes all change cheaper" | The plan describes characteristic tradeoffs, not a conservation law. An intervention may eliminate avoidable cost. If the copies must always agree, merging them makes later changes cheaper at almost no cost. If they may need to differ, merging ties their callers together. Part I chapter 6 tests this | Reasoning |
| "Predict" | Structure helps predict exposure and necessary work. It does not alone determine effort, time or risk. In the 2015 study (77 applications, one firm, estimated effort), one fact was added to the statistical model: whether an application belongs to the largest group of mutually dependent components. The share of variation the model explains (adjusted R²) rose from 0.18 to 0.26. The study treats links between applications as running both ways, so it says little about the direction in which a change travels | Reasoning, with figures from HBS 15-060 |

## 2. The method

Each chapter starts from a change to a system the reader already knows. It
shows what the change touches, then introduces another arrangement that
handles that change differently. The animals emerge through the investigation rather than a fixed sequence of
reference cards. The ticket office serves the argument; the argument is not
limited to what a small program can demonstrate. Use documented cases or
explicitly reasoned examples where they are better evidence.

### The questions

| Question | From | What answers it |
| --- | --- | --- |
| Which pieces have to move? | Plan, opening | The counts below |
| Which can remain still? | Plan, opening | Modules and contracts not touched |
| Who must pay for the difference? | Plan, opening | An ownership map: which owners a change crosses |
| What does the arrangement cost when nothing changes? | Plan, "cost of maintaining the architecture" | Argued from sources |
| Can the change be undone? | Fowler 2003, citing Zaninotto on irreversibility | Argued, case by case |

### What cost means

Track implementation, coordination, verification, deployment and migration,
risk and reversibility separately. Also track what the arrangement costs to
maintain if the anticipated change never comes. Counts show what was touched,
not how much effort that represents. Compare like units.

### What we hold constant

Architectural decisions address different questions: code responsibilities,
business behavior, modularity, deployment, read/write models, state,
coordination and failure isolation. They can coexist.

Habitat means the concrete operating conditions: business-rule complexity,
traffic, data volume, team independence, concurrency, geography and exposure
to failure. Small, medium and large describe those conditions, not maturity.
Domesticated means comparatively controlled; wild means less predictable.
Name the relevant pressures, not an animal's rank.

Keep business requirements and guarantees the same. Before attributing a
weakness to a pattern, try to fix it within that pattern. Distinguish an open
decision from a required decision the pattern cannot express, and both from
a broken implementation. If the alternative changes the guarantees, such as
allowing stale data or delayed completion, name the tradeoff.

### CSR: the reference specimen

Controllers interact with callers. Services implement application operations
and business coordination. Repositories expose contracts over logical data
sources (direct, composite or virtual), including concurrency, transaction
coordination and other persistence guarantees where appropriate.

The business decides which collaborations are legitimate. Pairing services
with their named repositories can make extra dependencies explicit. CSR
does not require thin CRUD, exclusive data ownership, one repository per
service, synchronous calls, one database or one deployment unit. Contracts
express guarantees; the implementation must be capable of enforcing them.

### The pathways of change

An import is one path through which a change can travel. Contracts, shared
business meanings, runtime dependencies, shared deployments and relationships
between teams are others.

The ticket office's report changed without importing the ticket
service. The two depended on the same meaning of a cancelled ticket.

### The example system

The example is a ticket office: a small program that sells seats for live events. The initial CSR version and
refund change exist. Other versions follow only where a chapter requires
a genuine comparison.

Parnas counted modules, which he defined as responsibility assignments. The
series follows this where modules are comparable. Declare modules and
contracts before applying changes, and map files to them. Layers, use cases,
modules and deployable units are not interchangeable. Each change is reported as separate counts, not combined
into one score:

- existing modules modified, and modules added
- contracts changed, and whether the change breaks callers
- data migrations
- existing conditions edited, and conditions added, where a condition is one place the code chooses between behaviors: a branch of an `if` or `switch`, a row in a lookup table, or a class selected by its type. Each part of a compound test counts separately
- units that must be released together, from Part II on, where versions have more than one unit

### What it can show

| Change in the plan | In the ticket office | What the program can show |
| --- | --- | --- |
| New business rule | Refunds depend on who cancelled, time before the event, and fees | All the counts |
| Replacement of technology | PostgreSQL is replaced by DynamoDB. This is a hard case, because the data model changes too. Replacing it with another relational database is run as the easy case | The code and contract changes. Data migration and cutover are described, not counted |
| New regulatory requirement | A buyer asks for their personal data to be erased, while sales records must be kept | All the counts |
| New geographical market | A second country, with its own currency and tax | Code changes only. Data residency and local payment methods are out of scope |
| Failing dependency | The payment provider times out and the outcome is unknown | Behavior under an injected timeout |
| Increase in demand | Many buyers compete for the seats of one event | Behavior under a stated load: double sales, lock waits, response time |
| Reorganization of teams | Sales and venue management get separate owners | Changes that cross owners. This stands in for coordination and does not measure it |

### Controls

Whoever writes the versions could shape them to suit the changes, and so
the thesis. These steps reduce that risk:

- Establish applicable business invariants and guarantees before freezing a specimen. Competing versions must pass the same relevant behavior, concurrency, failure and contract checks. A passing suite demonstrates the cases exercised, not complete equivalence or production readiness.
- One implementation drawn from several perspectives is not a comparative implementation. Compare actual arrangements under equal constraints and use comparable units of observation.
- The initial specimen passes its sequential suite but fails simultaneous purchases of one hold (see `../ticket-office/RESULT-1.md`). Preserve the original experiment; correct the invariant before comparing concurrency or failure properties. This is an implementation defect, not a CSR limitation.
- The first versions are written and frozen before any change is applied. A separate Claude agent declares the modules and contracts, then writes the versions, from the behavior tests and a one-paragraph description of each style. For DIA-504 the description also says who controls the transaction.
- A second agent, told to argue for each style, reviews that version before it is frozen. It is not a substitute for a practitioner, and the chapter says so.
- Neither agent is shown the plan, this file or the list of changes.
- The predictions are committed after the freeze and before the changes are applied.
- Where relevant, test an adverse case for the featured arrangement. Do not manufacture a failure when its commitments do not imply one.
- If available, include a change selected after the freeze and report that result separately; it reduces the opportunity to design for that case.
- Wrong predictions are published. Distinguish direct program observations, documented cases and reasoned predictions; do not award a program check for an arrangement not implemented.

A small program cannot show costs that appear only at scale. Claims about
production cite a source. Begin writing from evidence already available;
commission additional experiments only when they can change the argument.

## 3. The adaptation table, with costs added

The first two columns are the plan's. The third is Claude's addition.

| Adaptation | Change it attempts to make less costly | What it costs | Source for the cost |
| --- | --- | --- | --- |
| CSR | Changing an implementation responsibility | A change that requires all three responsibilities to change can touch all three layers; the pattern does not require that for every new field | Bogard 2018 argues for a rival grouping; the qualification is reasoning, not a measured comparison |
| Domain Model | Changing interacting business rules | Modeling and mapping behavioral state may introduce work; shared procedural policies may achieve the same result for some rules | Reasoned; Fowler's 2002 book not yet opened |
| Transaction Script | Changing or adding a single application operation | Interacting rules require sharing, repetition or coordination across operations | Reasoned; test with shared policies |
| Modular Monolith | Changing a business capability | Boundaries need tools and sustained work to enforce. In 2020 almost no Shopify component had a complete boundary. Modules still ship as one unit | Shopify 2019 and 2020 |
| Microservices | Independently releasing and operating a capability | A premium in cost and risk, which Fowler thinks only a sufficiently complex system justifies. He lists automated deployment, monitoring, handling failure and eventual consistency. Services can be released separately only while their contracts stay compatible | Fowler 2015, who gives no data. The last sentence is reasoning |
| Vertical Slice Architecture | Changing a use case without changing unrelated use cases | Shared facts and rules still require deliberate placement and coordination | Bogard 2018; tradeoff to test |
| CQRS | Changing or scaling read and write representations independently | Separate models add maintenance; independently maintained representations need synchronization. Asynchronous projections may lag | Fowler, "CQRS" |
| Event Sourcing | Reconstructing state and deriving new historical representations | Changing the shape of stored events is hard, because their schema is implicit and the store is often immutable. Rebuilding projections and protecting personal data are also difficult | Overeem 2021, 25 engineers interviewed |
| Saga | Recovering from incomplete business operations | Other transactions can see a half-finished saga. Compensation may not restore the earlier state, and some actions cannot be undone. In Temporal, workflow code can change only in limited ways while instances run | Garcia-Molina and Salem 1987. Temporal's documentation for the last point |
| Cell-Based Architecture | Containing the consequences of workload and infrastructure changes | A router that every request depends on, and data migration when customers move between cells. Each cell also needs spare capacity, deployment and monitoring | AWS. The last sentence is reasoning |

Transaction Script and Vertical Slice Architecture are included because the
plan treats them explicitly. The table is an investigation map, not a ranking.

## 4. Part I: what actually makes software expensive to change?

Topics and order are the plan's. Parts II to IV stay at the plan's outline
until Part I has shown whether the method works.

| # | Topic in the plan | What the chapter does |
| --- | --- | --- |
| 1 | Architecture as a system | The same application: describes the ticket office three ways, follows the refund rule, and distinguishes architectural dimensions rather than comparing pattern costs |
| 2 | Defining change and its cost | The price of change: presents Parnas's comparison and the unnecessary ordering guarantee in his second design. Introduces the cost profile and three abilities |
| 3 | Dependencies as pathways through which change propagates | Where change travels: contrasts potential paths with actual edits, including the report's semantic dependency. Reports the 2015 study and its limit: estimated whole-application change effort, not directional traces |
| 4 | CSR as our reference animal | The reference animal: tests database replacement and a field addition under the established CSR definition, without presuming every layer must move |
| 5 | Transaction Scripts and Domain Models | Where rules live: adds interacting refund rules shared by quoting, cancelling and exchanging. Compare competent shared procedural policies with controlled domain-state transitions |
| 6 | Understanding the difference between structural and incidental complexity | The cost of flexibility: separates requirements from complexity introduced by the arrangement or implementation. Test duplicate fee calculations and potentially divergent meanings, then one commit versus two independently committed stores. Close on cost-of-change reasoning, not a universally better structure |

## 5. Plates for Part I

The first concepts were metaphors and are withdrawn. The repo's plate rule
says to draw the thing itself when it can be drawn. Each plate below shows
the modules or states that a specific change touches. DIA-502 can be drawn
now. The others need the ticket office, and each claim is a prediction until
the code confirms it. A claim the code contradicts is replaced by the result.

| Plate | Claim | What is drawn |
| --- | --- | --- |
| DIA-501 | **Drawn.** Three service files changed; two commands and two queries were affected in the traced session; the whole program is one deployable unit. The grouping prediction was wrong, but these are different views of one implementation, not comparative costs. See `../ticket-office/RESULT-1.md` | The eleven requests the program answers and the records they share, arranged three ways, with the path of the change marked |
| DIA-502 | Three of Parnas's five changes reach more modules in his first design, and he calls a fourth difficult there. A further case he gives would change the definitions in his second design | Both designs, one row per change, with the affected modules marked. The further case marks a changed definition, not a module count |
| DIA-503 | Prediction to test, not an assumed result: which structural, contractual and semantic paths explain the actual changes better than raw reachability? | Three numbers for every change in Part I: direct dependents, modules reachable and modules changed. For each change, also the direct dependents that did not change and the changed modules that were not direct dependents. One change is drawn on the dependency graph |
| DIA-504 | Prediction conditional on repository contracts and equal guarantees: an atomic persistence operation may preserve service code across a storage replacement. Check both versions' purchase invariant; external payment is not automatically atomic with either database | Every repository operation, marked changed or unchanged, for the easy and the hard replacement. The seat purchase is drawn in two forms: the service controls the transaction, or the repository makes one atomic call |
| DIA-505 | Prediction to test: controlled domain-state transitions may localize interacting rule changes. Scripts may share policies and constrain mutation. If the same pattern maintains the guarantees equally well, report that | For each rule added, in both versions: modules modified and added, and conditions edited and added. If the difference does not appear, the plate shows that |
| DIA-506 | After the split, another reader can see a predicted number of states that the single commit hid, and a predicted number of those need a recovery step | The seat row and the order row commit together, then live in two stores. Every state another reader can see is listed, before and after, at a stated isolation level. The states that need recovery are marked. Payment is external in both |

### Data for DIA-502

The first design has five modules: four processing steps and a controller.
The second has six, designed so that each hides a decision from the others.

| Decision that changes | First design | Second design |
| --- | --- | --- |
| Input format | One module | One module |
| All lines are held in memory | "Every module" | Line Storage |
| Characters are packed four to a word | Every module | Line Storage |
| Circular shifts are stored as an index | Circular Shift, Alphabetizing, Output | Circular Shifter |
| The list is alphabetized once | Parnas gives no count. He calls the change difficult because Output expects the finished list | Alphabetizer |
| Produce circular shifts already alphabetized | Not discussed | The second design unnecessarily prescribed shift order, so its definitions must change. Parnas calls the original restriction a design error |

Parnas chose the changes himself and calls them "a partial list". The plate
says so. He also warns that the second design will run less efficiently if
every function is a real procedure call, because control passes between
modules so often. His main remedy is to have an assembler insert the routines
into the calling code. A note on the plate gives the warning and the remedy,
dated 1972.

## 6. Architecture over time

A shared repository starts with two callers. Later it has twenty, some
releasing independently. Changing the contract now requires more work,
even if its code has not changed. This is the kind of behavior the Meadows
approach should help explain.

Look for what accumulates, what adds to or removes from it, how that changes
subsequent decisions, and where the delays sit. A static diagram alone does
not establish a feedback loop.

Part II uses the plan's repository interface example as two reasoned feedback loops:

- **Reinforcing.** This is the plan's loop. More consumers make the contract more expensive to change. That encourages adapters and extensions, which can make adoption more attractive. Claude adds a direct link: the interface's growing value also attracts consumers.
- **Balancing.** This starts from the plan's point that the contract becomes more expensive to change. The rest is Claude's reasoning: the interface stops changing, fits new needs less well, and some teams stop using it.

Adapters act on both loops. They can delay the point where teams leave.
They can also shield consumers from a contract change. The chapter has to
show when each happens.

The example needs a condition: the consumers release separately or belong to
other teams. Inside one codebase, an interface and all its callers can often
be changed in one commit. The ticket office cannot show adoption over time,
so this chapter needs a real published interface as its case.

In the technical mapping, accumulated data is a stock; data arriving and
being deleted are flows. Keep the original plan intact. These loops are
hypotheses until supported by a case; Meadows terminology needs page references.

## 7. Format and voice

Follow the [MediumArticle](../../../_META/Definitions/MediumArticle.md)
format for sources, section files, versions and captions. Keep the four
questions. Use the five beats at the part level (question, anatomy,
behavior, verdict, levers). The entries need not follow identical templates.

As in Where The Work Goes and Can AI Self-Govern?, begin with something
the reader can examine. Explain the mechanism, then what it means. Make
each example independently understandable: commitments, habitat, behavior
under stress, costs, relatives and when to study it. No repeated tables
that merely restate the prose, invented animal labels, or slogans in
place of findings. Use plain language and technical precision.

Candidate opening for Part I:

> The ticket office once refunded every cancelled ticket in full. Then the
> business changed the refund policy. Buyers who cancelled a week before
> an event would receive the seat price. Those who cancelled in the last
> day would receive nothing. For buyer cancellations, the booking fee would no longer be refunded.
>
> We changed the logic that handled cancellations and the operation that
> quoted refunds. Then we changed the sales report. The report did not call
> the ticket service. It read the same ticket records, and used to work out
> the amount refunded by adding up the totals of cancelled tickets.
>
> Nothing about the reporting requirements had changed. But the assumption
> that made the original calculation correct no longer held.
>
> What else would we have to change if we organized the same application
> differently?

Use DIA-501 to distinguish perspectives on that application, then Parnas.
Show the reader the evidence before generalizing. Zo reviews the prose
and approves each plate concept.

## 8. Stages

Three reviewers check each stage before Zo sees it, one each for technical
precision, language and sources. They are separate Claude agents, given the
work and Zo's notes but not the reasoning behind the work. Local models do
extraction and mechanical checks.

| Stage | Work | Done when |
| --- | --- | --- |
| 1. Design | This file | Zo accepts the method |
| 2. Ticket office | Run only experiments needed by specific claims; freeze, establish invariants, predict, apply and record | Competing versions share applicable guarantees; every prediction has its observed result and limits |
| 3. Plates | Draw Part I from the results | Zo accepts each plate |
| 4. Prose | Start Part I's opening sections from available evidence; run later experiments alongside drafting as needed | Zo accepts the voice and evidence supports the claims |
| 5. Review | Check structure, argument, sources and plates in separate passes | The reviewers have no open finding |
| 6. Later parts | Design Parts II to IV using the results of Part I, then repeat stages 2 to 5 | Each part passes its review |

## Changelog

- 2026-12-19: The Part I article is drafted in `../part-1/`. At Zo's direction it is told through a restaurant kitchen, and the ticket office supplies the matching software examples. It departs from section 4 in places: section 3 is what to keep in the kitchen and what to buy, section 1 carries Knight Capital, section 5 is sharing by coincidence, and section 6 is what builds up.
- 2026-12-18: Protected the governing thesis, clarified CSR and habitat, corrected DIA-501's comparison, added the cost profile and restored the part-level narrative rhythm. The four parts and original plan remain intact.
- 2026-12-18: DIA-501 drawn from the first change. Its prediction was wrong and is replaced by the result.
- 2026-12-18: Rewritten. Metaphor plates withdrawn, the example changed from an illustration to a program to be written, costs sourced except for Domain Model, Parts II to IV left at the plan's outline.
- 2026-12-18: Created.
