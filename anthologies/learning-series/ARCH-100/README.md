# ARCH-100: Software Architecture

<!--
Purpose: What ARCH-100 is, how it adapts, how to change it, and where ARCH-200 to 400 go.
Status: draft
Owner: zo
Human id: arch-100-readme
Update trigger: when a lesson is written, a board changes, or the ladder changes
Last updated: 2026-12-26
-->

The first question is what one change costs. A whiteboard course, written for somebody with ten
years of practice. The systems in it are invented and plain. Each lesson cites the software
architecture research it rests on. The course is built on the thesis of the architecture zoo series:

> The ultimate purpose of architecture is to understand, manipulate, and predict the cost of change.

**Ready now:** five placement boards, lesson 1 and check 1.
**Not written yet, on purpose:** lessons 2 to 6. The placement boards decide which are needed and at what depth.

The approach, look, marking rules and length limits are shared with every course:
see the [course guide](../COURSE-GUIDE.md). [RUBRIC.md](RUBRIC.md) gives the answers, so draw first.

## Lessons

| # | Lesson | You can | Placed by |
| --- | --- | --- | --- |
| 1 | Follow the fact | Trace a change to everything it reaches, including components that never call each other | Everyone does it |
| 2 | Who pays, and when | Compare the cost of a change with the cost of being ready for it | Board 2 |
| 3 | What each module keeps to itself | Divide a system so expected changes stay inside one module | Board 3 |
| 4 | Code that matches | Decide what to do when two components hold the same logic | Board 4 |
| 5 | Where the rules live | Place interacting rules so the next one has an obvious home | Board 5 |
| 6 | Choose and defend | Compare two arrangements on your own system and argue for one | Everyone does it |

## The ladder

Each course follows one part of the architecture zoo series. A proposal until Zo confirms it.

| Course | Question | What gets harder | Last board |
| --- | --- | --- | --- |
| ARCH-100 | What does one change cost? | One system, one release | Two arrangements of a real system, compared over a list of changes |
| ARCH-200 | What should have to change together? | Many modules, several teams: modular monoliths, vertical slices, microservices | Redraw a real system's boundaries, with the cost of moving there |
| ARCH-300 | How does the way facts are kept affect change? | Time: stored history, CQRS, event sourcing, consistency | Decide what a real system must remember, and show it recovering from a wrong copy |
| ARCH-400 | What happens when the environment changes first? | Failure and load: sagas, bulkheads, cells, when to leave things alone | Take a real system through a failure and a tenfold load, and defend what not to build |

ARCH-200 opens when lesson 6 is clear on a real system and an ARCH-100 board
from about a month earlier still holds. The same rule applies further up.

## Files

| File | What it is |
| --- | --- |
| [index.html](index.html) | The course page. One file, opens from disk. The shared parts are written in by `../sync.mjs` |
| [RUBRIC.md](RUBRIC.md) | The answers for each board and check 1 |
| [specimen.mjs](specimen.mjs) | The small system behind lesson 1. `node specimen.mjs` prints its numbers |

Photos and results are not stored here. This repo is public.
