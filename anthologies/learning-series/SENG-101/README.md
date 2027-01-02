# SENG-101: Requirements

<!--
Purpose: What SENG-101 covers and leaves out, and how to change it.
Status: draft
Owner: zo
Human id: seng-101-readme
Update trigger: when a lesson, an exercise or a source changes
Last updated: 2027-01-02
-->

How do you find out what a software change should do? Eight lessons follow one message from Finance, asking
for a late fee, through the weeks before anybody writes the code. The reader leads the team that looks after
Billing at a company selling workshop and office supplies. Each lesson has tactical and strategic exercises
with answers. There are two mixed reviews and a project.

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/SENG-101/)

The look and writing rules are shared with every course: see the [course guide](../COURSE-GUIDE.md).

## Lessons

| # | Lesson | Core concept | To operate |
| --- | --- | --- | --- |
|   | **What problem is this?** | | |
| 1 | The request and the requirement | Requirement, specification, domain assumption | A payment that reaches the record late |
| 2 | Finding out what people need | Stakeholders, sources that differ, asking about real cases | Five hours, six sources |
|   | **What exactly is wanted?** | | |
| 3 | Stories, scenarios and use cases | What each form leaves out | |
| 4 | A rule with one meaning | Glossary, decision table, examples with amounts | Four readings of one sentence |
|   | Review 1 | Lessons 1 to 4 | |
| 5 | Constraints and qualities | Limits that can be checked, and where they come from | Contrast of gray text |
|   | **Is it worth it, and is it right?** | | |
| 6 | Whether the change will work | How often ideas succeed, a measure that moves if the fee works, a small trial, what luck does | Twenty trials of a note with no effect |
| 7 | When people want different things | Words, facts and wants; cost of delay; what waiting costs | The order of three requests |
| 8 | Checking the rule, and changing it | Validation, acceptance examples, prototype, traceability, change control | Six invoices under a wrongly worded rule |
|   | Review 2 | The whole course | |
|   | Project | One waiting request, from sentence to decision | |

## Checked against university courses

Topics were compared with the published syllabi of the
[University of Waterloo's CS 445, Winter 2026](https://student.cs.uwaterloo.ca/~cs445/Winter2026/syllabus/allinone/index.html) and
[Carnegie Mellon's 17-626, Fall 2025](https://mse.s3d.cmu.edu/0_documents/syllabi/fa2025/17626.pdf).
Waterloo's elicitation, prioritizing and negotiating, quality requirements, the reference model of
requirement, specification and assumption, prototyping, and validation are all here. It spends more time on
modeling languages, on estimating and risk, and on a full specification written by a team.
Carnegie Mellon's system boundaries, elicitation, conflicts and use cases are here. Its goal models, personas
and formal obstacle analysis aren't, though asking why and listing extensions do part of that work.

Left out on purpose:

- **Formal specification languages and model checking.** [SENG-102](../SENG-102/) says when they pay.
- **UML and goal models as notations.** A decision table and a list of branches do the job at the size of one change.
- **Requirements that drive a system's structure.** [ARCH-100](../ARCH-100/) lesson 2 owns quality attribute scenarios.
- **Averages against percentiles, and availability targets.** [SENG-105](../SENG-105/) owns them.
- **Estimating, planning and portfolios.** Those belong to the PMO courses.
- **Writing a whole specification document to a standard.** The project asks for working notes and one page for a decision.

EARS sentence patterns, security and privacy requirements, reading techniques for inspections and the evidence on
traceability are in the folds under "Going deeper".

## Files

| File | What it is |
| --- | --- |
| [index.html](index.html) | The course page. One file, opens from disk. The shared parts are written in by `../sync.mjs` |

The late fee is settled in lesson 4: once per invoice, 2% of the unpaid balance (earlier late fees don't count
toward it), half a cent rounded up, when the invoice is 31 or more days past due, not while disputed, and only for invoices due on or after November 1. About 300 customers with contracts of their own are left out at launch (lesson 5), and 100 of them are added in lesson 8.
A fee charged wrongly is taken back by Finance with a credit adjustment (lesson 1). The
company sends about 9,000 invoices a month, and about 400 go more than 30 days past due. The labs compute their
results on the page. Lesson 6's trials are drawn by a random number generator with a fixed start.
