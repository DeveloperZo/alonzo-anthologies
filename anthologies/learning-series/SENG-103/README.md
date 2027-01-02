# SENG-103: Working in existing code

<!--
Purpose: What SENG-103 covers and leaves out, and how to change it.
Status: draft
Owner: zo
Human id: seng-103-readme
Update trigger: when a lesson is written, an exercise changes, or a source changes
Last updated: 2027-01-02
-->

How do you change code that's already running? The course follows one company. The reader leads the
team for Billing, and a late fee has to go into nine-year-old code that nobody there wrote. After
that comes the rest of Billing: what to improve, and what to replace.

Seven lessons, two mixed reviews and a project. Every lesson has tactical and strategic exercises.

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/SENG-103/)

The voice, look and standard are shared with every course: see the [course guide](../COURSE-GUIDE.md).

## Lessons

| # | Lesson | Where the story is | What the reader operates |
| --- | --- | --- | --- |
|   | **What does it do now?** | | |
| 1 | Reading unfamiliar code | Where the fee would go, and whom it would charge | Searches eight files for what ends a dispute |
|   | **How do I change it safely?** | | |
| 2 | Pinning down behavior | The job is recorded before anybody touches it | Compares two versions on 9,000 made-up invoices |
| 3 | Refactoring in steps | Room is made, lost disputes are put back, and the fee goes in | Judges five "cleanups", each run on 2,000 random invoices |
|   | **Which old code is worth improving?** | | |
| 4 | Finding where the trouble is | Twelve days to spend on Billing | Picks a ranking, checked on two real repositories |
| 5 | Technical debt as a decision | The balance, right today and written in three places | A payback model |
|   | Review 1 | Lessons 1 to 5 | |
|   | **When should old code be replaced?** | | |
| 6 | Changing what others rely on | The old layout of the statement file | Changes a line of the file and runs the six programs that read it |
| 7 | Repair, replace or leave it | A proposal to rewrite Billing | A rewrite chasing a growing system |
|   | Review 2 | The whole course | |
|   | Project | One safe change and one proposal | |

## Checked against university courses

Topics were compared with published material for
[Rose-Hulman CSSE 575, Software Maintenance and Evolution](https://www.rose-hulman.edu/class/csse/csse575/syllabus.html),
[Dalhousie CSCI 6308, Software Maintenance and Evolution](https://web.cs.dal.ca/~masud/teaching/CSCI-6308-Syllabus-Winter2026.pdf)
and the fall 2026 schedule of
[Carnegie Mellon 17-313](https://github.com/CMU-313/cmu-313.github.io).
Understanding code, finding a feature in it, refactoring, code smells and learning from the repository's
history are in one or more of them, and are here.

Left out on purpose:

- **Impact analysis across a system, reengineering and reverse engineering of designs.** [ARCH-100](../ARCH-100/) has change impact. Recovering a whole design is a course of its own.
- **How AI tools affect code quality and speed.** Lesson 1 has a fold on reading with them. [SENG-099](../SENG-099/) examines the main trial.
- **Design patterns and SOLID.** Design material, and ARCH's.
- **Triage, duplicate detection and automated repair.** Research topics for tool builders. Debugging is in [SENG-100](../SENG-100/).
- **A catalog of refactorings.** The reader's IDE has one. The lesson teaches how to tell whether a step changed anything.
- **Trust in dependencies.** [SENG-104](../SENG-104/) has the supply chain. Version numbers and an upgrade policy are in folds in lesson 6.
- **Who knows the code.** [SENG-099, lesson 5](../SENG-099/#lesson-5) teaches it. Lesson 7 links there and keeps the truck factor in a fold.

## Files

| File | What it is |
| --- | --- |
| [index.html](index.html) | The course page. One file, opens from disk. The shared parts come from `../shared` |

The counts in lesson 4 were made on 2027-01-02 from the public repositories of
[nopCommerce](https://github.com/nopSolutions/nopCommerce) (at `7dc3396c`) and
[Kill Bill](https://github.com/killbill/killbill) (at `36c3921d`). How they were counted, and what's
weak about it, is in a fold on the page.
