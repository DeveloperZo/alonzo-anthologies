# UXDES-099: Schools of thought in design

<!--
Purpose: What UXDES-099 covers and leaves out, how it compares with college courses, and how to change it.
Status: draft
Owner: zo
Human id: uxdes-099-readme
Update trigger: when a lesson, an interactive or a source changes
Last updated: 2027-01-02
-->

The opening course of the UXDES series. Its question: what makes a design good, and why do competent designers answer it differently?

One situation runs through it: a wholesaler whose clerk released a payment of $48,000 in place of $4,800. Seven schools of thought each look at the same payment screen. Lessons and reviews only, with no project. Every lesson ends with tactical and strategic exercises.

## Lessons

| Part | # | Lesson | You can then |
| --- | --- | --- | --- |
| 1. Can people operate the design? | 1 | Fitting the machine to the person | Sort errors by where they happen before blaming anyone |
|  | 2 | People as processors of information | Predict pointing time with Fitts's law, and know how far to trust it |
| 2. What is using it really like? | 3 | Plans and situations | Read a workaround as evidence, and tell work that needs steps from work that needs information |
|  | 4 | Experience | Separate what a product does from what it's like to have, and ask about both |
| 3. Who decides what gets built? | 5 | Design as inquiry | State a problem more narrowly and more broadly, and see when it can't be settled in advance |
|  | 6 | Designing together with the users | Tell participation from consultation, and set the conditions for it |
|  | 7 | Values, and the people who never see the screen | Find the indirect stakeholders, and make a conflict of values visible |
|  | 8 | Hearing which school is speaking | Turn a design argument into questions, each with its own evidence |

## Against college courses

Compared on 2027-01-02 with [Johns Hopkins CS 490/690 Human-Computer Interaction, 2025](https://hci.cs.jhu.edu/courses/hci/2025/index.html).

| Topic there | Here |
| --- | --- |
| Cognitive modeling | Lesson 2, with Fitts's law worked out |
| Contextual inquiry | The idea in lesson 3. The method is in UXDES-101 |
| Participatory design | Lesson 6 |
| Design justice | Lesson 7 covers whom a design affects. Design justice itself isn't covered |
| Prototyping, usability evaluation | UXDES-100 and UXDES-104 |
| Accessibility, AI, deceptive patterns | UXDES-105 |

**Left out:** Gestalt psychology (used in UXDES-103), activity theory, distributed cognition, feminist and postcolonial HCI, and the history of graphic and industrial design.

## Evidence

The Sources view lists every work and says which were read only in part. The correlation of experience measures, the needs study and the 1947 pilot reports are described with their limits. One source was read only as an abstract, and one story (the B-17 knobs) rests on a popular account. The seven schools are this course's own arrangement.

## Files

[index.html](index.html) is the whole course. Its shared blocks come from `../shared` through `node sync.mjs`. The two worked times in lesson 2 use the constants in the panel (a = 230, b = 166). If one changes, change the exercises too.
