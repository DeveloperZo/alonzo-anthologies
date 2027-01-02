# LOGIC-103: Causes and experiments

<!--
Purpose: What LOGIC-103 covers and leaves out, where it lives, how to change it, and the sources behind it.
Status: draft
Owner: zo
Human id: logic-103-readme
Update trigger: when a lesson, an interactive or a source changes
Last updated: 2027-01-02
-->

Causes and experiments at college level, for a working adult. One made-up company carries the
course. It repairs kitchen equipment from sixty branches in three regions, and the reader is its head
of operations. One region has tried a guided form for taking repair requests and reports that it worked.
The reader is asked whether to pay for it everywhere, and the lessons follow that question from the
first report to the advice on the last region. The research cases are real.

It takes up causes where [LOGIC-100](../LOGIC-100/README.md), lesson 6, stops, and describes again
anything it uses from there.

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/LOGIC-103/)
- **How it works:** [the course guide](../COURSE-GUIDE.md), shared by every course in the series

## Lessons

| # | Lesson | In the company | You can then |
| --- | --- | --- | --- |
| 1 | What a result is compared with | The first report: five branches against five | Split a gap into an effect and a head start |
| 2 | Leaving the choice to chance | A draw among eight more branches | Say what a draw makes fair, and work out how often luck alone would match your result |
| 3 | Planning a test that can answer | The plan for a test at the national support desk, where only second visits cost money | Set the unit, outcome, size, stopping point and decision |
| 4 | When people don't use what they're given | The desk's result, where four in ten ignored the form | Read a trial in which people declined or dropped out |
| 5 | Comparing like with like | Training records from an older system | Draw the causes, and choose what to hold fixed and what to leave alone |
| 6 | Patterns made by how cases were picked | The weekly list of problem jobs, and hiring | Spot a link that comes from how cases got into the group |
| 7 | Why the worst improve anyway | A coach sent to the ten worst branches | Work out how much of an improvement was coming anyway |
| 8 | Learning from another region's change | North adopts the form, South doesn't | Compare two changes, and test the assumption that they'd have matched |
| 9 | Using a cutoff, or a chance event | A refresher course with a pass mark. More briefly, loan machines | Measure the step at a cutoff, and recognize an accident that works like a draw |
| 10 | Will it work somewhere else? | The course's main answer: which of South's branches should have the form | Carry a result to another mix of cases, see when an average hides the decision, and list what it needs |
| 11 | What caused one particular event? | A cold room out for nine days, and a lost contract. Then a case with two sufficient causes, and one with only a test to go on | Test the causes of a single event, and say which you named and why |

Each lesson ends in tactical and strategic exercises with answers. Review 1 follows
lesson 6. Review 2 covers the whole course after lesson 11. The project judges a change of the
learner's own and decides how the next round will be run.

## The company's figures

Lessons 1, 3, 4 and 10 share these, so change them together.

| Figure | Value | Used for |
| --- | --- | --- |
| Form at a branch | $15,000 a year | 55 branches are $825,000, 20 are $300,000 |
| A branch | 1,500 repairs a year, and $10 credit for each day a customer waits | One day saved a repair pays for the form |
| Days saved | 0.4 with a parts store, 3.6 without, 2.0 in West, 1.2 with South's mix | South: 5 branches gain $195,000, 15 lose $135,000 |
| Support desk | 52,000 requests a year, no credit for waiting, $150 a second visit | A point is $78,000, and the form there costs $310,000 |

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
