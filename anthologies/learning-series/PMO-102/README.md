# PMO-102: Risk and uncertainty

<!--
Purpose: What PMO-102 covers and leaves out, and how to change it.
Status: draft
Owner: zo
Human id: pmo-102-readme
Update trigger: when a lesson, an interactive or a source changes
Last updated: 2027-01-02
-->

It asks: what could go wrong, and what is it worth doing about it? Three questions carry it: What could
happen? How much does it matter? What will we do about it? One invented project, introduced on the start view,
carries every lesson in the order things happen: the reader runs the move to a new payroll vendor for a 1,200-person
heating and cooling service company in the American Midwest, from August to the first live pay run in January. Lesson 3
sizes its five risks, and lessons 4 to 9 use them: a tree for the old pay records, two stages with a stopping point
each and a decision on November 30, four responses, the vendor's contract, a $50,000 reserve, and the answer to the finance director's question.
The real cases in the main line are Queensland Health's payroll (lesson 6), Carillion's hospitals (lesson 7) and
De Bakker's food company (lesson 9). Exercises use other kinds of work.

Each lesson keeps two or three ideas in its body. Further research, the case against the idea and its limits are in
closed folds under "Going deeper".

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/PMO-102/)
- **Assumes:** [PMO-100](../PMO-100/README.md). **Next:** [PMO-103](../PMO-103/README.md)

## Lessons

| Part | # | Lesson | You can then |
| --- | --- | --- | --- |
| 1. What could happen? | 1 | Writing a risk somebody can act on | Write a risk so that somebody can act on it, and tell it from an issue |
| | 2 | Finding risks | Draw risks out of a plan, past projects and the team before the plan is fixed |
| 2. How much does it matter? | 3 | Sizing risks | Size a risk in real units, say where its chance came from, and show when a matrix has the order wrong |
| | 4 | Deciding with a tree | Compare choices, price a test, and know when the average is the wrong thing to compare |
| | 5 | The long tail | Plan for the case an average hides |
| 3. What will we do about it? | 6 | Responses | Choose what to pay for, with an owner and a trigger |
| | 7 | Contracts, and who pays when the cost changes | Choose a type of contract, and say which risks it can't move |
| | 8 | Reserves, and how much to hold | Size a reserve when risks share a cause, to a stated risk appetite |
| | 9 | Keeping the list alive | Track the reserve against what's left, close risks, and report the result |

Review 1 follows lesson 5 and review 2 follows lesson 9. The project is a risk review of real work that
has to change its plan, budget or contract, with a second page that takes a position on the next year.
Every lesson has tactical exercises, the last one for this week, and at least one strategic exercise.

In the series this course owns procurement, the value of information and reserves for risks that share a cause.
The winner's curse is in PMO-101, and the average reserve for unrelated risks is introduced in PMO-100.

## Against college courses

Compared on 2027-01-01 with [Florida ICM 6762](https://dcp.ufl.edu/wp-content/uploads/2024/05/ICM6762-Syllabus.pdf)
(construction risk management) and [Penn State MANGT 850](https://behrendwc.bd.psu.edu/Course/mangt-850) (project risk analytics).

| Topic | Here |
| --- | --- |
| Risk process: identify, analyze, respond, monitor | Lessons 1 to 3, 6, 8 and 9 |
| Decision trees and the value of information | Lesson 4 |
| Correlation | Lesson 8, through one shared cause. No correlation coefficients |
| Monte Carlo simulation, probability distributions, simulation software | Left out. Ranges and simulation are in PMO-101. Here five risks are worked out exactly |
| Utility theory, decisions with several criteria | Left out. Lesson 4 keeps one rule: rule out what you can't recover from, then compare averages |
| Judgment and bias | Partly, in lessons 2 and 3. Estimating bias is in PMO-101 |
| Contracts | Lesson 7, with choosing among bids in a fold. Neither syllabus lists it, and it's where many projects place their largest risk. Contract law and disputes are left out |

Also left out: safety engineering methods such as fault trees, financial hedging, and insurance law.

## Files

[index.html](index.html) is the whole course. Its shared blocks come from `../shared` through `node sync.mjs`.
The reserve bars, the matrix and the trees are computed by the page from the stated
probabilities and costs, not typed in. The Sources view says what was read of each work.
