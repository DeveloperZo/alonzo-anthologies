# LOGIC-103: What would have happened otherwise?

<!--
Purpose: What LOGIC-103 covers and leaves out, where it lives, how to change it, and the sources behind it.
Status: draft
Owner: zo
Human id: logic-103-readme
Update trigger: when a lesson, an interactive or a source changes
Last updated: 2027-01-01
-->

Causes and experiments at college level, for a working adult. It starts where
[LOGIC-100](../LOGIC-100/README.md), lesson 6, stops. The course treats every causal claim as a
comparison with something nobody saw, and asks what can fairly stand in for it: random assignment when
you can choose who gets the change, other designs when you can't. The cases come from ordinary
working life, and all are invented.

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/LOGIC-103/)
- **How it works:** [the course guide](../COURSE-GUIDE.md), shared by every course in the series

## Lessons

| # | Lesson | You can then |
| --- | --- | --- |
| 1 | What a cause is compared with | Split a gap into an effect and a head start, and say whose effect it is |
| 2 | What random assignment buys | Say what random assignment guarantees, and work out how often luck alone would match your result |
| 3 | Designing a test you'd believe | Set the unit, outcome, size and stopping point, and say what the test can't catch |
| 4 | When people don't take what they were assigned | Read a test in which people declined, switched or dropped out |
| 5 | What to hold fixed | Draw the causes, and choose what to compare like with like on and what to leave alone |
| 6 | Patterns made by choosing | Spot a link that comes from who was hired, who stayed or who answered |
| 7 | Why the worst improve | Work out how much of an improvement was coming anyway |
| 8 | Borrowing another group's change | Compare two changes, and test the assumption that they'd have matched |
| 9 | Cutoffs and near-lotteries | Compare cases at a line, or cases that met a different nudge, and say what could spoil it |
| 10 | Will it work here? | Carry a result to your own mix of cases, and list what it needs in order to work |
| 11 | What caused this one? | Test the causes of a single event, and say which you named and why |

Each lesson ends in tactical and strategic exercises with answers. Review 1 follows
lesson 6. Review 2 covers the whole course after lesson 11. The project judges a change of the
learner's own and decides how the next round will be run.

## Against college courses

Compared on 2027-01-01 with Hernán and Robins,
[Causal Inference: What If](https://www.hsph.harvard.edu/miguel-hernan/wp-content/uploads/sites/1268/2024/04/hernanrobins_WhatIf_26apr24.pdf) (Harvard, the contents of part I),
Carnegie Mellon's [45-911, Causal Inference](https://www.andrew.cmu.edu/user/fs0v/Syllabi/2024_Causal_Inference_Course.pdf) (2024),
the contents of Scott Cunningham's [Causal Inference: The Remix](https://mixtape.scunning.com/), and
Duke's [Philosophy 693S, Causation](https://public.econ.duke.edu/~kdh9/Courses/Causality%20Course/Causation%20Syllabus%202020.pdf) (2020).

| Topic | Here |
| --- | --- |
| Potential outcomes, average and individual effects, selection bias | Lesson 1 |
| Randomized experiments, chance, blocking | Lessons 2 and 3 |
| Noncompliance, intention to treat, attrition | Lesson 4 |
| Power, interference, clusters | Lesson 3. Checking early is in [LOGIC-102](../LOGIC-102/README.md), lesson 9 |
| Causal diagrams, confounding, mediators, selection bias | Lessons 5 and 6 |
| Regression to the mean | Lesson 7. None of the four lists it as a topic |
| Difference in differences, regression discontinuity, instruments | Lessons 8 and 9. Instruments are brief, and use the arithmetic of lesson 4 |
| Effect modification, standardization, transport | Lesson 10 |
| Counterfactual accounts, overdetermination, actual causes | Lesson 11 |

**Left out, and why:** regression, propensity scores, inverse probability weighting and doubly robust
methods (they need a statistics course first, and the choice of what to hold fixed comes before all of
them), synthetic control and staggered designs (refinements of lesson 8), treatments that change over
time, and the philosophy of what a cause is, such as Hume, regularity, process and mechanism accounts
(lesson 11 uses the counterfactual account and says where it fails). Practice in incident response
is left to the software engineering courses.

## Files

| File | What it is |
| --- | --- |
| [index.html](index.html) | The course. One page that opens from disk. Its shared blocks come from `../shared` |

## Sources

Every finding carries a numbered note. The list, with links and how much of each was read, is the
Sources view of the page. The cases, their figures and the simulations are the course's own. The
simulations run from fixed seeds, so every reader sees the same results.
