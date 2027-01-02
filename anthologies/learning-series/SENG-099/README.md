# SENG-099: What software engineering is

<!--
Purpose: What SENG-099 covers and leaves out, and how to change it.
Status: draft
Owner: zo
Human id: seng-099-readme
Update trigger: when a lesson is written or a source changes
Last updated: 2027-01-02
-->

The foundation course for the SENG series. The reader leads the Billing team at a company that sells
workshop and office supplies, and has just been asked for a 2% late fee. The course looks at everything
that would have to go right, from reading the message to answering it. No programming is needed.

Seven lessons and two reviews. A 099 has no project.

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/SENG-099/)

The approach and look are shared with every course: see the [course guide](../COURSE-GUIDE.md).
The same company and the same late fee run through SENG-100 to SENG-105.

## Lessons

| # | Lesson | Core concept |
| --- | --- | --- |
|   | **What has to go right?** | |
| 1 | One request, three questions | Validation, verification, evolution; how long code has to last |
| 2 | Why software is hard | Essential and accidental difficulty; the most a tool can save |
|   | **How do we find out whether it's right?** | |
| 3 | Plan first, or learn as you go? | Uncertainty and cost of reversal; Royce; prototyping against specifying |
| 4 | Ways to check a program | Test, inspect, prove, observe; what each leaves open |
|   | Review 1 | Lessons 1 to 4, mixed |
|   | **How should we work over the years?** | |
| 5 | What the code doesn't say | The theory of a program; where knowledge is thin |
| 6 | What counts as evidence | Two studies of AI assistants compared; ranges, selection, and what they mean for one's own team |
| 7 | How much care, and who to tell | Care fitted to harm; the Post Office Horizon case; reporting a known risk |
|   | Review 2 | The whole course, mixed, with two exercises on the reader's own system |

## Checked against university courses

Topics were compared with the published schedules for
[Carnegie Mellon 17-313](https://cmu-313.github.io/_old/2020) (2020) and
[University of Washington CSE 403](https://courses.cs.washington.edu/courses/cse403/25au/) (autumn 2025).
Process, quality assurance, inspection, and learning from a failure or from ethics appear in one or
both, and are here. Evidence about software practice gets a lesson of its own, which neither schedule lists.

Left out on purpose:

- **Requirements, testing, debugging, version control, delivery and operations.** SENG-100 to SENG-105 teach them.
- **Architecture and design.** See [ARCH-100](../ARCH-100/).
- **Kept in closed folds.** Lehman's laws, how much work follows a release, the 28 to 1 ratio between programmers, technical debt, the spiral and the names of agile methods, and the cost of late defects. The lessons don't depend on them.
- **Estimation and planning.** They belong to the PMO courses.
- **Security.** One sentence in lesson 4 points to SENG-100, lesson 8.
- **Team projects, intellectual property and machine learning systems.** The first doesn't suit solo study. The others are subjects of their own.

## Files

| File | What it is |
| --- | --- |
| [index.html](index.html) | The course page. One file, opens from disk |

Results are not stored here. This repo is public.
