# UXDES-103: Screens and forms

<!--
Purpose: What UXDES-103 covers and leaves out, how it compares with college courses, and how to change it.
Status: draft
Owner: zo
Human id: uxdes-103-readme
Update trigger: when a lesson, an interactive or a source changes
Last updated: 2027-01-02
-->

The interface course of the UXDES series. Its question: how do you design a screen that people can work with?

One situation runs through it: the order form of a company that sells work clothes, which 42 of 100 customers leave unfinished. Real cases beside it include the Florida ballot of 2000 and a British appeals form. Every lesson ends with tactical and strategic exercises. The project has a tactical and a strategic part.

## Lessons

| Part | # | Lesson | You can then |
| --- | --- | --- | --- |
| 1. What do people see? | 1 | Grouping | Use space so that the eye makes the right groups |
|  | 2 | What people see first | Give a screen three levels and one primary action |
|  | 3 | Type and color that can be read | Check contrast with a number, and never rely on color alone |
| 2. Can people use the controls? | 4 | Controls people can use | Choose controls by the question, and size them for a thumb |
| 3. Do people get to the end? | 5 | Which questions to ask | Remove, work out, remember or postpone each question |
|  | 6 | When something's wrong | Write messages that say what's wrong and what to do, and choose when to show them |
|  | 7 | Words on the screen | Cut a screen's text to what people need, where they need it |
|  | 8 | Every size, every case | Decide what gives way, and test with the hard cases |

## Against college courses

Compared on 2027-01-02 with [USC DSM 599 User Interface Design, spring 2025](https://web-app.usc.edu/soc/syllabus/20251/21891.pdf).

| Topic there | Here |
| --- | --- |
| Visual hierarchy, grouping | Lessons 1 and 2 |
| Type and color | Lesson 3 |
| Controls and patterns | Lesson 4 |
| Forms | Lessons 5 and 6 |
| Interface content | Lesson 7 |
| Responsive layout | Lesson 8 |
| Design tools | Not covered |
| Persuasive technology, equity and access | UXDES-105 |

**Left out:** brand and illustration, motion design, data visualization, dark themes, and the use of any particular design tool.

## Evidence

The Sources view lists every work and says which were read only in part. The gains quoted from real forms were reported by the teams that did them. The 20-guideline study had 65 participants. When to check an answer, while people type or after they press the button, is disputed, and lesson 6 gives both sides. The order form and its figures are invented.

## Files

[index.html](index.html) is the whole course. Its shared blocks come from `../shared` through `node sync.mjs`. The contrast panel computes ratios by the WCAG formula. The ratios quoted in the text were checked against it.
