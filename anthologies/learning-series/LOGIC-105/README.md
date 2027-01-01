# LOGIC-105: What should we do, given what we don't know?

<!--
Purpose: What LOGIC-105 covers and leaves out, where it lives, how to change it, and the sources behind it.
Status: draft
Owner: zo
Human id: logic-105-readme
Update trigger: when a lesson, an interactive or a source changes
Last updated: 2027-01-01
-->

An introduction to decision theory and decision analysis at college level, for a working adult. It
starts where evidence stops: there are aims, options and estimates, and somebody has to choose. It
covers one person choosing under risk, choosing without odds, several aims, other people who are
choosing too, and groups. The examples come from ordinary working life, and all are invented.

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/LOGIC-105/)
- **How it works:** [the course guide](../COURSE-GUIDE.md), shared by every course in the series

## Lessons

| # | Lesson | You can then |
| --- | --- | --- |
| 1 | What you're choosing between | Turn "yes or no" into real options and aims, and drop the options that can't win |
| 2 | Good decision, bad result | Judge a decision apart from how it turned out, and leave a record that lets others do the same |
| 3 | Draw the tree, then find what flips it | Work out the expected value of a choice with later choices inside it, and the number that would change it |
| 4 | When the average isn't enough | Say what the average leaves out, and limit what one loss can do |
| 5 | Is it worth finding out first? | Put a ceiling on what a pilot, a study or a delay is worth |
| 6 | When you can't give the odds | Compare options without probabilities, and say what you'd have to believe to pick each |
| 7 | Choosing against the numbers | Leave out money that's gone, and tell a slip from a reason the numbers missed |
|  | Review 1 | Lessons 1 to 7, mixed |
| 8 | Several aims at once | Set weights that mean something, and say what you're trading for what |
| 9 | When others are choosing too | See which agreements will hold, and change the ones that won't |
| 10 | Deciding as a group | Pick a voting rule knowing what it gives up, and spot a result that the agenda made |
|  | Review 2 | The whole course, mostly lessons 8 to 10 |
|  | Project: One decision, and the next ten | Settle and record one real decision, then set how you'll make others like it |

Three questions hold the course together: What are we choosing between? (1 and 2) What if we don't
know how it will go? (3 to 7) What if there's more than one aim, or more than one person? (8 to 10)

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
| Choice under risk, utility | Yes | Yes | Lessons 3, 4 and 7 |
| Choice under ignorance | Yes | | Lesson 6 |
| Decision trees, sensitivity, value of information | | Yes | Lessons 3, 5 and 6 |
| Game theory: equilibrium, coordination, bargaining | Yes | | Lesson 9, two sides with two choices each. Bargaining isn't covered |
| Collective choice, Arrow's theorem | Yes | | Lesson 10, stated and not proved |
| Probability, and what it means | Yes | Yes | In [LOGIC-102](../LOGIC-102/) |
| Causal decision theory | Yes | | Left out |
| Monte Carlo simulation, optimization | | Yes | Left out |
| Several aims, weights | | | Lesson 8 |
| Outcome bias and keeping a record | | | Lesson 2 |

**Left out, and why:** causal against evidential decision theory (a question about unusual cases,
though lesson 1 shows why dominance fails when a choice moves the odds), proofs of the
representation theorem and of Arrow's theorem (stated, with the reading), random choices in
games and bargaining (a game theory course), simulation and optimization tools (software skills). Project risk
registers belong to another course. Architecture decision records are in [ARCH-100](../ARCH-100/).

## Files

| File | What it is |
| --- | --- |
| [index.html](index.html) | The course. One page that opens from disk. Its shared blocks come from `../shared` |

## Sources

Every idea taken from somebody else carries a numbered note. The list, with links, is the Sources
view of the page, and each entry says what was read.

The logarithm used as a scale of utility in lesson 4 is an assumption chosen to show the idea.
The payoffs in lesson 9 and the vote counts in lesson 10 are invented.
