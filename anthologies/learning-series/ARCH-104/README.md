# ARCH-104: Replacing and evolving systems

<!--
Purpose: What ARCH-104 covers and leaves out, and how to change it.
Status: draft
Owner: zo
Human id: arch-104-readme
Update trigger: when a lesson is written or a source changes
Last updated: 2027-01-02
-->

The company in the course has a fifteen-year-old Billing system that sends every invoice correctly, and
everybody wants it gone. The reader leads engineering, and the finance director asks for a recommendation:
replace it, wrap it or leave it, and how to get across without missing an invoice run. The lessons follow
that one project from the first question to the switch-off. The company and its amounts are invented.
Two public cases, TSB and the Phoenix pay system, are told where the project faces the same choice.

The recommendation depends on new income, and the course says so: if that income takes a year to build up,
restructuring wins. So the second stage of money waits for letters signed by customers (lessons 4, 5, 8, 9 and 10).

Eleven lessons, each with tactical and strategic exercises, two reviews and a closing project.

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/ARCH-104/)

The approach, look and length are shared with every course: see the [course guide](../COURSE-GUIDE.md).

## Lessons

| # | Lesson | Core concept |
| --- | --- | --- |
|   | **What do you have?** | |
| 1 | What's wrong with Billing | Five kinds of complaint, and the yearly excess of each |
| 2 | What Billing does that nobody mentions | How long to watch, hidden consumers, recovered rules |
|   | **Which way out?** | |
| 3 | What each choice costs | Options over five years, marginal benefit |
| 4 | Can it be done in 18 months? | Moving target, feature parity, overruns with a long tail, the sum that decides and what flips it |
|   | Review 1 | Lessons 1 to 4, mixed |
|   | **How do you get across?** | |
| 5 | Which customers move first | Slices, strangler fig. TSB's single event |
| 6 | Sending each customer to the right system | Routing seam, outputs that cover every customer, anti-corruption layer |
| 7 | Moving the data while it changes | Dual writes, change data capture, point of no return |
| 8 | Do the two systems agree? | Gross difference, differences settled by cause, what it can't show |
| 9 | Paying for two systems | Overlap cost, stalls, the cost of a month's delay |
| 10 | What to promise before the switch-off | The budget for the year of the switch-off, money in stages, stopping rules. Phoenix's early saving |
| 11 | Switching off old Billing | Scream tests, brownouts, a statement somebody can sign, contracts and records |
|   | Review 2 | The whole course, mixed |
|   | Project | A way out of one system: a tactical part and a strategic part |

Five things to operate: how long to watch (2), pricing changes a year (3), a price saved in two
systems and a price copied from one to the other (both 7), and the length of the overlap (9). The page computes each from the sums in the lesson.

Technical debt, sampling, the timing of a copy, shadow reads, Stripe's dual writes, the second-system
effect, the Standish figures and most of the limits are in closed folds, because the main line doesn't need them.

## Checked against published courses and a textbook

- [Leicester CO7206, System Re-engineering](https://www.cs.le.ac.uk/Modules/CO-18-19/CO4206.pdf):
  deterioration, comprehension, program analysis, finding problem areas, regression testing,
  restructuring and migration. Lessons 1, 2 and 5 to 9 cover its system-level topics.
- [RIT SWEN 749, Software Evolution and Reengineering](https://www.se.rit.edu/~swen-749/syllabus.html):
  maintenance, regression testing, bug localization, API migration, refactoring, mining software data.
- Demeyer, Ducasse and Nierstrasz, *Object-Oriented Reengineering Patterns*,
  [migration strategies](https://eng.libretexts.org/Bookshelves/Computer_Science/Programming_and_Computation_Fundamentals/Book%3A_Object-Oriented_Reengineering_Patterns_(Demeyer_Ducasse_and_Nierstrasz)/07%3A_Migration_Strategies/7.01%3A_Migration_Strategies):
  incremental migration, a running version at all times, a bridge between old and new, deprecation.
  Lessons 5 to 11 cover these for whole systems.

These courses work mostly inside the code. This one adds what they don't show on their pages: pricing
the options, the cost of two systems at once, and the switch-off.

Left out on purpose:

- **Reading, testing and refactoring old code.** That's [SENG-103](../SENG-103/).
- **Break-even, options and reflexion models.** [ARCH-100](../ARCH-100/) lessons 3 and 11 teach them.
- **Interface design and data ownership in general.** [ARCH-101](../ARCH-101/) and [ARCH-102](../ARCH-102/).
- **Automatic translation of old code, and mainframe tooling.** They depend on the platform, and change quickly.
- **Mining repositories for maintenance data.** A research subject in its own right.

## Files

| File | What it is |
| --- | --- |
| [index.html](index.html) | The course page. One file, opens from disk. The shared parts are written in by `../sync.mjs` |
