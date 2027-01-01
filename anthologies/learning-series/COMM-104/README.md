# COMM-104: Explaining complex things

<!--
Purpose: What COMM-104 covers and leaves out, how it's laid out, what still needs checking, and how to change it.
Status: draft
Owner: zo
Human id: comm-104-readme
Update trigger: when a lesson, an interactive or a source changes
Last updated: 2027-01-01
-->

How do you get someone who doesn't know the subject to use what you know, correctly?

**One request holds it together.** An engineering manager has five minutes to explain two findings and
a $240,000 request to a board with no engineers. Three questions follow: What do they already have?
What does the number mean? What should they look at? The request is rebuilt piece by piece and given in full in lesson 6.

**It differs from the [course guide](../COURSE-GUIDE.md) on purpose.** It has no boards, placement, checks or
locks. Every lesson ends with a tactical and a strategic exercise, each with a "What good looks like" fold.

## Lessons

| Part | # | Lesson | You can then |
| --- | --- | --- | --- |
| | 1 | Why experts explain badly | Find the steps you skipped, and ask a question that shows whether they landed |
| 1. What do they already have? | 2 | Building the explanation | Choose the few pieces a listener needs, order them, and use an analogy with its limit |
| 2. What does the number mean? | 3 | Numbers and risk | State a risk with its base, its period and a fair comparison |
| | 4 | Uncertainty | Give a range that helps a decision, and keep likelihood apart from confidence |
| 3. What should they look at? | 5 | Charts | Turn a dashboard into one chart with its finding as the title |
| | 6 | Slides and demos | Build a slide around one claim, choose between deck and document, run a demo people learn from |
| | | Project | Explain one real thing to one real person, test and revise it, and plan a year of understanding for an organization |

Interactives: two sorters (lessons 1 and 2), 1,000 logins with sliders (3), a range picker for words of chance (4),
and guess-the-ratio (5). Each asks for a guess first.

## Figures that have to agree

The case is invented, and its numbers are used in several lessons. Change them together.

| Figure | Working |
| --- | --- |
| 99.9% uptime allows 8.76 hours a year | 8,760 x 0.001 |
| 21 hours down is 99.76% | 21 / 8,760 = 0.24% |
| Outage by cause: 14 + 3 + 2.5 + 1.5 hours | 21, and the database is 67% |
| 1 in 50 a year is about 1 in 10 over five years | 1 - 0.98^5 = 9.6% |
| 1 in 1,000 a year is about 1 in 200 over five years | 1 - 0.999^5 = 0.5% |
| $240,000 in year one, then $90,000 a year | $150,000 to build + $90,000 to run. Five years: $600,000 |
| Average loss avoided, $114,000 a year | $6 million x (1/50 - 1/1,000). Five years: $570,000 |

## Against college courses

**Not done yet.** The comparison needs at least two published syllabi, and none could be opened when
this was written. Candidates found by search and not read: MIT STS.034 Science Communication, Michigan
SIADS 524 Presenting Uncertainty, and the Rutgers graduate seminar in risk communication.

**Left out on purpose:** purpose, audience and structure of a message (COMM-100), delivery (COMM-101),
persuasion (COMM-103), warnings and crisis (COMM-105), validity of arguments (LOGIC-100), status reports (PMO-104).
Also left out: statistical inference, interactive dashboards, maps, and teaching a skill over months.

## Files and sources

[index.html](index.html) is the whole course. Its shared blocks come from `../shared` through `node sync.mjs`.
The chart of disk failures uses real Backblaze figures. Every other figure without a note is invented.

Each source entry says when only an abstract or another paper's report was read. These claims were dropped because their
source couldn't be opened: that one-sentence comparisons make numbers easier to remember, that "1 in X" wording raises
perceived risk, that chart titles drive recall, that misleading charts do less harm inside an article, and that
explaining a policy softens political views. Each could come back once it has been checked.
