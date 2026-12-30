# LOGIC-099: Schools of thought and the logic zoo

<!--
Purpose: What LOGIC-099 covers and leaves out, how it differs from the other courses, and how to change it.
Status: draft
Owner: zo
Human id: logic-099-readme
Update trigger: when a lesson, an interactive or a source changes
Last updated: 2026-12-29
-->

The course before LOGIC-100. Zo asked for "the pre-req schools of logic (existentialism etc) and a
strong clear understanding of the schools of thought or the logic zoo of animals" (2026-12-28).

**One frame holds it together.** The course opens with a three-sentence memo about switching suppliers
and three questions: How do you know? What matters? Does it follow? Schools of thought answer the first
two, and systems of logic settle the third. The memo runs through every part.

**It differs from the [course guide](../COURSE-GUIDE.md) on purpose.** Zo: "no boards for 099 just
lessons and reviews" (2026-12-28). So it has no placement boards, checks, projects or marking guide,
and nothing is locked. Answers are on the page, closed under each question.

- **Take it:** [the course](https://claude.ai/artifact/2Ywj1DkK6ihN2r8Lo6uMF1) (private to Zo)

## Lessons

| Part | # | Lesson | You can then |
| --- | --- | --- | --- |
| | 1 | The three questions | Say whether a disagreement is about what's true, what matters or what follows |
| 1. How do you know? | 2 | Thinking or looking? | Say what would settle a claim: thinking, looking, or neither |
| | 3 | Does the claim say anything? | Test whether a claim could turn out wrong, and rewrite one that can't lose |
| 2. What matters? | 4 | What makes it right? | Give the strongest reason from results, from the act and from the person |
| | 5 | Existentialism: who's choosing? | Spot a hidden choice, and say whose it is |
| 3. Does it follow? | 6 | What "follows" means | Break an argument with one case, and find the sentence it left out |
| | 7 | Adding words: must, may, knows | Read "must" exactly, and say what follows from each reading |
| | 8 | More than true and false | Tell missing, conflicting and borderline apart, and name what each repair costs |
| | 9 | Taking it back: normally, unless | Handle defaults, exceptions and missing records on purpose |
| Together | 10 | Putting it back together | Take an argument apart with all three questions, and choose a logic when one is needed |

Review 1 follows lesson 5 and review 2 follows lesson 10. The look-up pages describe the schools and the logics.

## How it's laid out, and why

Zo on the first version (2026-12-29): "Your 099 reads like a detached torso. You introduce list in an
orthogonal way to clarity and understanding. You should be more general and take care to introduce and
compartmentalize to aid focus." These rules came out of that. Keep them when editing.

1. **The whole before the parts.** The three questions come first and stay at the top of every lesson, with the current one marked.
2. **No list before its reason.** A set of schools or logics appears only as answers to a problem the reader has just met.
3. **The idea, then the case, then the name.** A technical term comes last.
4. **One idea to a section, and each example beside the idea it shows.** History, criticism and extra terms go in closed folds under "Going deeper". A problem that needs a fold is tagged "Deeper".

The Evidence view cites the studies behind these rules and says which are thin.

## Against college courses

Compared on 2026-12-28 with [MIT 24.00 Problems of Philosophy](https://ocw.mit.edu/courses/linguistics-and-philosophy/24-00-problems-of-philosophy-fall-2019/syllabus),
[Victoria PHIL 371 Non-Classical Logics](https://www.uvic.ca/humanities/philosophy/assets/docs/courseoutlines/2020_fall/phil-371.pdf) and
[Otago PHIL 312 Advanced Formal Logic](https://www.otago.ac.nz/courses/papers?papercode=PHIL312).

| Topic | Here |
| --- | --- |
| Many-valued, modal, epistemic, temporal, intuitionistic, relevant and paraconsistent logics | Lessons 7 and 8, some of it under Going deeper: what each changes and costs. No proofs or formal semantics |
| Ethics and the meaning of life | Lessons 4 and 5 |
| Knowledge and meaning | Lessons 2 and 3 |
| Conditional logics and counterfactuals | Left out. They need more formal work first |
| God, free will, consciousness, personal identity | Left out. They're problems, not schools |

**Also left out:** schools that would need a course of their own, such as Marxism, critical theory,
structuralism and post-structuralism, feminist philosophy, Ubuntu and other African philosophy, Buddhist, Daoist and Vedanta
philosophy, and medieval scholasticism. Quantum and linear logic are left out of the zoo.

## Files and sources

[index.html](index.html) is the whole course. Its shared blocks come from `../shared` through `node sync.mjs`.
The laws in lesson 8 are computed by the page from the truth tables, not typed in.
The Evidence view lists every source. Most are Stanford Encyclopedia of Philosophy entries, some read in part.
