# SENG-102: Software Testing

<!--
Purpose: What SENG-102 covers and leaves out, and how to change it.
Status: draft
Owner: zo
Human id: seng-102-readme
Update trigger: when a lesson is written, an exercise changes, or a source changes
Last updated: 2027-01-02
-->

The question is how far passing tests can be trusted. The course follows one change at one company:
a 2% late fee that the Billing team has written and has to approve, from its first four tests to the
day it goes live. The code is JavaScript, short enough to read in any language.

Nine lessons, two mixed reviews and a project. Every lesson has tactical and strategic exercises.
The main line of each lesson holds one or two ideas. Further techniques sit in closed folds under "Going deeper".

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/SENG-102/)

The approach and look are shared with every course: see the [course guide](../COURSE-GUIDE.md).

## Lessons

| # | Lesson | Main line | In folds | To operate |
| --- | --- | --- | --- | --- |
|   | **What should we test?** | | | |
| 1 | What a passing test shows | Fault, failure, test oracle, regression tests | Sources of an answer, why not test everything | How far does a fault get? |
| 2 | Choosing cases from the rule | Partitions, boundaries, decision table | States and moves, pairwise | Which days catch which faulty checks? |
|   | **Would the tests notice?** | | | |
| 3 | What coverage tells you | Statement and branch coverage, reading unmarked lines | MC/DC | Full coverage, and what gets through |
| 4 | Testing the tests | Mutants and survivors | Cost | Ten mutants, run in the page |
|   | Review 1 | Lessons 1 to 4 | | |
| 5 | Finding cases nobody listed | Round trip, properties, shrinking | Metamorphic relations, fuzzing | A property runner with shrinking |
|   | **How much is enough?** | | | |
| 6 | How much of the system to run | Test doubles, integration and contract tests, Ariane 5 | Mocks, tests between teams | What a stand-in hides |
| 7 | Flaky and slow tests | What a red build is worth, waiting properly, quarantine | Slow suites | Base rates and retries |
| 8 | When two programs run at once | The nightly job and a card payment on one invoice: trying every order of steps, transactions, isolation and locks | How an explorer works, stricter isolation levels | A small model checker |
| 9 | Deciding when it's enough | Harms, monitoring, the rule of three, how independent a second calculation is | Static analysis, security, load and usability tests | |
|   | Review 2 | The whole course | | |
|   | Project: a test strategy for one system | Tactical: what would be noticed today. Strategic: a one-page proposal | | |

## Checked against university courses

Topics were compared with published schedules for
[Cornell CS 5154](https://www.cs.cornell.edu/courses/cs5154/2021fa),
[George Mason SWE 637](https://cs.gmu.edu/media/syllabi/Spring2020/SWE_637KurtzB001.pdf) and
[Carnegie Mellon 17-623](https://mse.s3d.cmu.edu/0_documents/syllabi/fa2021/17623-quality-assurance1.pdf).
Foundations, input space partitioning, coverage, logic coverage and mutation are in the first two, and
are here. So are test doubles (George Mason), regression test selection (Cornell) and static analysis
(Carnegie Mellon). Properties, flaky tests and model checking are not in those schedules, and are
here because working teams meet them.

Left out on purpose:

- **Graph and data-flow coverage.** A large part of two of the courses. Few teams have a tool that reports it, and the exercises don't need it.
- **Symbolic execution and automatic test generation.** Named nowhere. They need a course of their own.
- **Writing a test while building a change, test-first work, code review.** [SENG-100](../SENG-100/).
- **Characterization tests for old code.** [SENG-103](../SENG-103/).
- **Canary releases and monitoring.** [SENG-104](../SENG-104/) and [SENG-105](../SENG-105/).
- **Load, security, usability and accessibility testing.** Lesson 9 says what each one asks, in a table. Their methods need courses of their own.

## Files

| File | What it is |
| --- | --- |
| [index.html](index.html) | The course page. One file, opens from disk. The shared parts are written in by `../sync.mjs` |

Results are not stored here. This repo is public.
