# LOGIC-100: Does the conclusion follow?

<!--
Purpose: What LOGIC-100 covers and leaves out, where it lives, how to change it, and the sources behind it.
Status: draft
Owner: zo
Human id: logic-100-readme
Update trigger: when a lesson, an interactive or a source changes
Last updated: 2027-01-02
-->

An introduction to logic and argument at college level, for a working adult. The first half is what
a formal logic course covers: connectives, validity, proof and quantifiers. The second half is what
those courses often leave out: probability, Toulmin's argument model, objections, and judging a whole
argument.

One situation carries the course. You run the account managers at a company that sells shift-planning
software to about 200 clients on yearly contracts. A large client, Delmar, is using it less, and Priya
in sales proposes a discount and a training course for every client whose usage drops. You start with the
contract, go on to last year's records, and answer the proposal in lesson 9, where the contract and the
records are used together. The company and its figures
are invented. The public cases in lesson 1 (Rogers and Aliant's contract) and lesson 5 (Michigan's fraud
system) are real.

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/LOGIC-100/)
- **How it works:** [the course guide](../COURSE-GUIDE.md), shared by every course in the series

## Lessons

| # | Lesson | You can then |
| --- | --- | --- |
| 1 | What a sentence rules out | Read a rule or a contract clause exactly: what it allows, what it forbids, and what it leaves open |
| 2 | When a conclusion has to follow | Tell whether a conclusion really follows from its reasons, and show somebody why it doesn't |
| 3 | Proof, one step at a time | Work something out from known facts, in steps that a colleague can check |
| 4 | All, some and none | Say what a claim about "every" or "some" commits you to, and what it takes to show it's wrong |
| 5 | How far evidence moves you | Work out how worried to be when a warning goes off |
| 6 | From past cases to causes | Judge whether one thing causes another, or whether the two only go together |
| 7 | The rule behind a reason | Find the general idea somebody is relying on, and decide how far to trust it |
| 8 | Where an objection lands | Say which part an objection touches, what's left, and what would answer it |
| 9 | Judging a whole argument | Take a full proposal apart, treat it fairly, and answer it at the right strength |

**The contract facts** are used in lessons 1, 2, 3, 5 and 9, so change them together. The standard contract renews
unless the client gives notice by October 31, and all of last year's clients were on it. For a few weeks last January
new clients could take introductory terms, with no notice needed in the first year. Delmar joined then, and lesson 3
proves that it's on the standard contract. Its yearly review is on October 22.

**Rebuttal** has one meaning in lessons 7 and 8 and the reviews: a condition under which the rule doesn't carry you
from the facts to the claim. The claim may still be true.

Lesson 7 teaches the parts of an argument on Marlow, a small client, where the rule holds, and then shows that the
same rule doesn't reach Delmar.

The main line of each lesson has about three new terms. The rest is in closed folds under "Going deeper":
truth tables, the four-card task and the contrapositive (lesson 2), conditional proof and the other proof
rules (lesson 3, useful before LOGIC-101), proving something about any client (lesson 4), deduction, induction and abduction by name (lesson 6), and the six
questions about experts and the named fallacies (lesson 8).

The figures in lessons 5 to 9 belong together, so change them together. Last year: 100 large clients (10
left) and 100 small (60 left). The usage alert went off for 80% of those that left and 20% of those that
stayed, in both sizes. So 8 of 26 large, 48 of 56 small and 56 of 82 in all left after an alert. LOGIC-102
relies on lesson 5 for base rates and odds, and LOGIC-103 on lesson 6 for the table of size and training.

Each lesson ends with up to four tactical exercises and one or two strategic ones, with answers.
Review 1 and project 1 (a claim audit) follow lesson 6. Review 2, over the whole course, and
project 2 follow lesson 9. Project 2 has a tactical part, the decision memo, and a strategic part, a
position on the year after it.

The five placement boards, nine closed-book checks and the review board were removed on 2027-01-01.
The cases the lessons needed from the boards are now in the lessons, and the best of the check cases
are now exercises.

## Against college courses

Compared on 2026-12-27 with [MIT 24.241 Logic I](https://ocw.mit.edu/courses/24-241-logic-i-fall-2009/),
[Athabasca PHIL 254](https://www.athabascau.ca/syllabi/phil/phil254.html),
[Carnegie Mellon's Argument Diagramming](https://oli.cmu.edu/courses/argument-diagramming-open-free/) and the
[forall x: Calgary](https://forallx.openlogicproject.org/forallxyyc.pdf) textbook.

| Topic | Here |
| --- | --- |
| Connectives, translation, truth tables, validity, soundness | Lessons 1 and 2 |
| Natural deduction | Lesson 3, three rules and proof by contradiction, with the other rules for if, and, or and not in a fold. The biconditional rules and long derivations are left to the reading |
| Quantifiers, order of quantifiers, counterexamples | Lesson 4, in words. Proving an "all" and using a "some" are in a fold |
| Argument maps, implied premises, charity, common patterns | Lessons 7 to 9, with six named fallacies and not a full list |
| Probability and causes | Lessons 5 and 6. None of the four covers it in depth |

**Left out, and why:** symbolic translation drills and formal proofs with quantifiers (fluency in
notation, which this course doesn't need), proofs that the system is sound and complete (stated, with
the reading), identity, functions and modal logic (a second course).

## Files

| File | What it is |
| --- | --- |
| [index.html](index.html) | The course. One page that opens from disk. Its shared blocks come from `../shared` |
| [board.json](board.json), [bridge.html](bridge.html) | The first version, ten chapters on [a whiteboard](https://claude.ai/artifact/SJx8PvP45q7tGdFBLai5Mm). Kept for reference, no longer updated |

## Sources

Every idea taken from somebody else carries a numbered note. The list, with links, is the
Sources view of the page.

The strengths in lesson 7 (possibly, probably, certainly) are a teaching
scale. Toulmin gives no formula for them.
