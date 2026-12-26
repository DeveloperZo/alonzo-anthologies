# ARCH-100: The cost of one change

<!--
Purpose: What ARCH-100 is, how it adapts, how to change it, and where ARCH-200 to 400 go.
Status: draft
Owner: zo
Human id: arch-100-readme
Update trigger: when a lesson is written, a board changes, or the ladder changes
Last updated: 2026-12-26
-->

A whiteboard course in software architecture, written for somebody with ten
years of practice. It is built on the thesis of the architecture zoo series:

> The ultimate purpose of architecture is to understand, manipulate, and predict the cost of change.

**Ready now:** five placement boards, lesson 1 and check 1.
**Not written yet, on purpose:** lessons 2 to 6. The placement boards decide which are needed and at what depth.

## The loop

1. Draw a problem before any teaching.
2. Photograph it and post it in the course thread.
3. Get it marked against [RUBRIC.md](RUBRIC.md). **It gives the answers, so draw first.**
4. Take the next lesson, written for what the board showed. Lesson 1 is the exception: it is ready now, for everyone, because it answers board 1.
5. Draw again from memory, then on a new program.
6. Redraw an old board later. A check returns three to five weeks after it is passed.

The research behind each step, with its limits, is on the page under Evidence.

## Lessons

| # | Lesson | You can | Placed by |
| --- | --- | --- | --- |
| 1 | Follow the fact | Trace a change to everything it reaches, including parts that never call each other | Everyone does it |
| 2 | Who pays, and when | Compare the cost of a change with the cost of being ready for it | Board 2 |
| 3 | What each part keeps to itself | Cut a program so expected changes stay inside one part | Board 3 |
| 4 | Same rule, or lookalikes | Tell one rule written twice from two that agree today | Board 4 |
| 5 | Where the rules live | Place interacting rules so the next one has an obvious home | Board 5 |
| 6 | Choose and defend | Compare two arrangements on your own system and argue for one | Everyone does it |

## The ladder

Each course follows one part of the architecture zoo series. A proposal until Zo confirms it.

| Course | Question | What gets harder | Last board |
| --- | --- | --- | --- |
| ARCH-100 | What does one change cost? | One program, one release | Two arrangements of a real system, compared over a list of changes |
| ARCH-200 | What should have to change together? | Many modules, several teams: modular monoliths, vertical slices, microservices | Redraw a real system's boundaries, with the cost of moving there |
| ARCH-300 | How does the way facts are kept affect change? | Time: stored history, CQRS, event sourcing, consistency | Decide what a real system must remember, and show it recovering from a wrong copy |
| ARCH-400 | What happens when the environment changes first? | Failure and load: sagas, bulkheads, cells, when to leave things alone | Take a real system through a failure and a tenfold load, and defend what not to build |

ARCH-200 opens when lesson 6 is clear on a real system and an ARCH-100 board
from about a month earlier still holds. The same rule applies further up.

## Files

| File | What it is |
| --- | --- |
| [index.html](index.html) | The course page. One file, opens from disk |
| [RUBRIC.md](RUBRIC.md) | The answers, and how marks choose the next lesson |
| [specimen.mjs](specimen.mjs) | Reruns the ticket office for lesson 1's numbers: `node specimen.mjs <path to ticket-office>`. That program is on the branch `feat/architecture-zoo-series` until its PR merges |

Photos and results are not stored here. This repo is public.
