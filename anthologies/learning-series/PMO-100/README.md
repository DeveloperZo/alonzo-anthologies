# PMO-100: Project management

<!--
Purpose: What PMO-100 covers and leaves out, and how to change it.
Status: draft
Owner: zo
Human id: pmo-100-readme
Update trigger: when a lesson, an interactive or a source changes
Last updated: 2027-01-02
-->

The core project course: one project from request to close. It asks **"Will this project deliver what it
was approved for?"** through three questions: What did we agree to? What will it take? Are we still on course?

One worked project, moving a 120-person insurance broker in Denver to a smaller office, runs through every lesson on a single set of numbers.
The reader runs the move, and each lesson opens with where it is now: lessons 1 to 7 plan it, 8 and 9 are in week 13, and 10 closes it and reports the benefit a year later. The exercises use other projects, mostly
outside an office. One case continues: the clinic's scanner in lesson 4 comes back, with the same plan, in lessons 9 and 10.

Facts to keep the same everywhere: the last tenant left walls, lighting and air conditioning, and the new landlord pays for
carpet and paint, so the $160,000 build-out is six meeting rooms with their power and lighting. Stopping just before the building
contract is signed in week 7 costs up to $157,000. The new landlord holds the floor until the contract for the building work is signed
(planned for week 7, week 8 in the event), and the new lease is signed that day. No rent is due on it until the old lease
ends in week 26, and then it comes from the yearly office budget, outside the project's $500,000. The first network
installer closed down during planning (lesson 6), and IT had hired another by week 13 (lesson 8).

Each lesson and review has tactical exercises (do it now, on given facts)
and strategic ones (commit to something whose effects run for months or years).

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/PMO-100/)
- **Next:** PMO-101, estimating and scheduling in depth

## Lessons

| Part | # | Lesson | You can then |
| --- | --- | --- | --- |
| 1. What did we agree to? | 1 | The charter and the business case | Get a project approved on one page, including what would stop it |
| | 2 | Scope and the work breakdown | Break the result into pieces that add up to all of it, and say what's left out |
| 2. What will it take? | 3 | From hours to weeks, and a range | Turn hours into weeks, and give a good, likely and bad case for each job |
| | 4 | The schedule and the critical path | Work out the finish, the float, and which delays move it |
| | 5 | What's promised, and what's held back | Watch what's committed as well as spent, and hold two reserves in the open |
| | 6 | What could go wrong | Keep a short risk list that people act on, and size the reserve |
| | 7 | Who does what | Give each decision one owner, with limits agreed in advance |
| 3. Are we still on course? | 8 | Tracking against the plan | Set the baseline over time, report finished work, and say what the gap is made of |
| | 9 | Changing the plan on purpose | Price a change before anyone agrees to it |
| | 10 | Closing | Hand over, name who checks the benefit, and run a review that changes something |

Review 1 follows lesson 4 and review 2 follows lesson 10. The project is a plan of three to five pages for
something real and one tracked reporting cycle, then one page on where it should be in a year.
The later PMO courses can carry on with the same plan.

## Against college courses

Compared on 2027-01-01 with [Duke EGRMGMT 560 Project Management, spring 2025](https://sites.duke.edu/mgmt/files/2025/02/EGRMGMT-560-ProjectManagement_syllabus_spring25.pdf)
and [Penn State WF ED 405](https://courses.worldcampus.psu.edu/welcome/wfed405/001/common/syllabus.html).

| Topic | Here |
| --- | --- |
| Charter, scope statement, work breakdown | Lessons 1 and 2 |
| Cost and schedule estimation, network diagrams | Lessons 3 to 5, and PMO-101 in depth |
| Risk | Lesson 6 in brief, PMO-102 in depth |
| Monitoring, control and earned value | Lessons 8 and 9 in brief, PMO-103 in depth |
| Closing | Lesson 10 |
| Quality planning | Lesson 2 for tests and who accepts. Lesson 4, in a fold: when to check, cost of quality, assurance and control |
| Estimate, target and commitment, anchoring | Left to PMO-101 |
| Agile project management | Left to PMO-099, which compares ways of working |
| Procurement and contracts | Left to PMO-102 |
| Strategy and portfolios | Left to PMO-105 |
| Teams, leadership and stakeholders | Lesson 7 covers roles only. The rest is in PMO-104 |
| Communication, negotiation, meetings | Left to the COMM courses |
| Leadership styles, certification process lists | Left out. The course teaches what to decide, not a body's vocabulary for it |
| Scheduling software | Left out. Every method here can be done by hand, and tools change |

## Files

[index.html](index.html) is the whole course. Its shared blocks come from `../shared` through `node sync.mjs`.
The page computes the network, the floats, the risk chart and the tracking figures from the office move's data. They aren't typed in.
The numbers in the text were checked with a separate script when the course was written.

This course owns the series' definitions of cost baseline, contingency reserve and management reserve (lesson 5),
baseline (lesson 8), quality assurance and control (lesson 4), and the
basics of RACI (lesson 7). Change them here first, then check PMO-102 to PMO-105.
