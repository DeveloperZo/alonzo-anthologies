# LOGIC-101: Formal logic

<!--
Purpose: What LOGIC-101 covers and leaves out, where it lives, how to change it, and the sources behind it.
Status: draft
Owner: zo
Human id: logic-101-readme
Update trigger: when a lesson, an interactive or a source changes
Last updated: 2027-01-02
-->

Formal logic at college level, for a working adult. How to write a rule in symbols, check a set of
rules, prove what follows from them, and say what checking can't do. It starts where lessons 1 to 3
of LOGIC-100 stop.

One situation carries the course. A company that looks after buildings is moving its payment and
approval rules from three documents, by Finance, Legal and Operations, into software. The reader owns
the combined rule book, and Priya, who leads the developers, asks what the sentences mean. The
company is invented. These cases are real: a dairy's overtime dispute (lesson 1), a 2024 United States
Supreme Court case (lesson 2), Amazon's policy checker (lesson 4), an audit in Missouri (lesson 6)
and a database fault found by a model checker (lesson 10).

Symbols come in one at a time, each beside the sentence it stands for. Lessons 2 to 10 open with two
closed lists: the rules settled so far, and the symbols met so far. The rules are the `RB` table in
the script, with the lesson that settles each one and the lesson that replaces it. When a lesson
changes a rule, change it there too, and check it against the others.

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/LOGIC-101/)
- **How it works:** [the course guide](../COURSE-GUIDE.md), shared by every course in the series

## Lessons

| # | Lesson | You can then |
| --- | --- | --- |
| 1 | One sentence, two rules | Write a rule in symbols, and find the case that shows which reading its author meant |
| 2 | Two wordings, one rule | Tell whether two wordings agree, push a "not" through, and make a long rule short |
| 3 | Looking for the case that breaks it | Test any argument built from and, or, not and if with a truth tree |
| 4 | Checking the whole rule book | Find the conflicts, the situations the rules can't handle and the redundant rules |
| 5 | Every, some and none | Write "every", "some", "no" and "only", and the search that tests the rule |
| 6 | Who can approve for whom | Read two quantifiers off a grid, and say what an approval rule does and doesn't guarantee |
| 7 | Two different people, and the one owner | Say "two different people", "at most one" and "the", and find the three ways "the" can fail |
| 8 | Proving it for every payment | Prove a claim about "every" or "some", and find the line that breaks a bad proof |
| 9 | Proving it for any number of steps | Prove that something stays true after any number of changes, and find the step that fails |
| 10 | What a checker can and can't settle | Say what a checker's answer does and doesn't show, and when no method exists |

Each lesson ends in tactical exercises (a bounded move on a given case) and strategic ones (a
decision that lasts months or years), with answers. Four of them, in lessons 1, 4, 5 and 7, are for
the learner's own work that week. One mixed review follows lesson 4, and a second follows lesson 10
and covers the whole course. A project in two parts closes it: check a rule book of the learner's
own, then decide how it's kept right for a year.

## Against college courses

Compared on 2027-01-01 with the calendar of
[MIT 24.241 Logic I](https://ocw.mit.edu/courses/24-241-logic-i-fall-2009/pages/calendar/), the schedule of
[Stanford CS103](https://web.stanford.edu/class/archive/cs/cs103/cs103.1262/schedule.html), and the contents of
[forall x: Calgary](https://forallx.openlogicproject.org/html) and the
[Open Logic Text](https://builds.openlogicproject.org/).

| Topic | Where it's taught | Here |
| --- | --- | --- |
| Symbols, scope, translation, equivalence | MIT, forall x, CS103 | Lessons 1 and 2, with normal forms (forall x) |
| Truth trees (tableaux) | Open Logic Text | Lesson 3, with why they can be trusted |
| Consistency, entailment, models | MIT, forall x | Lesson 4, and lesson 10 for quantified sentences |
| Predicates, domains, one and many quantifiers | All four | Lessons 5 and 6 |
| Properties of relations | MIT, forall x | Lesson 6, with transitivity in a fold |
| Identity and definite descriptions | MIT, forall x | Lesson 7 |
| Proofs with quantifiers | MIT, forall x | Lesson 8 |
| Induction | MIT, CS103, Open Logic Text | Lesson 9, with strong induction in a fold |
| Soundness, completeness | MIT, Open Logic Text | Argued for trees in a fold of lesson 3. Stated for quantifiers in a fold of lesson 10 |
| Undecidability, incompleteness | CS103 (unsolvable problems), Open Logic Text | Lesson 10, with a short halting argument and incompleteness in folds |

**Left out, and why:** the full proof of completeness for quantified logic and the formal definition
of truth under an assignment (several lectures each, and nothing later here rests on the details),
function symbols and compactness (not needed for the cases), trees for quantified sentences (lesson 8
uses proofs, and lesson 10 a model finder), modal and other non-classical logics, and automata,
Turing machines and complexity theory, which take 11 of the 28 lectures in CS103.

## Files

| File | What it is |
| --- | --- |
| [index.html](index.html) | The course. One page that opens from disk. Its shared blocks come from `../shared` |

The trees, rule-set checks, grids and model searches on the page are computed by one small logic
engine at the top of its script, which reads the same symbols the lessons use.

## Sources

Every finding taken from somebody else carries a numbered note. The list, with links and what was
read of each, is the Sources view of the page.
