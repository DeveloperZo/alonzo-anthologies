# ARCH-099: Schools of thought in architecture

<!--
Purpose: What ARCH-099 covers and leaves out, and how to change it.
Status: draft
Owner: zo
Human id: arch-099-readme
Update trigger: when a lesson, an interactive or a source changes
Last updated: 2027-01-02
-->

The course before ARCH-100. Good engineers object to the same design for different reasons, because they hold
different ideas of what architecture is, when it should be settled, and what it's for. The course introduces
each school through somebody who thinks that way, then the people who first argued for it.

**One memo holds it together.** At a company that sells workshop and office supplies, the Billing lead proposes
to split Billing out of the order platform before volume pricing launches in nine weeks. The reader leads
engineering and owes an answer. Each lesson takes one colleague's objection, and the last one writes the reply.

It has lessons and reviews, and no project, as every 099 does.

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/ARCH-099/)

The approach, look and length are shared with every course: see the [course guide](../COURSE-GUIDE.md).

## Lessons

| Part | # | Lesson | Who brings it, and the story |
| --- | --- | --- | --- |
| Where to begin | 1 | Three objections to one memo | Orders developer, product manager, finance manager |
| 1. What counts? | 2 | Architecture as structure | Orders developer. Perry and Wolf, 1992 |
| | 3 | Architecture as decisions | Finance manager. Johnson and Fowler, 2003 |
| 2. When? | 4 | Plan first | Partner manager. TRW and the Air Force, 1987 |
| | 5 | Let it emerge | Product manager. Snowbird, 2001 |
| | 6 | Design just enough | Operations engineer. Fairbanks and the mailbox |
| 3. What drives it, and who decides? | 7 | Qualities, and what words mean | Operations and finance. Boehm's one-second contract, Evans's Charge object |
| | 8 | Teams and money | Billing lead and chief technology officer. Conway's two compilers, NASA's ECS in a fold |
| | 9 | Who decides | Billing lead and developer. Harmel-Law's advice process |
| Putting it together | 10 | Answering the memo | Everybody |

Review 1 follows lesson 6 and review 2 follows lesson 10. The look-up page describes fifteen schools and
arrangements: who, claim, best case, blind spot, and when each fits. Evidence, caveats and the COCOMO II
model are in the closed folds under "Going deeper", and nothing in the main text needs them.

## Against university courses

Compared on 2027-01-01 with [Carnegie Mellon 17-633](https://mse.s3d.cmu.edu/courses/0_syllabi/17-633882-architectures-for-software-systems-2025-syllabus.docx.pdf),
[George Mason SWE 443](https://cs.gmu.edu/media/syllabi/Spring2025/SWE_443ReepM001.pdf) and
[Gothenburg DIT349](https://www.gu.se/en/study-gothenburg/fundamentals-of-software-architecture-dit349/syllabus/468ac62d-bc50-11ef-9553-beecfac44351).

| Topic | Here |
| --- | --- |
| What software architecture is, and the architect's role | Lessons 1, 2, 3 and 9. All three cover what it is, and George Mason names the architect's role. Here it's the subject |
| Drivers and quality attributes | Lesson 7, as one of four starting points. How to write scenarios is in ARCH-100 |
| Domain-driven design, and agile approaches | Lessons 5 to 7: the claim each makes and where it fails |
| Recording decisions | Lesson 3 on why they matter. Keeping the records is in ARCH-100 |
| Styles, tactics, evaluation methods, and whether code still matches the design | Left to ARCH-100 and ARCH-103 |

**Also left out:** UML, C4 and other notations, since no school depends on one. Enterprise architecture
frameworks, beyond the idea of a review board, because their subject is a whole company's systems.
Formal architecture description languages. The Scandinavian and "theory building" traditions, which would need a course on
how people understand programs.

## Files and sources

| File | What it is |
| --- | --- |
| [index.html](index.html) | The course page. One file, opens from disk. The shared parts are written in by `../sync.mjs` |

The four interactives (lessons 2, 4, 5 and 8) compute their results on the page. In 2, 5 and 8 the explanation of the
result sits in a closed fold below the tool, so that it doesn't answer the guess. Lesson 4's, in a fold, uses the
published COCOMO II ratings, with a 60% staffing level that is the course's own example. The company's figures
run through the course, so a change to one of them (9 weeks, 75 engineer-days, the estimates of 97, 74, 51 and 23,
the 31 places where Billing reads the order tables) has to be made in lessons 2 to 10 together.
The 23 is always engineer-days and the 31 is always places. The Orders team's 6 days for the partner feed and the
rules for order lines are outside the 74. Lesson 6 says why a night run, a slower run, a bigger server and a read-only copy
don't protect checkout, and lessons 7 to 10 rest on that.
Weeks are counted from the Monday after the memo (Start says so too), so the launch is at the end of week 9 and the building has to end with week 5.
The Sources view says which works were read only in part, or through a summary.
