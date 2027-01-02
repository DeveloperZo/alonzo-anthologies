# COMM-101: Speaking to a room

<!--
Purpose: What COMM-101 covers and leaves out, how it compares with college courses, and how to change it.
Status: draft
Owner: zo
Human id: comm-101-readme
Update trigger: when a lesson, an interactive or a source changes
Last updated: 2027-01-01
-->

The effective-speaking course of the COMM series. Its question: how do you get a room to understand and
remember one thing, when nobody in it can turn back a page?

One case runs through it: a ten-minute talk asking 40 engineers and managers to freeze features for three
weeks. Every lesson ends with three or four tactical exercises, one of them on the reader's own talk with a
"Done when" test, and two strategic ones, each a decision with facts to argue from.

## Lessons

| Part | # | Lesson | You can then |
| --- | --- | --- | --- |
| 1. What will they leave with? | 1 | What a talk can and can't do | Split content between a talk and a document |
| | 2 | One claim and its path | Write the claim sentence, order the blocks and say the joins |
| 2. How do you hold them? | 3 | Examples, stories and plain things | Tell a story that carries the claim from one that decorates |
| | 4 | Voice and pace | Mark a script for stress and pauses, and plan its length |
| | 5 | Body, eyes and room | Use gesture, gaze and video on purpose, and drop two myths |
| 3. What do you do when it's live? | 6 | Nerves | Prepare the last ten minutes, build a ladder of talks, and know when to get help |
| | 7 | Questions, trouble and rehearsal | Handle four kinds of question, recover from failures, rehearse with a check each time |

Review 1 follows Lesson 4, and Review 2 follows Lesson 7. Then the whole talk as a marked script, and a project:
one real talk given and revised, and a year's choice of rooms.

## Against college courses

Compared on 2027-01-01 with [Ohio State COMM 2110 Public Speaking](https://comm.osu.edu/sites/default/files/2026-01/SP26%20COMM%202110%20Syllabus%2017869%20and%2017871.pdf)
and [Stanford Oral Comm 118 Public Speaking, summer 2024](https://edit-summer.stanford.edu/sites/summer/files/media/file/oralcomm118-syllabus-summer-2024.pdf).

| Topic in those courses | Here |
| --- | --- |
| Purpose, organization, beginning and ending | Lesson 2 |
| Supporting ideas, storytelling | Lesson 3 |
| Language and delivery, presenting online | Lessons 3, 4 and 5 |
| Speech anxiety | Lesson 6, with treatment evidence |
| Answering questions, impromptu speaking | Lesson 7. Impromptu only as answers and the cut-down version |
| Audience analysis | The strategic exercises. Fuller in COMM-100 |
| Persuasion, rhetorical devices, sales pitches | COMM-103 |
| Visual aids and slides | COMM-104 |
| Listening | COMM-102 |
| Small groups, leadership in meetings | COMM-105 |

**Left out:** special-occasion speeches (toasts, tributes, introductions), debate, classical rhetoric and its
history, and voice training beyond pace, pause and stress. Peer critique is replaced by recordings and one
or two listeners, because the reader works alone.

## Evidence

Sources limits: these rest on an abstract or a secondary account, as their entries say: the reading and listening
meta-analysis, note-taking, spoken headings, number of claims, story against statistic, seductive details, disfluency and memory, Mehrabian,
the power-pose replication, Savitsky and Gilovich, the 2025 "I am excited" replication, the fear-of-death survey,
stutter disclosure, and rehearsal before an audience. Advice on eye contact, pitch and hostile rooms is marked as practice.

## Files

[index.html](index.html) is the whole course. Its shared blocks come from `../shared` through `node sync.mjs`.
The script lives once, as `TALK` in the page's own code. Its word count and running time are computed from it,
so if the script changes, check the minutes quoted in lessons 2 and 7, the Part 2 figure and the script view.
Each wide figure has a stacked version for phones, drawn by `tall` further down the same code. Change both.
