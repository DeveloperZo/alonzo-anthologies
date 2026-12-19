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

## 1. The thesis: prior work and limits

> The ultimate purpose of architecture is to understand, manipulate, and predict the cost of change.

Others have made parts of this argument, and Part I has to credit them:

- **Parnas, 1972.** He compared two designs of one small program by listing five decisions likely to change and saying which modules each change would touch.
- **Johnson, quoted by Fowler, 2003.** Making one thing easy to change makes the whole system a little more complex. Making everything easy to change makes it very complex.
- **MacCormack and colleagues, 2015.** They tested whether the structure of one firm's systems predicted the effort its service owners estimated for changes.

The thesis has three limits:

| Claim in the plan | Limit | Basis |
| --- | --- | --- |
| "Ultimate purpose" | A system must be correct, secure and fast enough before anything changes. The thesis compares designs that already meet those needs | Reasoning |
| "None makes all change cheaper" | The plan says this of the eight arrangements in its table. It may not hold for a smaller step, such as removing a duplicate. If the copies must always agree, merging them makes later changes cheaper at almost no cost. If they may need to differ, merging ties their callers together. Part I chapter 6 tests this | Reasoning |
| "Predict" | Structure shows which parts a change could reach. It does not show how many hours the change takes. In the 2015 study (77 applications, one firm, estimated effort), one fact was added to the statistical model: whether an application belongs to the largest group of mutually dependent components. The share of variation the model explains (adjusted R²) rose from 0.18 to 0.26. The study treats links between applications as running both ways, so it says little about the direction in which a change travels | Reasoning, with figures from HBS 15-060 |

## 2. The method

Each chapter starts from a change to a system the reader already knows. It
shows what the change touches, then introduces another arrangement that
handles that change differently. This is Claude's proposal for letting the
animals "emerge naturally through investigation", as the plan asks. Chapters
may differ in form, because the plan rejects one template.

### The questions

| Question | From | What answers it |
| --- | --- | --- |
| Which pieces have to move? | Plan, opening | The counts below |
| Which can remain still? | Plan, opening | Modules and contracts not touched |
| Who must pay for the difference? | Plan, opening | An ownership map: which owners a change crosses |
| What does the arrangement cost when nothing changes? | Plan, "cost of maintaining the architecture" | Argued from sources |
| Can the change be undone? | Fowler 2003, citing Zaninotto on irreversibility | Argued, case by case |

### The example system

The example is a ticket office: a small program, to be written, that sells
seats for live events. It starts in CSR (controllers, services,
repositories). Other versions follow where a chapter needs them.

Parnas counted modules, which he defined as responsibility assignments. The
series does the same, because file counts depend on how the code is split
up. Modules and contracts are declared before any code is written, and files
are mapped to them. Each change is reported as separate counts, not combined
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

- Every version passes the same behavior tests. The tests show that versions do the same thing. They are not used to compare cost.
- The first versions are written and frozen before any change is applied. A separate Claude agent declares the modules and contracts, then writes the versions, from the behavior tests and a one-paragraph description of each style. For DIA-504 the description also says who controls the transaction.
- A second agent, told to argue for each style, reviews that version before it is frozen. It is not a substitute for a practitioner, and the chapter says so.
- Neither agent is shown the plan, this file or the list of changes.
- The predictions are committed after the freeze and before the changes are applied.
- Each chapter includes a change its featured arrangement should handle badly.
- Zo adds one change after the freeze. Its result is reported separately, because nobody could have prepared for it.
- Wrong predictions are published.

A small program cannot show costs that appear only at scale. Claims about
production cite a source.

## 3. The adaptation table, with costs added

The first two columns are the plan's. The third is Claude's addition.

| Adaptation | Change it attempts to make less costly | What it costs | Source for the cost |
| --- | --- | --- | --- |
| CSR | Changing an implementation responsibility | A change that crosses the layers, such as a new field, touches each of them | Bogard 2018, who is arguing for a rival design |
| Domain Model | Changing interacting business rules | To be sourced | Fowler's 2002 book, not yet opened |
| Modular Monolith | Changing a business capability | Boundaries need tools and sustained work to enforce. In 2020 almost no Shopify component had a complete boundary. Modules still ship as one unit | Shopify 2019 and 2020 |
| Microservices | Independently releasing and operating a capability | A premium in cost and risk, which Fowler thinks only a sufficiently complex system justifies. He lists automated deployment, monitoring, handling failure and eventual consistency. Services can be released separately only while their contracts stay compatible | Fowler 2015, who gives no data. The last sentence is reasoning |
| CQRS | Changing or scaling read and write representations independently | The read and write models must be kept consistent. With separate databases, reads can be out of date | Fowler, "CQRS" |
| Event Sourcing | Reconstructing state and deriving new historical representations | Changing the shape of stored events is hard, because their schema is implicit and the store is often immutable. Rebuilding projections and protecting personal data are also difficult | Overeem 2021, 25 engineers interviewed |
| Saga | Recovering from incomplete business operations | Other transactions can see a half-finished saga. Compensation may not restore the earlier state, and some actions cannot be undone. In Temporal, workflow code can change only in limited ways while instances run | Garcia-Molina and Salem 1987. Temporal's documentation for the last point |
| Cell-Based Architecture | Containing the consequences of workload and infrastructure changes | A router that every request depends on, and data migration when customers move between cells. Each cell also needs spare capacity, deployment and monitoring | AWS. The last sentence is reasoning |

Transaction Script and Vertical Slice Architecture appear in the plan's
parts but not in its table.

## 4. Part I: what actually makes software expensive to change?

Topics and order are the plan's. Parts II to IV stay at the plan's outline
until Part I has shown whether the method works.

| # | Topic in the plan | What the chapter does |
| --- | --- | --- |
| 1 | Architecture as a system | Uses the plan's opening. Describes the ticket office three ways, then applies the refund rule |
| 2 | Defining change and its cost | Presents Parnas's comparison, including a case his second design could not accommodate. Introduces the five questions |
| 3 | Dependencies as pathways through which change propagates | Compares what a change could reach with what it did reach. Reports the 2015 study and its limit: it measured operations on whole applications, such as upgrading or replacing them, and did not trace how a change spreads |
| 4 | CSR as our reference animal | Replaces the database, then adds one field to a ticket |
| 5 | Transaction Scripts and Domain Models | Adds refund rules that interact, shared by quoting, cancelling and exchanging |
| 6 | Understanding the difference between structural and incidental complexity | Proposes a definition of each term for Zo to settle, and relates them to Brooks's essential and accidental difficulty. Incidental: two copies of a fee calculation, which can be merged without changing behavior, until a country arrives where they differ. Structural: one local transaction split across two stores, where the arrangement itself creates states that need handling |

## 5. Plates for Part I

The first concepts were metaphors and are withdrawn. The repo's plate rule
says to draw the thing itself when it can be drawn. Each plate below shows
the modules or states that a specific change touches. DIA-502 can be drawn
now. The others need the ticket office, and each claim is a prediction until
the code confirms it. A claim the code contradicts is replaced by the result.

| Plate | Claim | What is drawn |
| --- | --- | --- |
| DIA-501 | **Drawn.** The refund rule stays in one layer of three, crosses from two commands to two queries, and ships the whole program. The prediction here was that layers would be touched more than commands and queries. It was wrong. See `../ticket-office/RESULT-1.md` | The eleven requests the program answers and the records they share, arranged three ways, with the path of the change marked |
| DIA-502 | Three of Parnas's five changes reach more modules in his first design, and he calls a fourth difficult there. A further case he gives would change the definitions in his second design | Both designs, one row per change, with the affected modules marked. The further case marks a changed definition, not a module count |
| DIA-503 | For most changes in Part I, the number of modules changed is closer to the number of direct dependents than to the number reachable | Three numbers for every change in Part I: direct dependents, modules reachable and modules changed. For each change, also the direct dependents that did not change and the changed modules that were not direct dependents. One change is drawn on the dependency graph |
| DIA-504 | Moving the seat purchase into one atomic repository call keeps that operation's service code unchanged when PostgreSQL is replaced by DynamoDB. A predicted number of the other repository operations still change their callers or contracts | Every repository operation, marked changed or unchanged, for the easy and the hard replacement. The seat purchase is drawn in two forms: the service controls the transaction, or the repository makes one atomic call |
| DIA-505 | As refund rules interact, each new rule modifies more existing modules in the Transaction Script version than in the Domain Model version, which adds more modules instead. The scripts may share functions | For each rule added, in both versions: modules modified and added, and conditions edited and added. If the difference does not appear, the plate shows that |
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
| The order of the shifts is fixed (so they cannot be produced already alphabetized) | Not discussed | The module definitions must change. Parnas calls fixing the order "a design error" |

Parnas chose the changes himself and calls them "a partial list". The plate
says so. He also warns that the second design will run less efficiently if
every function is a real procedure call, because control passes between
modules so often. His main remedy is to have an assembler insert the routines
into the calling code. A note on the plate gives the warning and the remedy,
dated 1972.

## 6. The repository interface

Part II uses the plan's example as two feedback loops:

- **Reinforcing.** This is the plan's loop. More consumers make the contract more expensive to change. That encourages adapters and extensions, which can make adoption more attractive. Claude adds a direct link: the interface's growing value also attracts consumers.
- **Balancing.** This starts from the plan's point that the contract becomes more expensive to change. The rest is Claude's reasoning: the interface stops changing, fits new needs less well, and some teams stop using it.

Adapters act on both loops. They can delay the point where teams leave.
They can also shield consumers from a contract change. The chapter has to
show when each happens.

The example needs a condition: the consumers release separately or belong to
other teams. Inside one codebase, an interface and all its callers can often
be changed in one commit. The ticket office cannot show adoption over time,
so this chapter needs a real published interface as its case.

One point in the plan's mapping is for Zo: "data accumulation" is listed as
a flow. On Claude's reading of Meadows an accumulation is a stock, and data
arriving and being deleted are its flows. This needs a page reference.

## 7. Format

The series follows the [MediumArticle](../../../_META/Definitions/MediumArticle.md)
rules for sources, versions and captions. It sets aside two of that
definition's rules: the five required beats, because the plan rejects one
template, and the limit to the species in Meadows' own zoo, because the
species here are software architectures.

## 8. Stages

Three reviewers check each stage before Zo sees it, one each for technical
precision, language and sources. They are separate Claude agents, given the
work and Zo's notes but not the reasoning behind the work. Local models do
extraction and mechanical checks.

| Stage | Work | Done when |
| --- | --- | --- |
| 1. Design | This file | Zo accepts the method |
| 2. Ticket office | Open the remaining Part I sources. Write and freeze the first versions, commit the predictions, then apply the changes | Every version passes the same tests, and every prediction is marked right or wrong |
| 3. Plates | Draw Part I from the results | Zo accepts each plate |
| 4. Prose | Draft Part I for Zo to rewrite | Zo accepts the voice |
| 5. Review | Check structure, argument, sources and plates in separate passes | The reviewers have no open finding |
| 6. Later parts | Design Parts II to IV using the results of Part I, then repeat stages 2 to 5 | Each part passes its review |

## Changelog

- 2026-12-18: DIA-501 drawn from the first change. Its prediction was wrong and is replaced by the result.
- 2026-12-18: Rewritten. Metaphor plates withdrawn, the example changed from an illustration to a program to be written, costs sourced except for Domain Model, Parts II to IV left at the plan's outline.
- 2026-12-18: Created.
