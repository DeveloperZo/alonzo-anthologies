# PMO-101: Estimating and scheduling

<!--
Purpose: What PMO-101 covers and leaves out, and how to change it.
Status: draft
Owner: zo
Human id: pmo-101-readme
Update trigger: when a lesson, an interactive or a source changes
Last updated: 2027-01-02
-->

It asks: when will it be done, and how sure are we? Three questions carry it: how big is it, what
order and with whom, and what can we promise. One invented project, moving payroll to a new vendor,
runs through the lessons in the order things would happen: you run the move, finance wants a date, and each lesson opens
with where the project stands. The reply to finance is drafted in lesson 1, becomes a written promise in lesson 8, and lesson 9 says what happened to it: payroll switched on day 70, inside the promise of day 80. Most studies, and the limits of each idea, sit in closed folds under "Going deeper", and no numbered exercise needs one. Each lesson ends its main line with "In short". It assumes [PMO-100](../PMO-100/) and leads to [PMO-102](../PMO-102/).

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/PMO-101/)

## Lessons

| # | Lesson | You can then |
| --- | --- | --- |
| 1 | Estimate, target, commitment | Say how sure you are of a date, and keep the three apart |
| 2 | Why estimates run low | Name the cause at work, and pick the cure for it |
| 3 | The outside view | Forecast from projects that already finished, and name the way an estimate was made |
| 4 | Building up from parts | Average ranges before adding them, and tell when a total looks too certain because its tasks share a cause |
| | Review 1 | |
| 5 | Dependencies and float | Find total and free float, near-critical paths and merge points |
| 6 | People are limited | Level a schedule, price a shorter one, and decide whether adding people helps |
| 7 | Forecasting by simulation | Forecast from task ranges or from past pace |
| 8 | One buffer, and a promise | Keep the spare time in one place, and put a promise in writing that others can plan on |
| 9 | How sure to be, and when to say it's changed | Choose a date by what late costs against early, and update it |
| | Review 2, and the project | Write a forecast and a promise for real work, and take a position on how your team forecasts next year |

Every lesson and review has tactical and strategic exercises with answers.

For the series, this course owns commitment, anchoring, adding people to a late project, the winner's curse, merge bias and the plan for a
release. It links out for the two passes (PMO-100), pooled reserves (PMO-102) and too much
work at once (PMO-105).

## Against college courses

Compared on 2027-01-01 with [MIT ESD.36 System Project Management](https://ocw.mit.edu/courses/esd-36-system-project-management-fall-2012/pages/syllabus)
and [University of Florida ICM6761 Construction Planning and Scheduling](https://dcp.ufl.edu/wp-content/uploads/2024/05/ICM6761-Syllabus.pdf).

| Topic | Here |
| --- | --- |
| Critical path, float, precedence networks | Lesson 5, with both passes worked out |
| PERT and uncertainty | Lesson 4, with its failures against real records. Adding variances is in a fold |
| Monte Carlo | Lesson 7, run live in the page |
| Resource constraints and cost of shortening | Lesson 6 |
| Critical chain | Lesson 8, with the case against it |
| Earned value and progress monitoring | [PMO-103](../PMO-103/) |
| Design structure matrix, system dynamics | Left out. They model rework and iteration, and need a course of their own |
| Linear and repetitive scheduling, construction simulation | Left out. Specific to construction |
| Activity-on-arrow diagrams | Left out. Precedence networks do the same job |

Here and in neither syllabus page: reference class forecasting, selection of the lowest estimate, and choosing a confidence level by cost.

## Real cases and invented ones

Daniel Kahneman's textbook team (lesson 3) is the real project in the main line, read in an excerpt from his own book. The cabinet
maker, its payroll move and its six earlier vendor changes are invented. The benefits project in lesson 2 is one of those six (1.50).

## Files

[index.html](index.html) is the whole course. The simulation, the network passes and the charts are computed
in the page from one block, marked "the payroll model", with a fixed seed. Change a task range there and the numbers in the text
have to be recomputed. Each trial multiplies all tasks by one factor (average 1, standard deviation 15%), and the
parallel run never takes less than 20 days. The factor doesn't correct for estimates that are low throughout, and lesson 7 says so. The Sources view says what was read of each work, and how.
