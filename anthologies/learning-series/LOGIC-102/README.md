# LOGIC-102: Evidence and probability

<!--
Purpose: What LOGIC-102 covers and leaves out, where it lives, how to change it, and the sources behind it.
Status: draft
Owner: zo
Human id: logic-102-readme
Update trigger: when a lesson, an interactive or a source changes
Last updated: 2027-01-02
-->

Evidence and probability at college level, for a working adult. It starts where
[LOGIC-100](../LOGIC-100/README.md), lesson 5, stops, so it assumes base rates and the odds form of
Bayes' theorem. One invented situation carries the course: a company replaces its old billing system, the reader
runs the project, and the director keeps asking how sure they are. The research and the named people are real.

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/LOGIC-102/)
- **How it works:** [the course guide](../COURSE-GUIDE.md), shared by every course in the series

## Lessons

| # | Lesson | You can then |
| --- | --- | --- |
| 1 | Starting from past projects | Choose past cases to compare with, and give an honest number for the case in front of you |
| 2 | Numbers that contradict each other | Find the estimates in a risk list that can't all be true, and work out "both" and "at least one" |
| 3 | Failures that come together | Tell when two chances may be multiplied, and put a number on a shared cause |
| 4 | What makes evidence strong | Weigh a sign, or a silence, by comparing how often you'd see it either way |
| 5 | Counting the same evidence twice | Trace evidence to its sources, and count each source once |
| 6 | How the evidence reached you | Correct for who chose what you see, and for what never reached you |
| 7 | What a sample can tell you | Read an interval correctly, and separate luck from a lean that no sample size cures |
| 8 | Testing a change | Read the result of a test, and say what a p-value does and doesn't show |
| 9 | Why good results fade | Judge how much of an announced gain is likely to last, and plan a test that can tell you |
| 10 | Keeping score | Score forecasts, and tell calibrated numbers from useful ones |

The situation moves on with the lessons, and each one ends in an answer to somebody. Later lessons rely on the
earlier answers, so a change in one has to be followed through:

| Lesson | Asked | Answered |
| --- | --- | --- |
| 1 | How sure are we about June? | A bit under 60% that it's late (15 of 24 past projects) |
| 2 | What could go wrong? | Three steps alone give 46%. Tell customers the end of September |
| 3 | How well protected is the new system? | About ten hours a year with both copies down, where the design says one |
| 4 | Should we worry about the vendor, and pay early? | 37%. Let the accountant look first |
| 5 | Two sources now. Pay a second vendor? | 19%, against a line of 25%. Not now, and no early payment |
| 6 | How much of the promised saving can we budget? | Half (4 of 5 clients picked at random from 52) |
| 7 | Do more than a third find the new bill confusing? | Yes, 42% of the 340 reached |
| 8 | Does the early reminder work? | Some evidence: 7 points, interval 0.3 to 13.7 |
| 9 | Did that test mislead us? | Yes. Forecast 2 points, and run it again with 2,300 on each side |
| 10 | How good were your numbers? | Brier score 0.148, against 0.24 for the overall rate |

The finance lead gets two answers: a program to check prices against the approved list (3), and not to tell the
auditors that the new system is no worse (8).

Each lesson ends in tactical and strategic exercises with worked answers. Review 1
follows lesson 6, and review 2 covers the whole course after lesson 10. The closing project has a
tactical part (the evidence on one open question at work) and a strategic part (a position on how your team
makes its estimates over the next year).

## Against college courses

Compared on 2027-01-01 with [MIT 18.05 Introduction to Probability and Statistics](https://ocw.mit.edu/courses/18-05-introduction-to-probability-and-statistics-spring-2022/pages/calendar/),
[Harvard Statistics 110: Probability](https://stat110.hsites.harvard.edu/resource/syllabus) and a
[Philosophy of Probability course](https://faculty.washington.edu/conormw/Teaching/2013/Probability_Summer_2013.htm)
from 2013, hosted on a University of Washington faculty site.

| Topic | Here |
| --- | --- |
| Interpretations of probability (philosophy course), reference classes | Lesson 1, two readings of the several. Classical, logical and propensity accounts are left to the reading |
| Axioms, conditional probability, Dutch books (all three, in parts) | Lesson 2. Betting prices are in folds |
| Independence, common causes, conditional independence (MIT, Harvard) | Lessons 3 and 5 |
| Bayesian updating with odds (MIT) | Lessons 4 and 5, for two rival claims. Continuous priors appear once, as a picture, in a fold in lesson 8 |
| Monty Hall and selection (Harvard) | Lesson 6. Monty Hall is in a fold, as a case at work |
| Confidence intervals, significance tests, comparing Bayes with tests (MIT) | Lessons 7 and 8 |
| Power, repeated looks, false positive risk, replication | Lesson 9. Not in the topic list of any of the three |
| Scoring rules (philosophy course), calibration | Lesson 10 |

**Left out, and why:** counting methods, named distributions, densities, limit theorems and Markov
chains (the working parts of a course for people who'll build models), t-tests, ANOVA, regression and
the bootstrap (methods to look up, once you can read a result), and the foundations debate beyond
a fold in lesson 8. Causes and the design of experiments are in LOGIC-103, and expected value and decisions in LOGIC-105.

## Files

| File | What it is |
| --- | --- |
| [index.html](index.html) | The course. One page that opens from disk. Its shared blocks come from `../shared` |

Each interactive comes after its idea has been explained, and the text says what to look for. Detail that the
main line doesn't need is in closed folds under "Going deeper". Lesson 9 shows what small and large tests announce, and has the simulation of looking at a running test, and lesson 5 the double
counting of one source. LOGIC-103 and LOGIC-104 link to them. The simulations use a seeded generator, so
a first visit shows the same runs each time. The figures
compute what they show from the rates given in the lesson.

## Sources

Every idea taken from somebody else carries a numbered note. The list, with links and what was read of
each, is the Sources view of the page. The 1986 Knight and Leveson paper couldn't be opened, so
lesson 3 uses the authors' own later reply to their critics. Counting the wider group as ten extra
cases (lesson 1) is a teaching form of shrinkage, and the "ten" is a judgment.
