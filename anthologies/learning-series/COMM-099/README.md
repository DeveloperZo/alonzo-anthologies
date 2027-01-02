# COMM-099: How communication works

<!--
Purpose: What COMM-099 covers and leaves out, how it compares with college courses, and how to change it.
Status: draft
Owner: zo
Human id: comm-099-readme
Update trigger: when a lesson, an interactive or a source changes
Last updated: 2027-01-02
-->

The course before COMM-100. Its question: what has to happen for one person to understand another?

**One situation carries it.** The reader leads a platform team and posted "Can you look at the login issue
when you get a chance?" in a busy channel. A week later nothing has happened, and a demonstration is two days
off. Four people recur by name: Theo and Ruth on the team, Marta in sales and Omar in support. The test site is wiped
every Monday, which closes the easy way out (an older password). The live service has the fault too, but few customers
meet it and support had a workaround, which is why nobody raised it. The lessons find out what became of that line, get the login fixed, and end with the channel itself.
Three questions, after Warren Weaver's three levels of 1949, give the parts: Did it arrive? Was it understood
as meant? What did it do? Each school of thought arrives where the situation needs it, one at a time.

Every lesson ends with tactical and strategic exercises. There are two reviews and, as in every 099, no project.

- **Take it:** [the course](https://alonzo-anthologies.pages.dev/learning-series/COMM-099/)

## Lessons

| Part | # | Lesson | Thinkers in the main line | You can then |
| --- | --- | --- | --- | --- |
| | 1 | Finding where a request went wrong | Weaver | Say which question a failed message failed on |
| 1. Did it arrive? | 2 | How a message travels | Shannon | Find the facts a message can't lose, give each a partner, and hear that they arrived |
| 2. Was it understood as meant? | 3 | What you wrote and what was understood | Grice | Separate stated from suggested, and soften a request without hiding the deadline |
| | 4 | What the two of you both know | Newton, Clark | Check that you were understood, as far as the purpose needs |
| 3. What did it do? | 5 | Requests, promises and who owes what | Austin, Winograd | Tell request and promise apart, and close what you opened |
| | 6 | The same news for three groups of people | Goffman (Bitzer and Vatz in a fold) | Decide who has to hear, in what order, and supply the frame |
| All three | 7 | Four explanations for one busy channel | Craig | Say what you'd expect to see if each explanation were right, and check which one fits |

Review 1 comes after lesson 4 and mixes lessons 1 to 4. Review 2 comes last and mixes all seven. Its final exercise plans three months for one recurring exchange.

## Against college courses

Compared on 2027-01-01 with [USC COM 200 Communication and Social Science](https://web-app.usc.edu/soc/syllabus/20171/20327.pdf),
[UVU COMM 3050 Theories of Communication and Culture](https://uvu.edu/syllabi-repository/docs/comm-3050-001-202520.pdf) and
[MIT 24.954 Pragmatics in Linguistic Theory](https://ocw.mit.edu/courses/24-954-pragmatics-in-linguistic-theory-spring-2010/pages/syllabus).

| Topic | Here |
| --- | --- |
| Models and definitions of communication (USC) | Lessons 1 and 2 |
| The traditions of communication theory (USC and UVU, as separate theories) | Lesson 7, through Craig's seven. Three of them and pragmatics in the main line, the rest in a fold |
| Implicature (MIT) | Lesson 3, without the formal semantics |
| Semiotics (UVU) | One row in a fold of lesson 7 |
| Face and politeness (USC and UVU, as face-negotiation) | A fold in lesson 3, through Brown and Levinson |
| Cultural variability (USC) | A fold in lesson 6, as a critique of high- and low-context country labels |
| Choosing a channel: media richness and synchronicity | A short practical note at the end of lesson 2. The theories were dropped on 2027-01-02 |
| Persuasion theories: elaboration likelihood, social judgment, dissonance (USC) | Left to COMM-103 |
| Group decisions and groupthink (USC, UVU) | Left to COMM-105 |
| Presupposition (MIT) | Left out. It needs more formal work |
| Relationship theories: uncertainty reduction, penetration, privacy management (USC, UVU) | Left out. They're mostly about personal relationships |
| Mass media: agenda setting, cultivation, uses and gratifications (USC, UVU) | Left out. The course is about messages that the reader sends and gets |
| How to evaluate a theory; research methods (USC, UVU) | Left out as a topic. Each lesson gives the evidence and the case against it |

Neither general survey lists Grice, speech acts or grounding. They're central here because they explain
many failures of ordinary working messages.

**Also left out:** sign languages and how speech is perceived, standpoint theory and most of critical theory (one row in a fold of lesson 7), and organizational communication as a field.

## Files and sources

[index.html](index.html) is the whole course. Its shared blocks come from `../shared` through `node sync.mjs`.
The Sources view says which works were read only as an abstract, in part, or through another author.
Still secondhand: Reddy, Brown and Levinson, Goffman and Cardon. Cardon rests on an unsigned summary.

The noise slider in lesson 2 removes characters in a fixed scattered order, with no weighting toward the numbers.
