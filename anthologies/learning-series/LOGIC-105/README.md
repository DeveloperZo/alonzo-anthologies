# LOGIC-105: From belief to decision

<!--
Purpose: What LOGIC-105 covers and leaves out, where it lives, how to change it, and the sources behind it.
Status: draft
Owner: zo
Human id: logic-105-readme
Update trigger: when a lesson, an interactive or a source changes
Last updated: 2027-01-02
-->

An introduction to decision theory and decision analysis at college level, for a working adult. It
starts where evidence stops: there are aims, options and estimates, and somebody has to choose. It
covers one person choosing under risk, choosing without odds, several aims, other people who are
choosing too, and groups.

One situation carries all ten lessons. A company with twelve branches has an outsourced help desk,
its contract ends on June 30, and the reader has to recommend what happens next. The same options and
figures run from lesson 1 to lesson 10, and help desk costs are always for the same three years. The company is
invented. Exercises and reviews use other workplaces. Extra rigor sits in closed folds under "Going
deeper", and nothing in the main text depends on a fold.

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/LOGIC-105/)
- **How it works:** [the course guide](../COURSE-GUIDE.md), shared by every course in the series

## Lessons

| # | Lesson | You can then |
| --- | --- | --- |
| 1 | Finding the real options | Turn a yes-or-no question into a list of things you could really do, and cross out the ones that another option beats |
| 2 | Judging a decision fairly | Tell a poor decision from bad luck, and keep a short record so that other people can tell too |
| 3 | Putting chances and costs together | Compare a sure cost with an uncertain one, and find how sure you'd need to be to change your choice |
| 4 | When the average isn't enough | See when a good average hides a loss you couldn't bear, and explain why two people can sensibly answer the same offer differently |
| 5 | Whether to find out more first | Work out the most that a trial, a study or a short delay could be worth before you pay for it |
| 6 | When nobody can give the odds | Choose between plans when nobody can say how likely each future is, and say what would change your mind |
| 7 | What belongs in the comparison | Leave out money that's already gone, keep in the costs that are still to come, and find out whether a strong feeling has a good reason behind it |
|  | Review 1 | Lessons 1 to 7, mixed |
| 8 | Trading one aim against another | Say how much of one aim you'd give up for another, in units that people recognize, and read what a scoring sheet is really saying |
| 9 | When others are choosing too | Work out whether an agreement will hold, and change the terms when it won't |
| 10 | Deciding as a group | Choose a fair way to count a vote, and notice when the order of the questions decides the result |
|  | Review 2 | The whole course, mostly lessons 8 to 10 |
|  | Project: One decision, and the next ten | Settle and record one real decision, then set how you'll make others like it |

Three questions hold the course together: What could we do? (1 and 2) What if we can't know how it
will go? (3 to 7) What if people want different things? (8 to 10)

Each lesson and review ends in tactical exercises, which have an answer you can check, and strategic
ones, which ask for a commitment over months or years and come with a model answer to compare. The
project has a part of each kind.

## Against college courses

Compared on 2027-01-01 with
[MIT 24.222 Decisions, Games and Rational Choice](https://ocw.mit.edu/courses/24-222-decisions-games-and-rational-choice-spring-2008/pages/syllabus),
a philosophy course, and
[Duke EGRMGMT 580 Decision Models](https://sites.duke.edu/mgmt/files/2025/02/EGRMGMT-580-Decision-Models_syllabus.pdf),
a management course.

| Topic | MIT 24.222 | Duke 580 | Here |
| --- | --- | --- | --- |
| Choice under risk, utility | Yes | Yes | Lessons 3 and 4, with Allais's paradox in a fold in lesson 7 |
| Choice under ignorance | Yes | | Lesson 6 |
| Decision trees, sensitivity, value of information | | Yes | Lessons 3, 5 and 6 |
| Game theory: equilibrium, coordination, bargaining | Yes | | Lesson 9, two sides with two choices each. Bargaining isn't covered |
| Collective choice, Arrow's theorem | Yes | | Lesson 10, with the theorem stated in a fold and not proved |
| Probability, and what it means | Yes | Yes | In [LOGIC-102](../LOGIC-102/) |
| Causal decision theory | Yes | | Left out |
| Monte Carlo simulation, optimization | | Yes | Left out |
| Several aims, weights | | | Lesson 8 |
| Outcome bias and keeping a record | | | Lesson 2 |

**Left out, and why:** causal against evidential decision theory (a question about unusual cases,
though a fold in lesson 3 shows why dominance fails when a choice moves the odds), proofs of the
representation theorem and of Arrow's theorem (stated, with the reading), random choices in
games and bargaining (a game theory course), adjusting for money paid later (said on Start and in a fold
in lesson 3, and left to finance), simulation and optimization tools (software skills). Project risk
registers belong to another course. Architecture decision records are in [ARCH-100](../ARCH-100/).

## Files

| File | What it is |
| --- | --- |
| [index.html](index.html) | The course. One page that opens from disk. Its shared blocks come from `../shared` |

## Sources

Every idea taken from somebody else carries a numbered note. The list, with links, is the Sources
view of the page, and each entry says what was read.

The assumption in lesson 4, that each doubling of money is worth the same, was chosen to show the idea.
The help desk figures, the gains in lesson 9 and the votes in lesson 10 are invented.

## Figures that have to agree

Change one of these and the others have to follow.

- Renewing with repairs: $115,000 + 3 × $495,000 = $1.6 million, used in lessons 1, 3, 5, 8, 9 and 10.
- The three contracts in lesson 6 follow from their terms: a discount for each branch ($4,000, $6,000 rising to $10,000, $12,000), a promise (8, 10, 20) and $15,000 for each branch short, at 8, 12 and 24 branches. Step-up's $72,000 comes back in lesson 10.
- The repairs in lesson 9: $50,000 more than a patch, $150,000 of staff time saved, $165,000 taken off the price.
- The 76% floor in the contract is today's figure from lesson 1. It comes back in lessons 7 (a fold), 8, 9 and 10.
- The self-help site in lesson 7 saves the branches' time, and not desk costs, so a fixed price for the desk doesn't cancel it.
