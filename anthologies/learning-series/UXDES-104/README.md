# UXDES-104: Testing and measuring

<!--
Purpose: What UXDES-104 covers and leaves out, how it compares with college courses, and how to change it.
Status: draft
Owner: zo
Human id: uxdes-104-readme
Update trigger: when a lesson, an interactive or a source changes
Last updated: 2027-01-02
-->

The evaluation course of the UXDES series. Its question: how do you know that a design works?

One situation runs through it: the returns page of an electronics shop, which has to be judged before it replaces the old one. Rice University's studies of voting machines run beside it. Every lesson ends with tactical and strategic exercises. The project has a tactical and a strategic part.

## Lessons

| Part | # | Lesson | You can then |
| --- | --- | --- | --- |
| 1. What's wrong with the design? | 1 | Two kinds of question | Choose between looking for problems and measuring |
|  | 2 | Asking an expert | Run a review with several people and a short list |
|  | 3 | Watching a customer try | Run a session that you can rely on |
|  | 4 | How many people to watch | Choose a number of people, and say what you may have missed |
| 2. How good is the design? | 5 | How many can do it, and how fast | Give a completion rate with its range, and compare two designs |
|  | 6 | Whether people like the page | Use a standard questionnaire, and set it beside what people did |
| 3. What do you do with the results? | 7 | From findings to changes | Rank problems, find the cause, and retest |
|  | 8 | After the launch | Go from a goal to a metric, with a guardrail |

## Against college courses

Compared on 2027-01-02 with [UT Austin INF 385P Usability, fall 2024](https://ischool.utexas.edu/sites/default/files/INF%20385P_%20Syllabus%20Fall2024.pdf) and [UC Berkeley INFO 214 User Experience Research](https://www.ischool.berkeley.edu/courses/info/214).

| Topic there | Here |
| --- | --- |
| Heuristic evaluation | Lesson 2 |
| Task design, moderating | Lesson 3 |
| Sample size | Lesson 4 |
| Completion, time, intervals | Lesson 5 |
| System Usability Scale | Lesson 6 |
| A/B tests and analytics | Lesson 8. The statistics of experiments are in LOGIC-103 |
| Reporting | Lesson 7 |
| Remote testing | Lesson 5, only as one way to measure |
| Eye tracking | Not covered |

**Left out:** eye tracking and other physiological measures, cognitive walkthrough in detail, significance testing, and setting up an A/B testing system.

## Evidence

The Sources view lists every work and says which were read only in part. The number of people a test needs is disputed, and lesson 4 shows both sides. Ranges are adjusted Wald intervals at 95%. The returns page and its figures are invented.

## Files

[index.html](index.html) is the whole course. Its shared blocks come from `../shared` through `node sync.mjs`. Ranges quoted in the text and exercises come from the formula in the lesson 5 panel.
