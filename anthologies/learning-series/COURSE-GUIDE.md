# How a course in this series works

<!--
Purpose: The one approach, look and length every course in the learning series follows.
Status: draft
Owner: zo
Human id: learning-course-guide
Update trigger: when Zo changes the approach, the look or the limits
Last updated: 2026-12-26
-->

Zo asked on 2026-12-26 for one approach and theme across ARCH-100 and
LOGIC-100, and more rigor about length. The word limits below are Claude's reading of that.

## The approach

A course is one page plus Zo's whiteboard. Its views come in this order.

1. **Start.** What the course is for, one picture, how it goes.
2. **Placement boards**, five at most. Drawn before any teaching, with a confidence number beside each answer.
3. **Lessons**, six at most. Each opens with the wrong belief the board showed, then a case that breaks it. A belief Zo drew beats one we assume. Two cases sit side by side before the rule that covers both. Each idea has a drawing, and there's one thing to operate or break. It asks for a guess before it shows a result. A lesson that answers a board stays shut until that board is photographed.
4. **Checks**, one after each lesson, with the lesson closed. Part comes from memory, part is a case not seen before.
5. **Course map.** The lessons, and what each mark does.
6. **Evidence.** The research and its limits. The text is shared.

Times are estimates, not limits. No study was used to set them, and nothing is marked on speed.

A lesson may be written ahead. The marks decide whether it's read, and tune it.

## Marking a photo

Each course has a `RUBRIC.md` with three things to look for on each board. Zo draws before reading it.

1. Read the board back in words before judging it. If something can't be read, ask.
2. Mark each thing **clear**, **partly** or **missing**, and point to the mark on the board that shows it. "Stuck here" on a board shows where to teach, so start there.
3. A sound answer the rubric doesn't list still counts. Add it.
4. Reply with what the board shows, the first place it would break, and what comes next. No grade.
5. Keep photos and results out of this repo, which is public. They go in the project's private files.

| Board shows | Next |
| --- | --- |
| All three clear, with reasons | Skip the lesson. Its check comes back later |
| One partly there or missing | Short lesson from the gap |
| Two or more partly there or missing | Full lesson: worked example, one with pieces left out, one from scratch |
| 80 or more sure, and wrong | The lesson opens with a case where that belief fails |

These cut-offs are our choice, not a study's. Change them if they place Zo wrongly twice running.

A check passes when everything listed for it is clear. If not, teach the gap another way and
give a new problem with the same structure. A passed check returns twice: after a week, then three to five weeks later, with
answers that were 80 or more sure and wrong first. The one-week gap is our judgment. Each lesson after the first opens with an old board from memory.

## The look

White board, marker lines, Patrick Hand for headings and drawings, Atkinson Hyperlegible for text. Colours mean the same thing everywhere:

| Colour | Means |
| --- | --- |
| Blue | Given or recorded: a fact, a record |
| Orange | Moving or connecting: a change, a warrant |
| Green | Holds |
| Pink | Goes wrong, or unknown |

## Length

The most words a view may show, not counting text inside drawings.

| View | Words |
| --- | --- |
| Start | 150 |
| Board | 170 |
| Lesson | 400 |
| Check | 200 |
| Course map | 250 |
| Evidence, before sources | 250 |

The numbers are our choice. No study found gives a word count. For each paragraph, name the
board or check that needs it, or cut it. Never cut the wrong belief, or a fact the answer depends on.
If a lesson needs more, it is two lessons.

## Writing

A lesson teaches what research on its subject has found (Zo, 2026-12-26). Each finding gets a
numbered note beside it. Read the source first, and say so when only the abstract was read. Give the
numbers, what was studied, and any finding that points the other way. A step of our own is called
our own. If a finding would give away an undrawn board, keep it in `RUBRIC.md` until the lesson.

Examples are generic (Zo, 2026-12-26: "to demonstrate the core point"). Stay inside the subject: ARCH uses
software systems. Use one anybody knows,
such as a shop with orders and a report, in the fewest parts that still show the idea. No storyline,
no industry detail. If a detail could change without changing the answer, cut it.

Plain words, short sentences, no em dashes. Labels go on the drawing, beside the part.
Worked examples don't ask Zo to explain why; boards do. Say when an example is invented.
Sources are numbered notes in the text, listed at the end.

The research behind these rules is in [How both courses should teach](https://claude.ai/artifact/SkV4wpJ4tGeoKD36HobVVF) (private to Zo).

## The shared files

`shared/course.css` holds the look. `shared/course.js` holds the marker drawing, the tabs, the
lesson gate, and the text all courses share. `node sync.mjs` writes both into each
`<COURSE>/index.html` between its markers, so a page stays one file. `node sync.mjs --check`
lists pages that are out of date. Edit the shared files, never the copies.

`views([[id, tab, parent], ...])` builds the tabs. With `null` for the tab, the view has no
tab but opens from a link, and `parent` names the tab to mark while it's open.
