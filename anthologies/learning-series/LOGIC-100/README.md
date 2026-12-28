# LOGIC-100: Does the conclusion follow?

<!--
Purpose: What LOGIC-100 covers and leaves out, where it lives, how to change it, and the sources behind it.
Status: draft
Owner: zo
Human id: logic-100-readme
Update trigger: when a lesson, an interactive or a source changes
Last updated: 2026-12-28
-->

An introduction to logic and argument at college level, for a working adult. The first half is what
a formal logic course covers: connectives, validity, proof and quantifiers. The second half is what
those courses often leave out: probability, Toulmin's argument model, objections, and judging a whole
argument. Answered on a real whiteboard. The examples come from ordinary working life, and all are invented.

- **Take it:** [the course](https://claude.ai/artifact/8gqZXCtNKmjr7VFL16TRyE) (private to Zo)
- **Mark it:** [RUBRIC.md](RUBRIC.md) has the answers to the boards and checks, so draw first
- **How it works:** [the course guide](../COURSE-GUIDE.md), shared by every course in the series

## Lessons

| # | Lesson | You can then | Placed by |
| --- | --- | --- | --- |
| 1 | What a sentence rules out | Turn "only if", "unless" and "or" into exact claims, and name the one case that breaks each | Board 1 |
| 2 | Valid, and how to show it isn't | Test whether a conclusion has to follow, and break an argument with a counterexample | Board 1 |
| 3 | Proof, one step at a time | Prove a conclusion in steps somebody else can check | Board 2 |
| 4 | All, some and none | Say exactly what "all", "some" and "every" claim, and refute them with a case | Board 2 |
| 5 | How likely, and why | Work out how far evidence should move you, and tell a sign from a cause | Board 3 |
| 6 | The rule behind the step | Find the unstated rule, and claim no more than it can carry | Board 4 |
| 7 | Where an objection lands | Place an objection, say what's left, and give the reply it needs | Board 5 |
| 8 | Judging a whole argument | Map a full argument, state it fairly, and give a verdict at the right strength | Board 5 |

Each lesson has problems with answers and a closed-book check. Project 1 and a review
board follow lesson 5, and project 2 follows lesson 8. Later courses, LOGIC-101 to 104, are one-line outlines.

## Against college courses

Compared on 2026-12-27 with [MIT 24.241 Logic I](https://ocw.mit.edu/courses/24-241-logic-i-fall-2009/),
[Athabasca PHIL 254](https://www.athabascau.ca/syllabi/phil/phil254.html),
[Carnegie Mellon's Argument Diagramming](https://oli.cmu.edu/courses/argument-diagramming-open-free/) and the
[forall x: Calgary](https://forallx.openlogicproject.org/forallxyyc.pdf) textbook.

| Topic | Here |
| --- | --- |
| Connectives, translation, truth tables, validity, soundness | Lessons 1 and 2 |
| Natural deduction | Lesson 3, eight rules for if, and, or and not. The biconditional rules and long derivations are left to the reading |
| Quantifiers, order of quantifiers, counterexamples | Lesson 4, in words. Proofs with an "all" and a "some" |
| Argument maps, implied premises, charity, common patterns | Lessons 6 to 8, with six named fallacies and not a full list |
| Probability and causes | Lesson 5. None of the four covers it in depth |

**Left out, and why:** symbolic translation drills and formal proofs with quantifiers (fluency in
notation, which this course doesn't need), proofs that the system is sound and complete (stated, with
the reading), identity, functions and modal logic (a second course).

## Files

| File | What it is |
| --- | --- |
| [index.html](index.html) | The course. One page that opens from disk. Its shared blocks come from `../shared` |
| [RUBRIC.md](RUBRIC.md) | What to look for on each board, check, the review board and the projects |
| [board.json](board.json), [bridge.html](bridge.html) | The first version, ten chapters on [a whiteboard](https://claude.ai/artifact/SJx8PvP45q7tGdFBLai5Mm). Kept for reference, no longer updated |

## Sources

Every idea taken from somebody else carries a numbered note. The list, with links, is the
Evidence view of the page. Its own sources come first, then the ones all courses share.

The strengths in lesson 6 (possibly, probably, certainly) are a teaching
scale. Toulmin gives no formula for them.
