# COMM-104: Explaining complex things

<!--
Purpose: What COMM-104 covers and leaves out, how it's laid out, what still needs checking, and how to change it.
Status: draft
Owner: zo
Human id: comm-104-readme
Update trigger: when a lesson, an interactive or a source changes
Last updated: 2027-01-02
-->

How do you explain something complex, aloud, to people who have to decide on it?
It isn't a course in calculating risk. The figures are handed over, and the learner works on saying them.

**One situation carries the course.** The reader manages engineering at a company that stores records for clinics,
law offices and small firms. Last year the service was down for 21 hours, and an outside assessor found that one
accident could destroy the records and both copies. The reader has five minutes with a board, none of them engineers,
to ask for $240,000. Start introduces all of that in plain words. Each lesson moves the month on. The learner gives the
talk in lesson 9 and answers the directors' questions in lesson 10, where the board decides. Where words are needed for a live
moment, the page asks for the learner's own version first.

## Lessons

| Part | # | Lesson | Where the situation is | You can then |
| --- | --- | --- | --- | --- |
| | 1 | The steps you don't notice leaving out | The chair hears the draft over coffee, and nods | Put back skipped steps, and ask a question that shows whether they landed |
| 1. What do they already have? | 2 | Choosing what to explain | 50 things to say, and five minutes | Find the few pieces a listener needs, and put a case before each rule |
| | 3 | Explaining with a comparison | How the copies can be lost | Use an analogy with its limit, and replace technical terms |
| 2. What does the number mean? | 4 | How big is it? | 99.76%, and 1 in 50 | Say an amount in the listener's units, and two risks out of the same total |
| | 5 | Putting the risk beside its price | $240,000, for a loss that may never come | Say a risk and a price over the same period, how they compare on average, and why to pay anyway |
| | | Review 1 | | New cases from lessons 1 to 5 |
| | 6 | Saying how sure you are | "Is that a real number?" | Give a range that helps a decision, and keep likelihood apart from confidence |
| 3. What happens in the room? | 7 | A chart that answers one question | The team's dashboard | Turn a dashboard into one chart with its finding as the title |
| | 8 | Slides that help you talk | The 12 old slides | Build a slide around one claim, and choose between slides and a document |
| | 9 | Giving the five minutes | The week of the meeting | Open with a question, give the request aloud, and check your own recording |
| | 10 | Answering the questions | The board's two minutes, and its decision | Answer in the first sentence, give one reason and stop, and say "I don't know" with a date |
| | | Review 2 | | New cases, mostly from lessons 5 to 10 |
| | | Project | | Explain one real thing aloud to one real person, take their questions, revise it, and plan a year of understanding for an organization |

Interactives: three sorters (lessons 1, 2 and 10), a range picker for words of chance (6), and guess-the-ratio (7).
Exercises that need a second person who answers back: lessons 2, 4, 5, 9 and 10, and the project.

## Figures that have to agree

The case is invented, and its numbers are used in several lessons. Change them together.

| Figure | Working |
| --- | --- |
| 99.9% uptime allows 8.76 hours a year | 8,760 x 0.001 |
| 21 hours down is 99.76% | 21 / 8,760 = 0.24% |
| Outage by cause: 14 + 3 + 2.5 + 1.5 hours | 21, and the database is 67% |
| 1 in 50 a year is about 100 in 1,000 over five years | 1 - 0.98^5 = 9.6% |
| 1 in 1,000 a year is about 5 in 1,000 over five years | 1 - 0.999^5 = 0.5% |
| The assessor's range over five years: 25 to 230 in 1,000 | 1 - 0.995^5 = 2.5%, 1 - 0.95^5 = 22.6%. Lessons 6 and 9 |
| A separate copy every hour, each kept for 30 days | So an hourly copy can't carry a mistaken deletion back. Lessons 3 and 9 |
| The board approves the separate copies, and puts off the second service to the next quarter | Lesson 10, and the example at the end of the project |
| The separate copies alone: $60,000, then $20,000 a year | Part of the $240,000 and the $90,000. Used in lessons 9 and 10. The script says that nobody has estimated how much risk they'd remove alone |
| 7 hours of outage left once the database cause is gone | 21 - 14, inside the 8.76 promised. The other three causes were mistakes that would reach both cities |
| 1 in 50 is 20 in 1,000, and 1 in 1,000 needs both changes | The separate copies and the second live service. Lesson 4 |
| The assessor's range is 1 in 200 to 1 in 20 a year, or 5 to 50 in 1,000 | Lesson 6 |
| $240,000 in year one, then $90,000 a year | $150,000 to build + $90,000 to run. Five years: $600,000 |
| Average loss avoided over five years: $570,000 | (100 - 5) companies x $6 million, shared by 1,000. The price is $30,000 more. Lessons 5 and 10 |
| The script is about 370 words, a little over two and a half minutes | At 140 words a minute. Lesson 9 |

## Against college courses

Checked on 2027-01-02 against two syllabi, neither of which covers the same ground as a whole.

| Course | In both | Theirs and not here |
| --- | --- | --- |
| [MIT STS.034 Science Communication](https://ocw.mit.edu/courses/sts-034-science-communication-a-practical-guide-fall-2011/pages/syllabus/) | Communicating complex material, writing for people outside the field, explaining to those who decide policy, visualizing science, speaking | Exhibits, storytelling, blogs, the media, the courtroom, the role of science communication in society |
| [Michigan SIADS 524 Presenting Uncertainty](https://www.si.umich.edu/sites/default/files/inline-files/2023.Winter_%20SIADS%20524%20Syllabus.pdf) | Counts as a way to show chance, choosing an encoding for the task, how a display can be misread | Types of model uncertainty, drawing distributions from statistical models, the grammar of graphics |

**Left out on purpose:** purpose, audience and structure of a message (COMM-100), delivery (COMM-101),
persuasion (COMM-103), warnings and crisis (COMM-105), validity of arguments (LOGIC-100), status reports (PMO-104).
Also left out: alarms and false positives (in the course until 2027-01-02), answering a large audience (COMM-101), statistical inference, interactive dashboards, maps, and teaching a skill over months.

## Files and sources

[index.html](index.html) is the whole course. Its shared blocks come from `../shared` through `node sync.mjs`.
The chart of disk failures uses real Backblaze figures. Every other figure without a note is invented.

**Limits of the sources.** Hinds and Budescu were read as abstracts, and the US intelligence ranges come through Wintle.

**Checked again on 2027-01-01 against the paper:** Rozenblit and Keil, Tullis and Feder, Bullock, Alfieri, Steen,
Trninic, and Akl. **On 2027-01-02:** every source was opened and compared with the page. The figures held.
The words quoted from the Columbia report match page 191, as a text-extraction tool returned them. Wintle's overlap measure was described wrongly and is corrected:
it divides the shared part by everything that either range covers.
The ranking in lesson 7 was corrected: Cleveland and McGill put length and angle in one tied step, and Heer and Bostock found no support for
angle being worse. Rectangles and circles were read less exactly than positions.
The method in lesson 10 is practice, and the page says so.

**Left off the page until a source is opened:** that "1 in X" wording raises perceived risk (Sirota and others),
that chart titles drive recall (Borkin and others, 2016), and that one-sentence comparisons make numbers easier to
remember (Barrio and others, 2016). The full US intelligence scale is in ICD 203 on dni.gov. With it open, the range picker in lesson 6 can go from
two phrases to four.
