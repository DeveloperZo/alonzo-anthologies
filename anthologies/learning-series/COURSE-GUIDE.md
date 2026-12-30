# How a course in this series works

<!--
Purpose: The one approach, look and length every course in the learning series follows.
Status: draft
Owner: zo
Human id: learning-course-guide
Update trigger: when Zo changes the approach, the look or the standard
Last updated: 2026-12-30
-->

Zo asked for one approach and theme across ARCH-100 and LOGIC-100 (2026-12-26), then for courses
that "rival collegiate courses minus the verbosity and sticking to core concepts fitting for a
working adult rather than an adolescent" (2026-12-27).

## The standard

A course should hold up beside a university course on the same subject.

- **Outcomes.** Ten at most, each something you can do. Every lesson, problem and check serves one.
- **Coverage.** The core concepts of the subject, checked against published university syllabi. The course README says what was left out, and why.
- **Precision.** A term is defined where it's first needed, before an argument rests on it. Claims are ones a specialist would accept.
- **Work.** Problems that need the idea, not the wording. Closed-book checks, a mixed review board halfway, and at least one project on something real of Zo's.
- **For a working adult.** Zo has asked for this twice (2026-12-27, 2026-12-28). It applies to all of these:
  - *Voice:* one experienced colleague to another. No pep talk, no school framing, no recap of what ten years of practice already taught. Use the professional term, defined once.
  - *Examples:* systems, documents and decisions from working life, with believable amounts.
  - *Work:* projects produce something Zo could use in a real meeting.
  - *Look:* a professional reference, not a classroom. No handwriting, no wobbly lines, no cartoon props.

## Only what teaches

Zo asked for the courses to be "refined and hardened to focus on learning and lose the rest"
(2026-12-30). So a page holds lessons, examples, problems, answers and sources for its subject. It has no
course process, no catalog of later courses, no research about learning, and no remarks about how
the course was made. Those belong here, in the guide.

## The approach

A course is one page plus the learner's whiteboard or paper. It has to work for somebody studying
alone, because the series is public.

1. **Start.** The question the course answers, one picture, and every lesson with what you can do after it.
2. **Placement boards**, five at most. Drawn before any teaching, with a confidence number beside each answer. LOGIC-099 has none (Zo, 2026-12-28).
3. **Lessons**, as many as the subject needs. They stay shut until the learner says the boards are drawn, because they give the answers away.
4. **Checks**, one after each lesson, with the lesson closed. Part comes from memory, part is a case not seen before.
5. **Review board**, halfway, mixing the lessons so far.
6. **Projects** on something the learner is responsible for, with the criteria on the page. The last one closes the course.
7. **Sources.** Every work cited, and which were read only in part.

There are no time limits, and nothing is marked on speed.

## Order and focus

Zo on LOGIC-099 (2026-12-29): "You introduce list in an orthogonal way to clarity and understanding.
You should be more general and take care to introduce and compartmentalize to aid focus." So, in every course:

1. **The whole before the parts.** Open with the few questions the course answers, and show where each lesson sits.
2. **No list before its reason.** A set of terms or options appears only as the answer to a problem the reader has just met.
3. **The idea, then the case, then the name.** The technical term comes last.
4. **One idea to a section,** with its example beside it. History and side issues go in a closed fold.

All three courses follow this as of 2026-12-30.

## A lesson

1. **The question** it answers, opened with the wrong belief a board tends to show.
2. **The core idea**, built up with a figure. Something to operate or break, where doing beats looking. It asks for a guess before it shows a result.
3. **Definitions**, short, in a box, once the reader has seen what they name.
4. **A worked example**, every step shown.
5. **The evidence, and the case against it**, where research on the subject bears on what the lesson claims. For a theorem, the proof or the counterexample takes this place.
6. **Where it stops working.**
7. **On the job** (ARCH): one thing to do with it at work this week. Practice advice, not a finding, unless a source is noted.
8. **Problems**, four to six: recall, apply, analyze, judge. Each answer sits closed under its problem, with the reasoning.
9. **Reading**, one or two primary sources, with what to look for.

Answers to boards, checks and the review board sit under them in a closed fold (`class="mark"`).

## The answers under a board

1. Number them as the questions are numbered.
2. Say what a right answer has to contain, and name the mistake people usually make.
3. Say where other answers are also right. Many boards have more than one.
4. End with which lesson to read for which miss, and which check to do if nothing was missed.
5. Never put anybody's photos or results in this repo. It's public.

When Zo sends a photo of a board, read it back in words first, then mark it against the fold on the page.

## The look

The whiteboard is the learner's. The page is typeset: Source Serif 4 for headings, Inter for text and
drawings, thin straight lines. Colours mean the same thing everywhere:

| Colour | Means |
| --- | --- |
| Blue | Given or recorded: a fact, a record |
| Orange | Moving or connecting: a change, a warrant |
| Green | Holds |
| Pink | Goes wrong, or unknown |

## Length

As long as the concept needs, and no longer. There is no word limit (Zo, 2026-12-27). The test for
each paragraph: name the outcome, problem or check that needs it, or cut it. Never cut a definition,
a step in a worked example, or the case against a claim. Two ideas are two lessons.
Start and board views stay short enough to act on without scrolling back.

## Writing

A lesson teaches what research on its subject has found (Zo, 2026-12-26). Each finding gets a
numbered note beside it. Read the source first, and say so when only the abstract was read. Give the
numbers, what was studied, and any finding that points the other way. The note at the top of Sources
says which parts are the course's own, so the lessons don't have to.

Examples are generic (Zo, 2026-12-26: "to demonstrate the core point"). Stay inside the subject: ARCH uses
software systems. Use one anybody knows,
such as an order platform with a support console and a revenue report, in the fewest parts that still show the idea. No storyline,
no industry detail. If a detail could change without changing the answer, cut it.

Plain words, short sentences, no em dashes. Labels go on the drawing, beside the part.
Worked examples don't ask the learner to explain why; boards do.
Sources are numbered notes in the text, listed at the end.

The research behind these rules, which is about learning and so stays off the pages, is in [How both courses should teach](https://claude.ai/artifact/SkV4wpJ4tGeoKD36HobVVF) (private to Zo).

## The shared files

`shared/course.css` holds the look. `shared/course.js` holds the drawing helpers, the top menu, the
lesson gate and the sources list. `node sync.mjs` writes both into each
`<COURSE>/index.html` between its markers, so a page stays one file. `node sync.mjs --check`
lists pages that are out of date. Edit the shared files, never the copies.

`class="def"` is a definition box, `where` the strip of course questions, `lead` the line under a title, `work` numbered steps, `proof` a proof table (line, statement, rule),
`problems` the problem list with a closed `<details>` answer, `mark` the closed answers under a board or check, `eq` a formula. Put wide tables in `scroll`.
`<sup data-s="key">` becomes the number of the source with that key.

`views([...])` builds the top menu. `['start','Start']` is a plain tab. `['Boards',['board-1','board-2']]`
is a dropdown, and each entry takes its name from that view's `h1`. Anything with more than one page
gets a dropdown (Zo, 2026-12-28). `lock` marks its views, and their dropdown says when they open.

## Putting a course on the site

The site build copies the courses listed in `quartz/plugins/emitters/stageLearningSeries.ts` (in
`../website-series/site`) to `/learning-series/<COURSE>/`. A new course needs its name in that list and
an entry in `content/learning-series/index.md`. Links between courses are relative, such as `../LOGIC-100/`.
