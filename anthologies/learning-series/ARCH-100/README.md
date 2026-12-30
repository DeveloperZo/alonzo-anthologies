# ARCH-100: Software Architecture

<!--
Purpose: What ARCH-100 covers and leaves out, and how to change it.
Status: draft
Owner: zo
Human id: arch-100-readme
Update trigger: when a lesson is written, a board changes, or a source changes
Last updated: 2026-12-30
-->

The first question is what one change costs. Answered on a whiteboard or paper, for somebody with ten
years of practice. The systems in it are invented and plain. Each lesson cites the software
architecture research it rests on. The course is built on the thesis of the architecture zoo series:

> The ultimate purpose of architecture is to understand, manipulate, and predict the cost of change.

Five placement boards, ten lessons, ten checks, a review board and two projects.

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/ARCH-100/)

The approach, look and length limits are shared with every course:
see the [course guide](../COURSE-GUIDE.md).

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
|   | Project 1: Change audit | What changes cost in a system you run, from its history | |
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

- **Tactics for performance, availability and security.** They need a course of their own.
- **Deployment, cloud and microservices.** Named where they come up, and not taught.
- **UML and other notations, formal specification.** Drawing on a board does the job at this level.
- **Team assignments and presentations.** People study it alone. The questions on project 2 stand in.

## Files

| File | What it is |
| --- | --- |
| [index.html](index.html) | The course page. One file, opens from disk. The shared parts are written in by `../sync.mjs` |
| [specimen.mjs](specimen.mjs) | The small system behind lesson 1. `node specimen.mjs` prints its numbers |

Photos and results are not stored here. This repo is public.
