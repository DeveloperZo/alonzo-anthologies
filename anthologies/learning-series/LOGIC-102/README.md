# LOGIC-102: Evidence and probability

<!--
Purpose: What LOGIC-102 covers and leaves out, where it lives, how to change it, and the sources behind it.
Status: draft
Owner: zo
Human id: logic-102-readme
Update trigger: when a lesson, an interactive or a source changes
Last updated: 2027-01-01
-->

Evidence and probability at college level, for a working adult. It starts where
[LOGIC-100](../LOGIC-100/README.md), lesson 5, stops, so it assumes base rates and the odds form of
Bayes' theorem. The examples are ordinary working cases (suppliers, releases, hiring, online tests),
and all are invented.

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/LOGIC-102/)
- **How it works:** [the course guide](../COURSE-GUIDE.md), shared by every course in the series

## Lessons

| # | Lesson | You can then |
| --- | --- | --- |
| 1 | Starting from past projects | Choose past cases to compare with, and give an honest number for the case in front of you |
| 2 | Numbers that contradict each other | Find the impossible pairs in a set of estimates, and work out "and", "or" and "given" |
| 3 | Failures that come together | Tell when two chances may be multiplied, and put a number on a shared cause |
| 4 | What makes evidence strong | Weigh a sign, or a silence, by comparing how often you'd see it either way |
| 5 | Counting the same evidence twice | Trace evidence to its sources, and count each source once |
| 6 | How the evidence reached you | Correct for who chose what you see, and for what never reached you |
| 7 | What a sample can tell you | Read an interval correctly, and separate luck from a lean that no sample size cures |
| 8 | What a p-value says | Say what a test result does and doesn't show, and what you'd add to get a probability |
| 9 | Why surprising results fade | Estimate how many announced wins are false, and run tests that keep their error rate |
| 10 | Keeping score | Score forecasts, and tell calibrated numbers from useful ones |

Each lesson ends in tactical and strategic exercises with worked answers. Review 1
follows lesson 6, and review 2 covers the whole course after lesson 10. The closing project has a
tactical part (an evidence file for one live claim) and a strategic part (a position on how your team
makes such claims over the next year).

## Against college courses

Compared on 2027-01-01 with [MIT 18.05 Introduction to Probability and Statistics](https://ocw.mit.edu/courses/18-05-introduction-to-probability-and-statistics-spring-2022/pages/calendar/),
[Harvard Statistics 110: Probability](https://stat110.hsites.harvard.edu/resource/syllabus) and a
[Philosophy of Probability course](https://faculty.washington.edu/conormw/Teaching/2013/Probability_Summer_2013.htm)
from 2013, hosted on a University of Washington faculty site.

| Topic | Here |
| --- | --- |
| Interpretations of probability, reference classes (philosophy course) | Lesson 1, two readings of the several. Classical, logical and propensity accounts are left to the reading |
| Axioms, conditional probability, Dutch books (all three, in parts) | Lesson 2 |
| Independence, common causes, conditional independence (MIT, Harvard) | Lessons 3 and 5 |
| Bayesian updating with odds (MIT) | Lessons 4 and 5, for two rival claims. Continuous priors appear once, as a picture, in lesson 8 |
| Monty Hall and selection (Harvard) | Lesson 6, as a case at work |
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

Every interactive waits for an estimate before it shows a result, and the text that gives the result away
appears after the run. Lesson 9 has the simulation of looking at a running test, and lesson 5 the double
counting of one source. LOGIC-103 and LOGIC-104 link to them. The simulations use a seeded generator, so
a first visit shows the same runs each time. The figures
compute what they show from the rates given in the lesson.

## Sources

Every idea taken from somebody else carries a numbered note. The list, with links and what was read of
each, is the Sources view of the page. The 1986 Knight and Leveson paper couldn't be opened, so
lesson 3 uses the authors' own later reply to their critics. Counting the wider group as ten extra
cases (lesson 1) is a teaching form of shrinkage, and the "ten" is a judgment.
