# Architecture zoo series: direction

<!--
Purpose: Zo's direction for the series, set before any chapter is drafted.
Status: draft
Owner: zo
Human id: architecture-zoo-plan
Update trigger: when Zo changes the thesis, the parts, the adaptation table or the Meadows mapping
Last updated: 2026-12-18
-->

The direction Zo posted on 2026-12-18 and described as distilled from their
notes, word for word. In it, "you" and "yours" mean Zo. Only headings, tables
and bold were added.

## Thesis

The architectural thesis becomes yours:

**The ultimate purpose of architecture is to understand, manipulate, and predict the cost of change.**

## Architecture as a system

Where Meadows examines how a system's structure produces its behavior, we examine how a software system's structure produces the cost of responding to change.

That change could originate anywhere:

- A new business rule.
- An increase in demand.
- A new geographical market.
- A failing dependency.
- A reorganization of engineering teams.
- A new regulatory requirement.
- A replacement of underlying technology.

Architecture determines where that change propagates, what must move with it, and what must remain undisturbed.

The distinction I would preserve is between the cost of change and the cost of maintaining the architecture. An arrangement that makes future changes inexpensive might impose considerable costs even when nothing changes.

That gives us something substantive to investigate.

| Architectural adaptation | Change it attempts to make less costly |
| --- | --- |
| CSR | Changing an implementation responsibility |
| Domain Model | Changing interacting business rules |
| Modular Monolith | Changing a business capability |
| Microservices | Independently releasing and operating a capability |
| CQRS | Changing or scaling read and write representations independently |
| Event Sourcing | Reconstructing state and deriving new historical representations |
| Saga | Recovering from incomplete business operations |
| Cell-Based Architecture | Containing the consequences of workload and infrastructure changes |

None makes all change cheaper. Each changes the distribution of costs.

## The series

Rather than giving every animal an identical template, I would organize the series around four questions, allowing the animals to emerge naturally through investigation.

### Part I: The Cost of Change

What actually makes software expensive to change?

- Architecture as a system.
- Defining change and its cost.
- Dependencies as pathways through which change propagates.
- CSR as our reference animal.
- Transaction Scripts and Domain Models.
- Understanding the difference between structural and incidental complexity.

### Part II: Drawing Boundaries

What should have to change together?

- Business boundaries versus technical boundaries.
- Modular Monoliths.
- Microservices.
- Vertical Slice Architecture.
- Organizational independence.
- The cost of maintaining boundaries and crossing them.

### Part III: What the System Knows

How does the representation of information affect the cost of change?

- Current-state persistence.
- CQRS.
- Event Sourcing.
- Authoritative and derived information.
- Concurrency and consistency.
- The cost of forgetting versus remembering.

### Part IV: Surviving the Environment

How does architecture respond when its environment changes without permission?

- Sagas and durable workflows.
- Failure propagation.
- Bulkheads and Cell-Based Architecture.
- Capacity, geography, and unpredictable demand.
- Architectural adaptation versus overengineering.
- Recognizing when to change species, hybridize, or leave the existing arrangement alone.

## The Meadows influence

This is where the series can become particularly interesting. We can examine architectural arrangements using Meadows' analytical instruments.

| Systems concept | Architectural interpretation |
| --- | --- |
| Structure | Responsibilities, dependencies, boundaries, and contracts |
| Stocks | Accumulated consumers, historical data, unresolved technical debt |
| Flows | Introduction and removal of dependencies, data accumulation |
| Feedback loops | How architectural decisions influence subsequent engineering decisions |
| Delays | Time between introducing a decision and experiencing its consequences |
| Resilience | Ability to absorb environmental changes while preserving guarantees |
| Leverage points | Places where an intervention disproportionately reduces the cost of change |

### Example: a repository interface

Consider a repository interface gaining more consumers.

As adoption increases, its value as a shared abstraction increases. But changing its contract becomes more expensive. Compatibility requirements encourage additional adapters and extensions, which can make further adoption attractive.

The decision that originally reduced the cost of change can eventually make a different category of change expensive.

That is an architectural behavior worth studying, not simply a pattern worth memorizing.

## A possible opening

Two architects look at the same system.

One sees controllers, services, and repositories. Another sees commands, queries, and event streams. A third is interested in which components can be deployed independently.

All three could be describing the same application.

The interesting question is not which architect has correctly identified its architecture. It is what happens when someone asks the application to become something different.

Change a business rule. Double its traffic. Replace its database. Separate its engineering teams. Watch which pieces have to move, which can remain still, and who must pay for the difference.

That is where architecture reveals itself.

## Framing

I'd make the cost of change the unifying analytical framework, with the zoo serving as a way to classify different adaptations to that problem.

The series becomes your theory of architecture, exercised against existing architectural species, rather than another explanation of what those species are.

I have not edited the anthology files yet. This reframing is substantial enough to establish the series' direction before drafting its chapters.
