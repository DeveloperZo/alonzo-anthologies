---
title: "I: The Same Application"
tags: [architecture, cost-of-change, systems-thinking]
draft: true
---

*Section 1 of 6*

*We change one part of a program. A part we never touched starts giving the wrong answer.*

Think of a program as a team. Each part has one job. The parts don't all talk to each other, but many of them read and write the same records.

Here is a program that sells concert tickets. We only need two of its parts.

- The **cancel part**. You cancel, it gives your money back, and it writes *cancelled* on your ticket.
- The **report part**. When the owner asks about a concert, it says how much money was given back.

Ana paid \$55 for a ticket, and she cancels it.

![](diagrams/DIA-501A.svg)

Look at how the report gets its number. It doesn't ask the cancel part. It looks at Ana's ticket, sees *cancelled*, sees she paid \$55, and says \$55 was given back.

That works, because the rule is that you get all your money back.

Then the owner changes the rule. If you cancel late, you get less back. Ana cancels two days before the concert, so she now gets \$25. (Her \$55 was a \$50 seat and a \$5 booking fee. This late, she gets half the seat price and none of the fee.)

Which part would you change? The cancel part. It hands out the money. So we change that one and leave the rest alone.

![](diagrams/DIA-501B.svg)

Ana got \$25. The report tells the owner it was \$55.

We didn't touch the report. The program didn't crash or show an error. It just started giving the owner a wrong number.

So what happened? Look at the one word both parts use.

![](diagrams/DIA-501C.svg)

The report was never told how much Ana got back. It saw *cancelled* and filled in the rest: cancelled must mean she got everything. Under the old rule that was true every time. Under the new rule it isn't.

Say your family always eats at six, so "see you at dinner" means six. One day dinner moves to seven, and nobody tells your friend. Your friend did nothing different, and still turns up at the wrong time.

The fix is to stop guessing. The cancel part writes the amount on the ticket, and the report reads it.

![](diagrams/DIA-501D.svg)

One new rule, and we had to edit two parts. The full program needed four edits. The page that tells you how much you *would* get back had to learn the new rule too. And the part that cancels a whole concert needed an edit, although its own rule stayed the same: everyone still gets all their money back. It has to write the amount down now, because the report looks for it.

So was that a small change or a big one? The program does eleven jobs, like selling a ticket or showing the free seats. Each dot is one job, and red means we had to edit it. In the first drawing, the red box is the kind of code we edited.

![](diagrams/DIA-501E.svg)

Ask **what kind of work changed**, and it looks small. Some code talks to people, some makes decisions, some remembers things. Only the deciding code changed.

Ask **who writes on the records and who only looks**, and it looks wider. We changed some of both.

Ask **what gets updated together**, and it is the whole thing. This program goes out as one piece, so all eleven jobs are replaced, even the seven we never edited.

It is the same program and the same change each time. Only the question is different.

The way a program is split into parts, and the way those parts depend on each other, is called its **architecture**. It has a lot to do with how far a change spreads. That is what this series is about, in one sentence:

**The ultimate purpose of architecture is to understand, manipulate, and predict the cost of change.**

In plainer words: know why a change is hard, arrange the parts so it gets easier, and see the trouble coming before you start.

We could have seen this one coming. Before changing the rule, we needed to ask one question: *who else reads that word, and what do they think it means?*

> [!note]- About the example
> The ticket shop is a small program written for this series, and the dollar amounts come from running it. We left the report broken on purpose in the second board. The full new rule: cancel a week or more ahead and get the seat price back, cancel at least a day ahead and get half of it, cancel later and get nothing. The booking fee is never returned when you cancel.
>
> Programmers have names for the three kinds of work on the last board. Code that talks to people is a *controller*, code that decides is a *service*, and code that remembers is a *repository*.

*Section 2 asks what happens if you split one program up in two different ways. In 1972 David Parnas did that with a small program of his own.*
