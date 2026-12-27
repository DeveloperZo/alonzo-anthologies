# ARCH-100: Software Architecture

<!--
Purpose: What ARCH-100 is, how it adapts, how to change it, and where ARCH-200 to 400 go.
Status: draft
Owner: zo
Human id: arch-100-readme
Update trigger: when a lesson is written, a board changes, or the ladder changes
Last updated: 2026-12-27
-->

The first question is what one change costs. A whiteboard course, written for somebody with ten
years of practice. The systems in it are invented and plain. Each lesson cites the software
architecture research it rests on. The course is built on the thesis of the architecture zoo series:

> The ultimate purpose of architecture is to understand, manipulate, and predict the cost of change.

Five placement boards, ten lessons, ten checks, a review board and a final project. All of it is
written. The boards decide what to read first and what to correct.

The approach, look, marking rules and length limits are shared with every course:
see the [course guide](../COURSE-GUIDE.md). [RUBRIC.md](RUBRIC.md) gives the answers, so draw first.

## Lessons

| # | Lesson | Core concept | Placed by |
| --- | --- | --- | --- |
| 1 | Follow the fact | Structures, change impact, logical dependency | Board 1 |
| 2 | Say what good means | Quality attribute scenarios, drivers | Everybody reads it |
| 3 | Who pays, and when | Break-even, uncertainty, options | Board 2 |
| 4 | What each module keeps to itself | Information hiding, interfaces, coupling and cohesion | Board 3 |
| 5 | When code matches | Duplicated rules, lookalikes, copied facts | Board 4 |
|   | Review board | Lessons 1 to 5, mixed | |
| 6 | Where the rules live | Feature interaction, facts and derived values | Board 5 |
| 7 | Four shapes | Architectural styles | Everybody reads it |
| 8 | Who has to talk | Conway's law, mirroring, ownership | Everybody reads it |
| 9 | Keep it true | Erosion and drift, reflexion models, decision records | Everybody reads it |
| 10 | Choose and defend | Trade-off analysis | Everybody reads it |
|   | Final project | A real decision, using all ten | |

## Checked against university courses

Topics were compared with published syllabi for
[Carnegie Mellon 17-633](https://mse.s3d.cmu.edu/0_documents/syllabi/sp2024/17633-sp2024-software-architecures-mseprof.pdf),
[17-635](https://mse.s3d.cmu.edu/0_documents/syllabi/sp2024/17635-d3-sp2024-software-architecture.pdf) and
[17-423](https://cmu-swdesign.github.io/), and
[George Mason SWE 621](https://people.cs.gmu.edu/~tlatoza/teaching/swe621s21/home.html).
Drivers, quality attributes, modularity, styles, evaluation, documentation of decisions, erosion and a
project are in all or most of them, and are here.

Left out on purpose:

- **Tactics for performance, availability and security.** ARCH-400.
- **Deployment, cloud and microservices.** ARCH-200.
- **UML and other notations, formal specification.** Drawing on a board does the job at this level.
- **Team assignments and presentations.** One learner. The three questions on the project stand in.

## The ladder

Each course follows one part of the architecture zoo series. A proposal until Zo confirms it.

| Course | Question | What gets harder | Last board |
| --- | --- | --- | --- |
| ARCH-100 | What does one change cost? | One system, one release | Two arrangements of a real system, compared over a list of changes |
| ARCH-200 | What should have to change together? | Many modules, several teams: modular monoliths, vertical slices, microservices | Redraw a real system's boundaries, with the cost of moving there |
| ARCH-300 | How does the way facts are kept affect change? | Time: stored history, CQRS, event sourcing, consistency | Decide what a real system must remember, and show it recovering from a wrong copy |
| ARCH-400 | What happens when the environment changes first? | Failure and load: sagas, bulkheads, cells, when to leave things alone | Take a real system through a failure and a tenfold load, and defend what not to build |

ARCH-200 opens when the final project is clear and an ARCH-100 board
from about a month earlier still holds. The same rule applies further up.

## Files

| File | What it is |
| --- | --- |
| [index.html](index.html) | The course page. One file, opens from disk. The shared parts are written in by `../sync.mjs` |
| [RUBRIC.md](RUBRIC.md) | The answers for the boards, checks and review board |
| [specimen.mjs](specimen.mjs) | The small system behind lesson 1. `node specimen.mjs` prints its numbers |

Photos and results are not stored here. This repo is public.
