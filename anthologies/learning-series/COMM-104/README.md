# COMM-104: Explaining complex things

<!--
Purpose: What COMM-104 covers and leaves out, how it's laid out, what still needs checking, and how to change it.
Status: draft
Owner: zo
Human id: comm-104-readme
Update trigger: when a lesson, an interactive or a source changes
Last updated: 2027-01-02
-->

How do you get someone who doesn't know the subject to use what you know, correctly?

**One situation carries the course.** The reader manages engineering at a company that stores records for clinics,
law offices and small firms. Last year the service was down for 21 hours, and an outside assessor found that one
accident could destroy the records and both copies. The reader has five minutes with a board, none of them engineers,
to ask for $240,000. Start introduces all of that in plain words. Each lesson moves the month on, and the finished talk is in lesson 9.

## Lessons

| Part | # | Lesson | Where the situation is | You can then |
| --- | --- | --- | --- | --- |
| | 1 | The steps you don't notice leaving out | The chair hears the draft over coffee, and nods | Put back skipped steps, and ask a question that shows whether they landed |
| 1. What do they already have? | 2 | Choosing what to explain | 50 things to say, and five minutes | Find the few pieces a listener needs, and put a case before each rule |
| | 3 | Explaining with a comparison | How the copies can be lost | Use an analogy with its limit, and replace technical terms |
| 2. What does the number mean? | 4 | Putting a number in a form people can picture | 99.76%, 1 in 50, and the money | State an amount or a risk in units, a base and a period the listener can judge |
| | 5 | Explaining an alarm that's often wrong | The finance director asks about the login monitor | Follow one group through, and give the share of alarms that are real |
| | | Review 1 | | New cases from lessons 1 to 5 |
| | 6 | Saying how sure you are | "Is that a real number?" | Give a range that helps a decision, and keep likelihood apart from confidence |
| 3. What should they look at? | 7 | A chart that answers one question | The team's dashboard | Turn a dashboard into one chart with its finding as the title |
| | 8 | Slides that help you talk | The 12 old slides | Build a slide around one claim, and choose between slides and a document |
| | 9 | The five minutes | The week of the meeting | Have people predict before you show, prepare for a mixed room, give the whole talk |
| | | Review 2 | | New cases from all nine lessons |
| | | Project | | Explain one real thing to one real person, test and revise it, and plan a year of understanding for an organization |

Interactives: two sorters (lessons 1 and 2), 1,000 logins with sliders (5), a range picker for words of chance (6),
and guess-the-ratio (7). Each asks for a guess first.

## Figures that have to agree

The case is invented, and its numbers are used in several lessons. Change them together.

| Figure | Working |
| --- | --- |
| 99.9% uptime allows 8.76 hours a year | 8,760 x 0.001 |
| 21 hours down is 99.76% | 21 / 8,760 = 0.24% |
| Outage by cause: 14 + 3 + 2.5 + 1.5 hours | 21, and the database is 67% |
| 1 in 50 a year is about 1 in 10 over five years | 1 - 0.98^5 = 9.6% |
| 1 in 1,000 a year is about 1 in 200 over five years | 1 - 0.999^5 = 0.5% |
| The separate copies alone: $60,000, then $20,000 a year | Part of the $240,000 and the $90,000. Used in the lesson 9 script, which says that nobody has estimated how much risk they'd remove alone |
| 7 hours of outage left once the database cause is gone | 21 - 14, inside the 8.76 promised. The other three causes were mistakes that would reach both cities |
| 1 in 50 is 20 in 1,000, and 1 in 1,000 needs both changes | The separate copies and the second live service. Lesson 4 |
| The assessor's range is 1 in 200 to 1 in 20 a year | Four times lower, two and a half times higher. Lessons 6 and 9 |
| The login monitor: 1,000 logins a month, 10 hostile, 59 alerts | A login is an attempt with the right password, and a phone code stops most hostile ones. 90% of 10 is 9, 5% of 990 is about 50. 9 / 59 = 15%. Lesson 5 |
| $240,000 in year one, then $90,000 a year | $150,000 to build + $90,000 to run. Five years: $600,000 |
| Average loss avoided, $114,000 a year | $6 million x (1/50 - 1/1,000). Five years: $570,000 |

## Against college courses

Checked on 2027-01-02 against two syllabi, neither of which covers the same ground as a whole.

| Course | In both | Theirs and not here |
| --- | --- | --- |
| [MIT STS.034 Science Communication](https://ocw.mit.edu/courses/sts-034-science-communication-a-practical-guide-fall-2011/pages/syllabus/) | Communicating complex material, writing for people outside the field, explaining to those who decide policy, visualizing science, speaking | Exhibits, storytelling, blogs, the media, the courtroom, the role of science communication in society |
| [Michigan SIADS 524 Presenting Uncertainty](https://www.si.umich.edu/sites/default/files/inline-files/2023.Winter_%20SIADS%20524%20Syllabus.pdf) | Counts as a way to show chance, choosing an encoding for the task, how a display can be misread | Types of model uncertainty, drawing distributions from statistical models, the grammar of graphics |

**Left out on purpose:** purpose, audience and structure of a message (COMM-100), delivery (COMM-101),
persuasion (COMM-103), warnings and crisis (COMM-105), validity of arguments (LOGIC-100), status reports (PMO-104).
Also left out: statistical inference, interactive dashboards, maps, and teaching a skill over months.

## Files and sources

[index.html](index.html) is the whole course. Its shared blocks come from `../shared` through `node sync.mjs`.
The chart of disk failures uses real Backblaze figures. Every other figure without a note is invented.

**Limits of the sources.** Hinds and Budescu were read as abstracts, McDowell and Jacobs as a conference abstract plus
the figures quoted by Weber, and the US intelligence ranges come through Wintle.

**Checked again on 2027-01-01 against the paper:** Rozenblit and Keil, Tullis and Feder, Talevski, Bullock, Alfieri, Steen,
Trninic, Akl, and Weber. **On 2027-01-02:** van der Bles, Wintle, Heer, Mayer, Garner, and Crouch. Their figures held.
One claim was narrowed: Heer and Bostock found rectangles less exact than positions, and the paper as read doesn't rank them against lengths.
**Not checked a second time:** the other sources.

**Left off the page until a source is opened:** that "1 in X" wording raises perceived risk (Sirota and others),
that chart titles drive recall (Borkin and others, 2016), and that one-sentence comparisons make numbers easier to
remember (Barrio and others, 2016). The full US intelligence scale is in ICD 203 on dni.gov. With it open, the range picker in lesson 6 can go from
two phrases to four.
