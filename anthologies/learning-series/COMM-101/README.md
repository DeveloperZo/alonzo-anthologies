# COMM-101: Speaking to a room

<!--
Purpose: What COMM-101 covers and leaves out, how it compares with college courses, and how to change it.
Status: draft
Owner: zo
Human id: comm-101-readme
Update trigger: when a lesson, an interactive or a source changes
Last updated: 2027-01-02
-->

The effective-speaking course of the COMM series. Its question: how do you get a room to understand, remember
and act on what you ask, when nobody in it can turn back a page?

One situation runs through it. You lead the platform team at a company that sells supplies online. Nine of last
quarter's 14 outages came from two faults, and you have ten minutes at the all-hands, in front of 40 engineers and
managers, to propose a three-week feature freeze. The head of engineering decides on the Friday after. The lessons follow
the eight days before the talk and build its script, and the script page tells what happened on the day.

## Lessons

| Part | # | Lesson | You can then |
| --- | --- | --- | --- |
| 1. What will they take away? | 1 | What to say, and what to write down | Divide content between a talk and a document |
| | 2 | One sentence for the room to remember | Write the claim sentence and the first minute around it |
| | 3 | An order people can follow by ear | Order the parts, and say how they connect |
| 2. How do you get it across? | 4 | Giving people something to picture | Tell a story that carries the claim from one that decorates |
| | 5 | Using your voice to mark what matters | Mark a script for stress and pauses, and plan its length |
| | 6 | Hands, eyes and where you stand | Choose gestures and looks that help the listener |
| 3. How do you get ready for the day? | 7 | Objections, in private and in the room | Talk first with the people who stand to lose something, and answer hard questions in a sentence |
| | 8 | Rehearsing, and planning for what might break | Set up runs that find different faults, and carry a four-minute version |
| | 9 | Nerves | Prepare the last ten minutes, plan easier steps, and know when to get help |

Review 1 follows Lesson 6, and Review 2 follows Lesson 9. Then the whole talk as a marked script, and a project:
one real talk given and revised, and a year's choice of rooms.

## Against college courses

Compared on 2027-01-01 with [Ohio State COMM 2110 Public Speaking](https://comm.osu.edu/sites/default/files/2026-01/SP26%20COMM%202110%20Syllabus%2017869%20and%2017871.pdf)
and [Stanford Oral Comm 118 Public Speaking, summer 2024](https://edit-summer.stanford.edu/sites/summer/files/media/file/oralcomm118-syllabus-summer-2024.pdf).

| Topic in those courses | Here |
| --- | --- |
| Purpose, organization, beginning and ending | Lessons 2 and 3 |
| Supporting ideas, storytelling | Lesson 4 |
| Language and delivery, presenting online | Lessons 4, 5 and 6 |
| Speech anxiety | Lesson 9, with treatment evidence |
| Answering questions, impromptu speaking | Lessons 7 and 8. Impromptu only as answers and the four-minute version |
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
stutter disclosure, and rehearsal before an audience. Start says once that advice without a note number comes from practice.

## Files

[index.html](index.html) is the whole course. Its shared blocks come from `../shared` through `node sync.mjs`.
The script lives once, as `TALK` in the page's own code. Its word count and running time are computed from it,
and so is the time of the four-minute version, `SHORT`, in lesson 8. The third item of a `TALK` row is its slide cue, which isn't counted.
If the script changes, check the minutes quoted in lessons 2 and 8 and on the Part 2 page, and the lines quoted in every lesson.
Each wide figure has a stacked version for phones, drawn by `tall` further down the same code. Change both.
