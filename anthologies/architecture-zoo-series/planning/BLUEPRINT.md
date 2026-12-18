# Architecture zoo series: blueprint

<!--
Purpose: The working design of the series: the hardened argument, the method, the running case, the chapter map, the plate concepts and the stages of work.
Status: draft
Owner: zo
Human id: architecture-zoo-blueprint
Update trigger: when a stage closes, a chapter changes its job, or a plate concept is approved or rejected
Last updated: 2026-12-18
-->

[PLAN.md](PLAN.md) is Zo's direction and stays as written. This file is a
proposal for carrying it out, drafted by Claude. Nothing here is chapter
prose. Sources are in [EVIDENCE.md](EVIDENCE.md).

## 1. The argument, hardened

The thesis was tested from three sides: who has said it before, what would
break it, and what has been measured.

### What is already taken

The link between architecture and the cost of change is not new, and the
first chapter has to say so.

- Parnas (1972) divided systems so that decisions likely to change are hidden from each other.
- Johnson, quoted by Fowler (2003), already said that making one thing easy to change makes the whole a little more complex, and making everything easy to change makes it very complex.
- A definition credited to Booch measures a decision's significance by its cost of change.

### What is the series' own

1. **Three verbs, not one.** Others define architecture by the cost of change. This thesis says what to do with that cost: understand it, manipulate it, predict it.
2. **Distribution.** The question moves from "is this cheaper?" to "cheaper for which change, and who pays instead?"
3. **Behavior over time.** An arrangement that lowers a cost today can raise a different one later, through loops the decision itself set going. This is the part Meadows supplies.

### Where it can be broken

| Claim | Strongest objection | How the series answers it |
| --- | --- | --- |
| "The ultimate purpose" | A system that never changes must still be fast, safe and correct on its first day | State it as the series' lens, not a fact about the field. Meeting today's needs is the price of entry. Cost of change is what separates the arrangements that meet them |
| "None makes all change cheaper" | Some work does: deleting dead code, or making schema changes routine | True only once incidental complexity is gone. Removing incidental cost is a gain. Rearranging structural cost is a trade. The last chapter of Part I carries this, and the rest of the series leans on it |
| "Predict" | Structure explains only part of the cost. In one firm's survey, knowing whether an application sat in the tightly connected core raised adjusted R² from 0.18 to 0.26 | Promise the direction and the path of a cost, never an estimate in hours. Write each prediction down before showing the result |

## 2. The method: change is the unit, not the animal

Zo's plan rejects an identical template and wants the animals to emerge. So
no chapter opens on a pattern. A change arrives at a system the reader
already knows, the present arrangement answers badly, and an animal appears
as one way to answer better. Then it is charged for.

What stays constant is one instrument, used wherever it helps:

| Ledger line | The question |
| --- | --- |
| What moves | Which parts must change together? |
| Who moves | Which people must agree or wait? |
| What must be proven again | What has to be tested that did not change? |
| What can be undone | How far back can we step, and for how long? |
| What it costs at rest | What do we pay when nothing changes? |

The last line is Zo's distinction between the cost of change and the cost
of maintaining the architecture. The adaptation table lacks that column, and
the column for what gets dearer. Both are filled in here as claims to test:

| Adaptation | Makes cheaper (Zo) | Makes dearer | Cost at rest | Grade |
| --- | --- | --- | --- | --- |
| CSR | Changing an implementation responsibility | A feature that crosses every layer | Layers that only pass things along | Reasoned |
| Transaction Script | *No row in the plan. Proposed:* adding one independent procedure | A rule that many scripts repeat | Almost none | Practitioner |
| Domain Model | Changing interacting business rules | Changing how the model is stored | Mapping, and learning the model | Practitioner |
| Modular Monolith | Changing a business capability | Releasing or scaling one module alone | Policing boundaries | Reasoned |
| Vertical Slice | *No row in the plan. Proposed:* changing one feature | A change every slice must make | Tolerated duplication | Practitioner |
| Microservices | Independently releasing and operating a capability | A change that crosses a contract | Operating a distributed system | Practitioner |
| CQRS | Changing or scaling read and write representations independently | Changing a fact both sides represent | Keeping the two sides in step | Practitioner |
| Event Sourcing | Reconstructing state and deriving new historical representations | Changing the shape or meaning of past events | Old event versions, projections, erasure requests | Observed in part |
| Saga | Recovering from incomplete business operations | Changing the steps while instances are in flight | Compensations, and half-finished states others can see | Reasoned |
| Cell-Based | Containing the consequences of workload and infrastructure changes | Changing how work is divided among cells | The router, and running many copies | Practitioner |

Grades: **observed** means a study looked at real systems; **practitioner**
means a named expert argues it without data; **reasoned** means it follows
from the structure and nobody has been cited yet. A grade is for the whole
row, and the published table should carry one.

## 3. One system, seven changes

The opening has three architects looking at one application. The proposal is
to keep that application for the whole series: **a ticket office** that sells
seats for live events. Any reader has used one, and every change in Zo's list
reaches it without being forced.

| Zo's change | What arrives at the ticket office | Where it leads |
| --- | --- | --- |
| A new business rule | Refunds now depend on who cancelled, and when | Part I: Transaction Script, Domain Model |
| A reorganization of engineering teams | Sales and venues become separate teams | Part II: modules, services, slices |
| A replacement of underlying technology | The database is retired by its vendor | Part I: CSR |
| A new regulatory requirement | A buyer asks to be forgotten by a system built to remember | Part III: Event Sourcing |
| An increase in demand | One famous tour goes on sale at ten o'clock | Part III: CQRS. Part IV: cells |
| A failing dependency | The seat is held, the card is charged, the ticket never issues | Part IV: Saga |
| A new geographical market | A second country, with its own money and venues | Part IV: cells |

The ticket office is invented and will be labelled so. Real cases and
studies carry the evidence; the office carries the story.

## 4. Chapter map

Each part is one long article, in Zo's order. Titles are working titles.

### Part I: What actually makes software expensive to change?

| # | From the plan | The chapter's job |
| --- | --- | --- |
| 1 | Architecture as a system | The opening. Three true descriptions of one system, and why none of them predicts what change will do |
| 2 | Defining change and its cost | Builds the ledger. Separates the cost of changing from the cost at rest |
| 3 | Dependencies as pathways | Follows one change through direct and indirect dependencies. Carries the one measured study |
| 4 | CSR as our reference animal | The database is retired and CSR does well. Then a new field is added, and every layer moves |
| 5 | Transaction Scripts and Domain Models | The refund rule grows. Two animals pay for it at different times |
| 6 | Structural and incidental complexity | Which costs can be removed, and which can only be moved |

### Part II: What should have to change together?

| # | From the plan | The chapter's job |
| --- | --- | --- |
| 1 | Business versus technical boundaries | The same code cut two ways, hit by the same change |
| 2 | Modular Monoliths | A boundary kept by agreement, and how it erodes |
| 3 | Microservices | A boundary kept by a network, and what the network charges |
| 4 | Vertical Slice Architecture | Coupling on purpose, along the feature |
| 5 | Organizational independence | Whether systems mirror the teams that build them, including the open source evidence against it |
| 6 | Maintaining and crossing boundaries | The repository interface example, told as a system that changes its own future |

### Part III: How does the representation of information affect the cost of change?

| # | From the plan | The chapter's job |
| --- | --- | --- |
| 1 | Current-state persistence | What a row forgets each time it is updated |
| 2 | CQRS | One seat map, a million lookers, one buyer |
| 3 | Event Sourcing | New questions of old facts, and old facts in an old shape |
| 4 | Authoritative and derived information | Which copy may be thrown away |
| 5 | Concurrency and consistency | Two buyers, one seat |
| 6 | Forgetting versus remembering | The erasure request. Both choices cost something |

### Part IV: How does architecture respond when its environment changes without permission?

| # | From the plan | The chapter's job |
| --- | --- | --- |
| 1 | Sagas and durable workflows | Charged with no ticket: going back when there is no undo |
| 2 | Failure propagation | How a slow neighbor becomes everyone's outage |
| 3 | Bulkheads and Cell-Based Architecture | Choosing in advance how much may be lost |
| 4 | Capacity, geography, demand | The tour goes on sale, in two countries |
| 5 | Adaptation versus overengineering | Paying every day for a change that never came |
| 6 | Change species, hybridize, or leave it alone | The three architects return. The reader predicts first |

## 5. The Meadows instruments

Used where they explain a behavior over time, not in every chapter.

- **The repository interface** is the series' main loop. Consumers are the stock. Adapters relieve the pressure to revise the contract, so the revision is put off while the stock grows. That resembles *shifting the burden* ([DIA-315](../../../_KNOWLEDGE/Diagrams/systems/DIA-315-ShiftingTheBurden.svg)). The counter-case must be shown too: an adapter can also protect consumers and make the revision cheaper.
- **One row in the mapping needs a decision.** "Data accumulation" is listed as a flow. In Meadows' terms the accumulation is the stock, and the flows are data arriving and data being deleted.
- **Resilience** belongs to Part IV, **delays** to the repository interface and to Part IV chapter 5.

## 6. Format

The series keeps the MediumArticle mechanics (numbered sources, changelog,
collapsed callouts, captions inside the SVG) and sets aside two of its
rules: the five fixed beats, and the limit to Meadows' own zoo animals. The
definition itself is not changed. Meadows' zoo classifies by feedback
structure. This one classifies by which change an arrangement makes cheap.
Chapter 1 says that once, so the borrowed word does not mislead.

## 7. Plates

Plates follow `.claude/commands/svg-diagram.md`: a claim and an object
first, no two plates on a page in the same manner, and **no drawing until Zo
approves the concept**. The numbers DIA-501 to DIA-599 are free.

### Part I

| Plate | The reader should see that | The object, and why it shows it | Manner |
| --- | --- | --- | --- |
| DIA-501 | Three true descriptions of a system do not tell you what a change will do | One town on three survey sheets: streets, water mains, property lines. A burst main crosses all three | Survey sheets |
| DIA-502 | The price is set by what else must move, not by the thing moved | A grand piano hangs outside an upper window. The window frame is out, the street is roped off | Poster, deep perspective |
| DIA-503 | Most parts sit in one connected current, so a change rarely stays where it starts | A river carrying 272 marks, with 135 standing on the banks: the 407 components in the study, every one drawn | Flow map |
| DIA-504 | Layers make it cheap to replace a floor and dear to run something through all of them | A house in section. The boiler is swapped in one room. One new tap has opened every ceiling | Architect's section |
| DIA-505 | One arrangement pays as the rules grow, the other pays before it starts | A footpath sets off at once and steepens. A railway waits behind its cutting, then runs level. No numbers, because the source has none | Landscape engraving |
| DIA-506 | Incidental cost can be knocked out, structural cost has to be carried somewhere else | Two walls, one hammer. One wall is rubble and the room is larger. The other is gone and a beam and two posts stand in its place | Builder's drawing |

### One lead plate for each later part

| Part | The reader should see that | The object |
| --- | --- | --- |
| II | A boundary needs upkeep from both sides even when nobody crosses it | A hedge between two gardens, clipped on one side and overgrown on the other |
| III | Remembering and forgetting both have a price | A wiped slate beside a cut bank of earth, with every layer still there and something awkward buried in it |
| IV | Containment is bought before the accident, and paid for every day | A ship in section. One hold is flooded and the rest are dry. A sailor climbs up and over to reach the next one |

## 8. Stages

Each stage ends with a report of what was checked. None is skipped to reach
prose sooner.

| Stage | Work | Done when |
| --- | --- | --- |
| 1. Design | This blueprint and the evidence file | Zo accepts or redirects the design |
| 2. Part I evidence | Open every source Part I needs, fill the gaps in EVIDENCE.md, look for counterexamples | Every Part I claim has an opened source or is marked reasoned |
| 3. Part I plates | Draw the approved concepts, revise by render | Zo accepts each plate, in light and dark |
| 4. Part I prose | Draft chapter by chapter for Zo to rewrite | Zo is content with the voice |
| 5. Part I review | Separate passes for structure, argument, voice, plates and sources | No open finding, and a cold reader can predict a change's path |
| 6. Parts II to IV | Stages 2 to 5 again for each part, using what Part I taught | Each part passes its own review |
| 7. Whole series | Check the ledger, the ticket office and the claims across all parts, then publish | No part contradicts another |

## Changelog

- 2026-12-18: Created. Design only.
