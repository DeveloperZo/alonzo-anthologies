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

## Lessons

| Part | # | Lesson | You can then |
| --- | --- | --- | --- |
| | 1 | Why experts explain badly | Find the steps you skipped, and ask a question that shows whether they landed |
| 1. What do they already have? | 2 | Building the explanation | Choose the few pieces a listener needs, order them, and use an analogy with its limit |
| 2. What does the number mean? | 3 | Numbers and risk | State a risk with its base, its period and a fair comparison |
| | | Review 1 | New cases from lessons 1 to 3 |
| | 4 | Uncertainty | Give a range that helps a decision, and keep likelihood apart from confidence |
| 3. What should they look at? | 5 | Charts | Turn a dashboard into one chart with its finding as the title |
| | 6 | Slides and demos | Build a slide around one claim, choose between deck and document, run a demo people learn from |
| | | Review 2 | New cases from all six lessons |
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
| The separate copies alone: $60,000, then $20,000 a year | Part of the $240,000 and the $90,000. Used in the lesson 6 script |
| 7 hours of outage left once the database cause is gone | 21 - 14, inside the 8.76 promised |
| $240,000 in year one, then $90,000 a year | $150,000 to build + $90,000 to run. Five years: $600,000 |
| Average loss avoided, $114,000 a year | $6 million x (1/50 - 1/1,000). Five years: $570,000 |

## Against college courses

**Not done.** The shared fetch budget ran out before any syllabus could be opened, twice. The pages to
open are [MIT STS.034 Science Communication](https://ocw.mit.edu/courses/sts-034-science-communication-a-practical-guide-fall-2011/pages/syllabus/)
and [Michigan SIADS 524 Presenting Uncertainty](https://www.si.umich.edu/sites/default/files/inline-files/2023.Winter_%20SIADS%20524%20Syllabus.pdf).
The list below is our own choice and hasn't been checked against them.

**Left out on purpose:** purpose, audience and structure of a message (COMM-100), delivery (COMM-101),
persuasion (COMM-103), warnings and crisis (COMM-105), validity of arguments (LOGIC-100), status reports (PMO-104).
Also left out: statistical inference, interactive dashboards, maps, and teaching a skill over months.

## Files and sources

[index.html](index.html) is the whole course. Its shared blocks come from `../shared` through `node sync.mjs`.
The chart of disk failures uses real Backblaze figures. Every other figure without a note is invented.

**Limits of the sources.** Hinds and Budescu were read as abstracts, McDowell and Jacobs as a conference abstract plus
the figures quoted by Weber, and the US intelligence ranges come through Wintle.

**Checked again on 2027-01-01 against the paper:** Rozenblit and Keil, Tullis and Feder, Talevski, Bullock, Alfieri, Steen,
Trninic, Akl, and Weber. **Not checked a second time,** because the budget ran out: the other sources.

**Left off the page until a source is opened:** that "1 in X" wording raises perceived risk (Sirota and others),
that chart titles drive recall (Borkin and others, 2016), and that one-sentence comparisons make numbers easier to
remember (Barrio and others, 2016). The full US intelligence scale is in ICD 203 on dni.gov. With it open, the range picker in lesson 4 can go from
two phrases to four.
