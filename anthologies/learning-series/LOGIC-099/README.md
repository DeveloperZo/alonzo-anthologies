# LOGIC-099: Schools of thought and the logic zoo

<!--
Purpose: What LOGIC-099 covers and leaves out, how it differs from the other courses, and how to change it.
Status: draft
Owner: zo
Human id: logic-099-readme
Update trigger: when a lesson, an interactive or a source changes
Last updated: 2027-01-02
-->

The course before LOGIC-100. Zo asked for "the pre-req schools of logic (existentialism etc) and a
strong clear understanding of the schools of thought or the logic zoo of animals" (2026-12-28).

**One situation holds it together.** The reader is head of operations at a company that makes coffee machines.
Dana, the purchasing manager, has written a three-sentence memo proposing a cheaper supplier of heating units, although the current
one was promised business through June, and the managing director wants a recommendation by the end of March.
Each lesson moves that month on, and lesson 10 is the memo the reader would sign.
Owen (production) and Farah (quality) are the other two people with names. Three questions go with it:
How do you know? What matters? Does it follow? Schools of thought answer the first
two, and systems of logic settle the third.

**It differs from the [course guide](../COURSE-GUIDE.md) on purpose.** Zo: "no boards for 099 just
lessons and reviews" (2026-12-28). So it has lessons and reviews
only, with no project. Nothing is locked. Answers are on the page, closed under each question. It also keeps its own
navigation and part pages in place of `outline()`.

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/LOGIC-099/)

## Lessons

| Part | # | Lesson | You can then |
| --- | --- | --- | --- |
| | 1 | Three questions to ask of a memo | Say whether a disagreement is about what's true, what matters or what follows |
| 1. How do you know? | 2 | What would settle a claim | Say what would settle each part of a claim: thinking, looking, or neither yet |
| | 3 | Claims that could turn out wrong | Test whether a claim could turn out wrong, and rewrite one that couldn't |
| 2. What matters? | 4 | What makes a decision right | Give the strongest reason from results, from the act and from the person |
| | 5 | Existentialism: who's choosing? | Spot a hidden choice, and say whose it is |
| 3. Does it follow? | 6 | What "follows" means | Break an argument with one case, and find the sentence it left out |
| | 7 | Must, may and know | Read "must" exactly, and say what follows from each reading |
| | 8 | More than true and false | Tell blank, conflicting and vague entries apart, and name what each repair costs |
| | 9 | Conclusions you can take back | Handle defaults, exceptions and missing records on purpose |
| Together | 10 | The memo, rewritten | Rewrite a recommendation with all three questions, and choose a logic when one is needed |

Every lesson and review ends with tactical exercises and then strategic ones, as the guide describes (Zo, 2027-01-01).
Lessons 3, 7, 9 and 10 have a "This week" exercise, and lessons 5 and 10 a "Your work" one. Most lessons have one strategic case.

**Facts that several lessons share.** Change one and you have to change them all: 2,000 units a year at $100 or $80; an October promise to stay
through June, on which a small supplier kept two people on; 60 days' notice; "fewer than 3 in 100 fail within two years" (lessons 3 and 10);
the last 100 repairs, which are half a year's work on machines under two years old, 30 to 40 of them from the heating unit (8 and 10);
the outside report on an older version (7, 8 and 10); $9,000 to change over, with the certifier's fee (2 and 10).

Review 1 follows lesson 5 and review 2 follows lesson 10. The look-up pages describe the schools and the logics.

## How it's laid out, and why

Zo on the first version (2026-12-29): "Your 099 reads like a detached torso. You introduce list in an
orthogonal way to clarity and understanding. You should be more general and take care to introduce and
compartmentalize to aid focus." These rules came out of that. Keep them when editing.

1. **The whole before the parts.** The three questions come first and stay at the top of every lesson, with the current one marked.
2. **No list before its reason.** A set of schools or logics appears only as answers to a problem the reader has just met.
3. **The idea, then the case, then the name.** A technical term comes last.
4. **One idea to a section, and each example beside the idea it shows.** History, criticism and extra terms go in closed folds under "Going deeper". No lesson text or exercise needs a fold.
5. **The reader is in the situation.** Every lesson opens on where the March decision stands, introduces each person and document before using it,
   and ends its worked example with words the reader could send or say (Zo's note on LOGIC-102, 2027-01-02).

## Against college courses

Compared on 2026-12-28 with [MIT 24.00 Problems of Philosophy](https://ocw.mit.edu/courses/linguistics-and-philosophy/24-00-problems-of-philosophy-fall-2019/syllabus),
[Victoria PHIL 371 Non-Classical Logics](https://www.uvic.ca/humanities/philosophy/assets/docs/courseoutlines/2020_fall/phil-371.pdf) and
[Otago PHIL 312 Advanced Formal Logic](https://www.otago.ac.nz/courses/papers?papercode=PHIL312).

| Topic | Here |
| --- | --- |
| Many-valued, modal, epistemic, temporal, intuitionistic, relevant and paraconsistent logics | Lessons 7 and 8, some of it under Going deeper: what each changes and costs. No proofs or formal semantics |
| Ethics and the meaning of life | Lessons 4 and 5 |
| Knowledge and meaning | Lessons 2 and 3. Pragmatism and logical empiricism are under Going deeper in lesson 3, which teaches one test, falsifiability |
| Conditional logics and counterfactuals | Left out. They need more formal work first |
| God, free will, consciousness, personal identity | Left out. They're problems, not schools |

**Also left out:** schools that would need a course of their own, such as Marxism, critical theory,
structuralism and post-structuralism, feminist philosophy, Ubuntu and other African philosophy, Buddhist, Daoist and Vedanta
philosophy, and medieval scholasticism. Quantum and linear logic are left out of the zoo.

## Files and sources

[index.html](index.html) is the whole course. Its shared blocks come from `../shared` through `node sync.mjs`.
The laws in lesson 8 are computed by the page from the truth tables, not typed in.
The Sources view lists every one. Most are Stanford Encyclopedia of Philosophy entries, read in part through a summarizing reader.
Two of them, George Boole and Phenomenology, still have to be opened (checked 2027-01-02).
Lesson 8's real case, the GM ignition switch, rests on the transcript of a congressional hearing.
