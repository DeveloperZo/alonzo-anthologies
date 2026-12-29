# ARCH-100: Software Architecture

<!--
Purpose: What ARCH-100 is, how it adapts, how to change it, and where ARCH-200 to 400 go.
Status: draft
Owner: zo
Human id: arch-100-readme
Update trigger: when a lesson is written, a board changes, or the ladder changes
Last updated: 2026-12-29
-->

The first question is what one change costs. A whiteboard course, written for somebody with ten
years of practice. The systems in it are invented and plain. Each lesson cites the software
architecture research it rests on. The course is built on the thesis of the architecture zoo series:

> The ultimate purpose of architecture is to understand, manipulate, and predict the cost of change.

Five placement boards, ten lessons, ten checks, a review board and two projects. All of it is
written. The boards decide what to read first and what to correct.

The approach, look, marking rules and length limits are shared with every course:
see the [course guide](../COURSE-GUIDE.md). [RUBRIC.md](RUBRIC.md) gives the answers, so draw first.

## Lessons

Three questions hold the course together: What will it cost? (1 to 3) What design would make it
cheaper? (4 to 7) Will the design hold up? (8 to 10)

| # | Lesson | Core concept | Placed by |
| --- | --- | --- | --- |
| 1 | Change impact | Structures, change impact, logical dependency | Board 1 |
| 2 | Quality attribute scenarios | Six-part scenarios, drivers | Everyone reads it |
| 3 | The economics of change | Break-even, uncertainty, options | Board 2 |
| 4 | Modules and interfaces | Information hiding, interfaces, coupling and cohesion | Board 3 |
| 5 | Duplication | Duplicated rules, lookalikes, copied facts | Board 4 |
|   | Review board | Lessons 1 to 5, mixed | |
|   | Project 1: Change audit | What changes cost in a system Zo runs, from its history | |
| 6 | Business rules and state | Feature interaction, facts and derived values | Board 5 |
| 7 | Architectural styles | Styles and layers, changing a public interface | Everyone reads it |
| 8 | Conway's law and ownership | Conway's law, mirroring, ownership | Everyone reads it |
| 9 | Erosion and decision records | Erosion and drift, reflexion models, decision records | Everyone reads it |
| 10 | Trade-off analysis | Sensitivity, trade-off points, defending a choice | Everyone reads it |
|   | Project 2: Decision dossier | A real decision, prepared for review, using all ten | |

## Checked against university courses

Topics were compared with published syllabi for
[Carnegie Mellon 17-633](https://mse.s3d.cmu.edu/0_documents/syllabi/sp2024/17633-sp2024-software-architecures-mseprof.pdf),
[17-635](https://mse.s3d.cmu.edu/0_documents/syllabi/sp2024/17635-d3-sp2024-software-architecture.pdf) and
[17-423](https://cmu-swdesign.github.io/), and
[George Mason SWE 621](https://people.cs.gmu.edu/~tlatoza/teaching/swe621s21/home.html).
Drivers, quality attributes, modularity, styles, evaluation, documentation of decisions, erosion and a
project are in all or most of them, and are here.

Left out on purpose:

- **Tactics for performance, availability and security.** ARCH-103, and ARCH-400 for failure at scale.
- **Deployment and cloud.** ARCH-105. Microservices: ARCH-200.
- **UML and other notations, formal specification.** Drawing on a board does the job at this level.
- **Team assignments and presentations.** One learner. The review questions on project 2 stand in.

## The courses

Zo asked for more courses between 100 and 200, kept high level so that progress decides the content
(2026-12-28). So only ARCH-100 is written. The titles and the split are a proposal.

| Course | Subject |
| --- | --- |
| ARCH-100 Software Architecture | What one change costs, and how to know beforehand |
| ARCH-101 Interfaces and Contracts | APIs and messages that other teams build on, and changing them safely |
| ARCH-102 Data Architecture | Who owns which data, schema change, transactions and migration |
| ARCH-103 Quality Attributes in Practice | Setting, measuring and budgeting performance, availability, security and observability |
| ARCH-104 Existing Systems | Understanding, testing and replacing a system while it stays in service |
| ARCH-105 Deployment and Operations | Environments, release strategies, infrastructure and running cost |
| ARCH-106 Architecture Leadership | Reviews, technical strategy, and decisions made through other people |
| ARCH-200 Drawing Boundaries | How to divide large systems across many modules and teams |
| ARCH-300 What the System Knows | How a system's data model affects the cost of change |
| ARCH-400 Surviving the Environment | What happens when load, failure or the market changes first |

100 and 200 to 400 follow the four parts of the architecture zoo series. After each course, use the
marks to pick the next one and to decide what goes in it.

## Files

| File | What it is |
| --- | --- |
| [index.html](index.html) | The course page. One file, opens from disk. The shared parts are written in by `../sync.mjs` |
| [RUBRIC.md](RUBRIC.md) | The answers for the boards, checks and review board |
| [specimen.mjs](specimen.mjs) | The small system behind lesson 1. `node specimen.mjs` prints its numbers |

Photos and results are not stored here. This repo is public.
