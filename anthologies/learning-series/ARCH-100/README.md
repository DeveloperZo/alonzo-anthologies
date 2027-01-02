# ARCH-100: Software architecture

<!--
Purpose: What ARCH-100 covers and leaves out, and how to change it.
Status: draft
Owner: zo
Human id: arch-100-readme
Update trigger: when a lesson, an exercise or a source changes
Last updated: 2027-01-02
-->

What does one change cost? For somebody with ten years of practice. The course is built on the thesis
of the architecture zoo series:

> The ultimate purpose of architecture is to understand, manipulate, and predict the cost of change.

Twelve lessons with tactical and strategic exercises, two reviews and two projects.

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/ARCH-100/)

The approach, look and standard are shared with every course: see the [course guide](../COURSE-GUIDE.md).

## The running project

The company that all ARCH courses share sells workshop and office supplies through its own order platform.
The reader leads engineering. Finance asks for a 50% cancellation fee, live this month. The reader finds out
what it costs, decides on one Refunds module inside Orders that would make the next request cheaper, and
finds about a year later that the Support console never moved to it. The module saves work only when a refund rule
reaches both Orders and Support: four such changes a year are forecast in lesson 3, and none has come by lesson 11.
A second case, the rules for the delivery charge, carries the arithmetic in lessons 3 and 4. Each lesson starts where the last one ended,
so a change to the story in one lesson usually reaches the next ones.

## Lessons

Three questions hold the course together: What will it cost? (1 to 4) What design would make the next one
cheaper? (5 to 9) Will the design hold up? (10 to 12) Other courses link to the lessons by number, so keep
the numbers and subjects.

| # | Lesson | Core concept | Its case |
| --- | --- | --- | --- |
| 1 | Change impact | Reach of a change, shared assumptions | The fee, the report and the Support console |
| 2 | Quality attribute scenarios | Six-part scenarios, drivers | "Make the next one easy" |
| 3 | The economics of change | Break-even, the cost of a change over time | Three copies of the delivery rules or one service |
| 4 | Deciding with an uncertain forecast | The cost of each mistake, how sure you have to be, options | Weekly delivery offers that may not last |
| 5 | Modules and interfaces | Information hiding, interfaces | The statement service, then Refunds |
| 6 | Duplication | Duplicated rules, lookalikes, copied facts | Three matching pairs in a pull request |
| 7 | Business rules and stored facts | Facts and derived values, feature interaction | A $1,000 credit and a refund that's $400 wrong |
| 8 | Architectural styles | Calls or announcements, styles and their constraints | What happens after a cancellation |
| 9 | Changing an interface that others use | Expand and contract | A refund message that needs a currency |
|   | Review 1 | Lessons 1 to 9 | Invoices that can be extended |
|   | Project 1: Change audit | Tactical: what changes cost in a system you run | |
| 10 | Conway's law and ownership | Conway's law, counting teams, ownership | A proposal to reorganize |
| 11 | Erosion and decision records | Reflexion models, erosion, decision records | Parcels sent for cancelled orders |
| 12 | Trade-off analysis | Sensitivity and trade-off points, the way there, a defense that can turn out wrong | Where cancelling runs, then sixteen furnaces |
|   | Review 2 | The whole course | Changing the attendee on a course booking |
|   | Project 2: Decision dossier | Strategic: a real decision, prepared for review | |

The three kinds of structure, coupling and cohesion, dependency cycles, drift, propagation cost, layers, the outbox and most of the evidence
are in closed folds under "Going deeper". The main line doesn't need them.

## Checked against university courses

Topics were compared with published syllabi for
[Carnegie Mellon 17-633](https://mse.s3d.cmu.edu/0_documents/syllabi/sp2024/17633-sp2024-software-architecures-mseprof.pdf),
[17-635](https://mse.s3d.cmu.edu/0_documents/syllabi/sp2024/17635-d3-sp2024-software-architecture.pdf) and
[17-423](https://cmu-swdesign.github.io/), and
[George Mason SWE 621](https://people.cs.gmu.edu/~tlatoza/teaching/swe621s21/home.html).
Quality attributes, modularity, styles and a project are in most of them. Drivers, evaluation,
documentation of decisions, and keeping code in line with its design are each in one or two. All are here.

Left out on purpose:

- **Designing for speed and availability.** See [ARCH-103](../ARCH-103/). Security needs a course of its own.
- **Deployment units and microservices.** Named where they come up. See [ARCH-105](../ARCH-105/).
- **UML and other notations, formal specification.** Plain boxes and arrows do the job at this level.
- **Team assignments and presentations.** People study it alone. The questions on project 2 stand in.

## Files

| File | What it is |
| --- | --- |
| [index.html](index.html) | The course page. One file, opens from disk. The shared parts are written in by `../sync.mjs` |
| [specimen.mjs](specimen.mjs) | The small system behind lesson 1. `node specimen.mjs` prints its numbers |

Answers and results from readers are not stored here. This repo is public.
