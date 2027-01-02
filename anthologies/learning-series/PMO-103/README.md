# PMO-103: Delivery and control

<!--
Purpose: What PMO-103 covers and leaves out, how it compares with college courses, and how to change it.
Status: draft
Owner: zo
Human id: pmo-103-readme
Update trigger: when a lesson, an interactive or a source changes
Last updated: 2027-01-02
-->

It asks: **where does the project really stand, and what do we do about it?** Three questions carry it:
Where are we? What's slowing us? What do we do about it? One project runs through every lesson: a company that
services dental equipment is replacing its expense system over twelve months, and the reader takes over at month 6,
when the report is green. Three paces for the rest of the work (month 13.7 and $731k, month 15 and $800k, month 17.3
and $920k) run from lesson 3 through the report, the scope lesson and the options. What slowed the project is found in
lessons 4, 5 and 7 and dealt with in lesson 8, and lesson 9 tells how it ended. Lesson 9 also has a second project,
a document system. The course assumes [PMO-100](../PMO-100/README.md), and PMO-104 follows.

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/PMO-103/)

## Lessons

| # | Lesson | You can then |
| --- | --- | --- |
| 1 | What counts as progress | Choose a rule for credit, and rework a status list so it rests on accepted work |
| 2 | What has the money bought? | Put finished work in dollars, compare it with what was spent, and forecast the total |
| 3 | When will it end? | Measure lateness in months, and give a range with a bad case in it |
| 4 | Flow: why finished work comes out slowly | Read from two counts a week whether waiting is growing, and tell the wait from asking from the wait from starting |
| 5 | Queues and full calendars | Explain why a busy step makes everything late, and find the step that sets the pace |
| | Review 1 | |
| 6 | A status report somebody can act on | Write one that ends in a decision, with colors set by rule |
| 7 | Scope growth and change control | Add up small changes, and set who decides |
| 8 | Recovering a late project | Deal with what slowed it, then cost the ways out and compare them |
| 9 | Stopping | Work out whether to finish, and set the stopping point in advance |
| | Review 2, and the project: a control review of real work, with a tactical part (a decision now) and a strategic part (the year ahead) | |

## Against college courses

Compared on 2027-01-01 with the syllabi of
[MIT ESD.36 System Project Management](https://ocw.mit.edu/courses/esd-36-system-project-management-fall-2012/pages/syllabus) and
[Maryland's Agile Process, Project, and Program Controls](https://epm.umd.edu/edx-course/agile-process-project-and-program-controls/).

| Topic | Here |
| --- | --- |
| Earned value, tracking of cost and schedule (MIT) | Lessons 2 and 3, with earned schedule and the dispute over CPI stability |
| Rework cycles and management corrections by system dynamics (MIT) | Lesson 1 uses the finding and a small model. No building of simulations |
| Critical path, PERT, design structure matrices (MIT) | Left out. Scheduling, and the sum on adding people to a late project, are PMO-101 |
| Risk management and real options (MIT) | Lesson 9 covers stopping. Pricing a test first is PMO-102 |
| Project organization and teams (MIT) | Left out. PMO-104 |
| Agile control, definition of done, limits of earned value (Maryland) | Lessons 1 to 4, as accepted work and flow. No team ceremonies |
| Quality control and testing practice (Maryland) | Left out. The SENG courses |
| Portfolio metrics (Maryland) | Left out. PMO-105 |

Added here and absent from both syllabi: distorted status reports, change thresholds and kill criteria.

## Files

[index.html](index.html) is the whole course. Its shared blocks come from `../shared` through `node sync.mjs`.
The charts are drawn by the page from the stated figures. The real case is the BBC's Digital Media Initiative (lesson 6, and a fold in lesson 9). The Sources view says how much of each work was read.
