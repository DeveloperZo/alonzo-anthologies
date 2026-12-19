---
title: "I: The Report Nobody Touched"
tags: [architecture, cost-of-change, systems-thinking]
draft: true
---

*Section 1 of 6*

*We change one part of a program. A part we never touched starts giving the wrong answer.*

Think of a program as a team. Each part has one job. The parts don't all talk to each other, but many of them read and write the same records.

In our ticket shop, two of the parts matter for now.

- The **cancel part**. You cancel, it gives your money back, and it writes *cancelled* on your ticket.
- The **report part**. When the owner asks about a concert, it says how much money was given back.

Ana paid \$55 for a ticket, and she cancels it.

![](diagrams/DIA-501A.svg)

Look at how the report gets its number. It doesn't ask the cancel part. It looks at Ana's ticket, sees *cancelled*, sees she paid \$55, and says \$55 was given back.

That works, because the rule is that you get all your money back.

Now the owner's first request: if you cancel late, you get less back. Ana cancels two days before the concert, so now she gets \$25: half of her \$50 seat. The other \$5 was a booking fee, and the shop keeps it.

Which part would you change? The cancel part. It hands out the money. So we change that one and leave the rest alone.

![](diagrams/DIA-501B.svg)

Ana got \$25. The report tells the owner it was \$55.

Nobody touched the report. The program didn't crash or show an error. It just started giving the owner a wrong number.

So what happened? Look at the one word both parts use.

![](diagrams/DIA-501C.svg)

The report was never told how much Ana got back. It saw *cancelled* and filled in the rest: cancelled must mean she got everything. Under the old rule that was true every time. Under the new rule it isn't.

Say your family always eats at six, so "see you at dinner" means six. One day dinner moves to seven, and nobody tells your friend. Your friend did nothing different, and still turns up at the wrong time.

The fix is to stop guessing. The cancel part writes the amount on the ticket, and the report reads it.

![](diagrams/DIA-501D.svg)

The request was one sentence about the cancel part. Getting it right meant editing the report too. The size of the sentence told us nothing about the size of the job.

What did? The way the program is split into parts, and what each part takes for granted about the others. That has a name. It is the program's **architecture**, and this whole series rests on one claim about it:

**The ultimate purpose of architecture is to understand, manipulate, and predict the cost of change.**

In plainer words: know why a change is hard, arrange the parts so it gets easier, and see the trouble coming before you start.

> [!note]- About the ticket shop
> It is a small program written for this series, and the dollar amounts come from running it. We left the report broken on purpose in the second board. The full rule: cancel a week or more ahead and get the seat price back, cancel at least a day ahead and get half of it, cancel later and get nothing. The booking fee is never returned when you cancel.
>
> The whole job took four edits. Besides the cancel part and the report, the page that tells you what you *would* get back had to learn the rule. So did the part that calls off a whole concert: it still returns everything, but now it has to write the amount down.

*If the split decides the cost, then splitting the same program differently should change the cost. In 1972 someone worked it through on paper.*
