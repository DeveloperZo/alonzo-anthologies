# ARCH-104: Replacing and evolving systems

<!--
Purpose: What ARCH-104 covers and leaves out, and how to change it.
Status: draft
Owner: zo
Human id: arch-104-readme
Update trigger: when a lesson is written or a source changes
Last updated: 2027-01-01
-->

An old system still earns its keep and everybody wants it gone. Replace it, wrap it or leave it?
For engineers and engineering managers who have to answer that with somebody else's money. The
systems and amounts in the examples are invented. Findings are cited beside the text.

Eight lessons, each with tactical and strategic exercises, two reviews and a closing project.

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/ARCH-104/)

The approach, look and length are shared with every course: see the [course guide](../COURSE-GUIDE.md).

## Lessons

| # | Lesson | Core concept |
| --- | --- | --- |
|   | **What do you really have?** | |
| 1 | What is actually wrong with it | Age, condition, fit, platform risk, knowledge loss. Debt as a claim with a rate |
| 2 | Recovering what it does | Runtime evidence, hidden consumers, recovered rules, sampling |
|   | **Which way out?** | |
| 3 | The options and their prices | Eight options, five-year ranges, marginal benefit |
| 4 | The rewrite | Moving target, feature parity, overruns with a long tail |
|   | Review 1 | Lessons 1 to 4, mixed |
|   | **How do you get across?** | |
| 5 | Replacing in slices | Strangler fig, first slice, routing seam, anti-corruption layer |
| 6 | Moving the data | Dual writes, backfill, change capture, reconciliation, point of no return |
| 7 | Living with two systems | Overlap cost, stalls, order of slices, stopping rules |
| 8 | Switching off | Scream tests, retention, contracts, a claim of safety |
|   | Review 2 | The whole course, mixed |
|   | Project | A way out of one system: a tactical part and a strategic part |

Four things to operate: the observation window (2), plan changes a year (3), the dual write
stepper (6) and the length of the overlap (7). The page computes each from the formula in the lesson.

## Checked against published courses and a textbook

- [Leicester CO7206, System Re-engineering](https://www.cs.le.ac.uk/Modules/CO-18-19/CO4206.pdf):
  deterioration, comprehension, program analysis, finding problem areas, regression testing,
  restructuring and migration. Lessons 1, 2 and 5 to 7 cover its system-level topics.
- [RIT SWEN 749, Software Evolution and Reengineering](https://www.se.rit.edu/~swen-749/syllabus.html):
  maintenance, regression testing, bug localization, API migration, refactoring, mining software data.
- Demeyer, Ducasse and Nierstrasz, *Object-Oriented Reengineering Patterns*,
  [migration strategies](https://eng.libretexts.org/Bookshelves/Computer_Science/Programming_and_Computation_Fundamentals/Book%3A_Object-Oriented_Reengineering_Patterns_(Demeyer_Ducasse_and_Nierstrasz)/07%3A_Migration_Strategies/7.01%3A_Migration_Strategies):
  incremental migration, a running version at all times, a bridge between old and new, deprecation.
  Lessons 5 to 8 cover these for whole systems.

These courses work mostly inside the code. This one adds what they don't show on their pages: pricing
the options, the cost of two systems at once, and the switch-off.

Left out on purpose:

- **Reading, testing and refactoring old code.** That's [SENG-103](../SENG-103/).
- **Break-even, options and reflexion models.** [ARCH-100](../ARCH-100/) lessons 3 and 9 teach them.
- **Interface design and data ownership in general.** [ARCH-101](../ARCH-101/) and [ARCH-102](../ARCH-102/).
- **Automatic translation of old code, and mainframe tooling.** They depend on the platform, and change quickly.
- **Mining repositories for maintenance data.** A research subject in its own right.

## Files

| File | What it is |
| --- | --- |
| [index.html](index.html) | The course page. One file, opens from disk. The shared parts are written in by `../sync.mjs` |
