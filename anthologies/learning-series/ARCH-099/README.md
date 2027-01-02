# ARCH-099: Schools of thought in architecture

<!--
Purpose: What ARCH-099 covers and leaves out, and how to change it.
Status: draft
Owner: zo
Human id: arch-099-readme
Update trigger: when a lesson, an interactive or a source changes
Last updated: 2027-01-01
-->

The course before ARCH-100. Good engineers disagree about the same design because they hold different
ideas of what architecture is, when it should be settled, and what it's for. The course gives each
school its strongest case, then its blind spot.

**One memo holds it together.** It proposes to split billing out of an order platform into its own
service before a pricing launch in nine weeks. Three questions sort the objections to it: What counts
as architecture here? When should it be settled? What should drive it, and who decides?

It has lessons and reviews, and no project, as every 099 does.

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/ARCH-099/)

The approach, look and length are shared with every course: see the [course guide](../COURSE-GUIDE.md).

## Lessons

| Part | # | Lesson | You can then |
| --- | --- | --- | --- |
| The whole | 1 | The three questions | Tell what a remark about a design is asking, and what would move its author |
| 1. What counts? | 2 | Architecture as structure | Say which drawing answers which question, and what a structure leaves out |
| | 3 | Architecture as decisions | Split a proposal into decisions, and sort them by the cost of undoing |
| 2. When? | 4 | Plan first | Choose the few parts that deserve design up front |
| | 5 | Let it emerge, or design just enough | Work out the date on which an alternative disappears |
| 3. What drives it, and who decides? | 6 | What should drive the design | Test a boundary against quality, domain, organization and money |
| | 7 | Who decides | Route a decision by who bears its cost |
| Together | 8 | Reading a proposal with all three questions | Turn a vague memo into one that can be approved |

Review 1 follows lesson 5 and review 2 follows lesson 8. The look-up page describes fifteen schools and
arrangements: who, claim, best case, blind spot, and when each fits.

## Against university courses

Compared on 2027-01-01 with [Carnegie Mellon 17-633](https://mse.s3d.cmu.edu/courses/0_syllabi/17-633882-architectures-for-software-systems-2025-syllabus.docx.pdf),
[George Mason SWE 443](https://cs.gmu.edu/media/syllabi/Spring2025/SWE_443ReepM001.pdf) and
[Gothenburg DIT349](https://www.gu.se/en/study-gothenburg/fundamentals-of-software-architecture-dit349/syllabus/468ac62d-bc50-11ef-9553-beecfac44351).

| Topic | Here |
| --- | --- |
| What software architecture is, and the architect's role | Lessons 1, 2, 3 and 7. The three courses open with it. Here it's the subject |
| Drivers and quality attributes | Lesson 6, as one of four starting points. How to write scenarios is in ARCH-100 |
| Domain-driven design, and agile approaches | Lessons 5 and 6: the claim each makes and where it fails |
| Recording decisions | Lesson 3 on why they matter. Keeping the records is in ARCH-100 |
| Styles, tactics, evaluation methods, erosion | Left to ARCH-100 and ARCH-103 |

**Also left out:** UML, C4 and other notations, since no school depends on one. Enterprise architecture
frameworks, beyond the idea of a review board, because their subject is a whole company's systems.
Formal architecture description languages. The Scandinavian and "theory building" traditions, which would need a course on
how people understand programs.

## Files and sources

| File | What it is |
| --- | --- |
| [index.html](index.html) | The course page. One file, opens from disk. The shared parts are written in by `../sync.mjs` |

The four interactives compute their results on the page. Lesson 4 uses the published COCOMO II
ratings, with a 60% staffing level that is the course's own example. Lessons 2, 5 and 6 use the invented order platform's figures, so a change to one of those (9 weeks, 75
engineer-days, the estimates of 97, 74, 51 and 23) has to be made in lessons 5 to 8 together.
The Sources view says which works were read only in part, or through a summary.
