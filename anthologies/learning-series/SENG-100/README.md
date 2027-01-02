# SENG-100: Getting one change right

<!--
Purpose: What SENG-100 covers and leaves out, and how to change it.
Status: draft
Owner: zo
Human id: seng-100-readme
Update trigger: when a lesson, an interactive or a source changes
Last updated: 2027-01-02
-->

How to describe one change to a running system, build it in steps that hold, and know that it's right.
One case runs through it. The reader leads the Billing team at a supplies company, and Finance asks for a
late fee. Eight lessons, two mixed reviews and a project. Every lesson has tactical and strategic
exercises with worked answers.

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/SENG-100/)

The approach and look are shared with every course: see the [course guide](../COURSE-GUIDE.md).

## Lessons

| # | Lesson | Core concept | To operate |
| --- | --- | --- | --- |
| | **What exactly must change?** | | |
| 1 | Describing the change | Now, wanted, must stay. Reproduction | The first night on 24 invoices |
| 2 | Writing the rule down | Precondition, postcondition, invariant. Changes that are safe for callers | Change a function's promise and run its three callers |
| | **How do you build it without breaking anything?** | | |
| 3 | Releasing in small steps | Release order, and what can't be taken back | Release six pieces in any order |
| 4 | Code another person can read | Names, deciding apart from doing | Count what a reader holds, line by line |
| 5 | When the job stops halfway | Partial failure, idempotence, outbox, error handling | Stop a job and run it again |
| | Review 1 | Lessons 1 to 5 | |
| | **How do you know that it's right?** | | |
| 6 | Tests as you build | A test is worth the mistakes it notices. Regression tests | Put a mistake in and run one test |
| 7 | Finding the cause of a fault | Hypothesis and prediction, bisection | Find one commit in 128 |
| 8 | Reviewing a change, including one a tool wrote | Reading from what has to be true. What a generated change leaves out | Run a generated change on six phone calls |
| | Review 2 | The whole course | |
| | Project | A real change, from request to a decision on its release | |

## Checked against university courses

Topics were compared with the published schedules of
[MIT 6.102, Software Construction, spring 2026](https://web.mit.edu/6.102/www/sp26) and
[Carnegie Mellon 17-214, Principles of Software Construction, spring 2021](https://www.cs.cmu.edu/~charlie/courses/17-214/2021-spring/index.html).
Specifications and testing are in both. Code review and debugging are in MIT's readings. All four are here.

Left out on purpose:

- **Object-oriented design, subtyping, patterns, abstract data types.** Both courses spend weeks on them. Readers here have years of practice, and [ARCH-100](../ARCH-100/) covers modules and interfaces.
- **Concurrency.** A large part of both courses. Two copies of a job, and two people editing one record, are as far as it goes here.
- **Languages, parsing, user interfaces.** Not needed to get one change right.
- **Security** has one fold and one exercise in lesson 8. Running a service securely is in [SENG-105](../SENG-105/).
- **Systematic choice of test cases** is in [SENG-102](../SENG-102/), changing old code in [SENG-103](../SENG-103/), release and migration in [SENG-104](../SENG-104/).

Added beyond both: describing a request, release order, jobs that can be run again, and evidence on AI-written code.

## Files

| File | What it is |
| --- | --- |
| [index.html](index.html) | The course page. One file, opens from disk |
