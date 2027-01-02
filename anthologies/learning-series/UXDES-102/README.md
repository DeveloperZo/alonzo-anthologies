# UXDES-102: Structure and finding

<!--
Purpose: What UXDES-102 covers and leaves out, how it compares with college courses, and how to change it.
Status: draft
Owner: zo
Human id: uxdes-102-readme
Update trigger: when a lesson, an interactive or a source changes
Last updated: 2027-01-02
-->

The information architecture course of the UXDES series. Its question: how do you arrange things so that people can find them?

One situation runs through it: the personnel website of a company with 2,000 employees, where 240 pages have become 390. New Zealand's published redesign of its government site runs beside it. Every lesson ends with tactical and strategic exercises. The project has a tactical and a strategic part.

## Lessons

| Part | # | Lesson | You can then |
| --- | --- | --- | --- |
| 1. What goes with what? | 1 | The words people use | Name a page in words people look for, and accept the others |
|  | 2 | Sorting with cards | Run a card sort and read which pairs hold |
|  | 3 | Headings people can choose between | Write headings that can be told apart, at a sensible depth |
| 2. How do people move around? | 4 | Navigation | Give each page the answers that a newcomer looks for |
|  | 5 | Search and filters | Read a search log, and say when facets are worth their upkeep |
|  | 6 | One task, many pages | Draw the path through the pages, and shorten it |
| 3. Does the structure hold? | 7 | Testing the headings | Run a tree test against the old structure, and repair what it shows |
|  | 8 | Keeping it in order | Set up owners, limits and a yearly test |

## Against college courses

Compared on 2027-01-02 with [University of North Texas INFO 4745 Information Architecture, summer 2026](https://s3.amazonaws.com/mirror.facultyinfo.unt.edu/ly0153%2Fschteach%2FINFO4745_Sec%20401_Summer2026-1.pdf).

| Topic there | Here |
| --- | --- |
| Organization systems | Lessons 2 and 3 |
| Labeling | Lessons 1 and 3 |
| Navigation systems | Lesson 4 |
| Search systems | Lesson 5 |
| Controlled vocabulary and metadata | Lessons 1 and 5, at the level of synonyms and facets |
| Blueprints and wireframes | Lesson 6 as a task flow |
| Evaluating a structure | Lesson 7 |
| Governance | Lesson 8 |

**Left out:** ontologies and taxonomies as a field, cluster analysis of card sorts, search engine optimization, and how search engines rank.

## Evidence

The Sources view lists every work and says which were read only in part. The New Zealand numbers are the project's own, published by the team that did the work. The personnel website and its figures are invented.

## Files

[index.html](index.html) is the whole course. Its shared blocks come from `../shared` through `node sync.mjs`. The tree test in lesson 7 and the card pairs in lesson 2 are data in the page's own code.
