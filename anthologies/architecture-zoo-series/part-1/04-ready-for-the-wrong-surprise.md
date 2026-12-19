---
title: "IV: Ready for the Wrong Surprise"
tags: [architecture, cost-of-change, systems-thinking]
draft: true
---

*Section 4 of 6*

*Every way of splitting a program is a bet on what will change next. Our shop won one bet and lost another.*

Good programs are supposed to be flexible. Flexible for which changes?

A program is written as text, called **code**, and kept in files. Here is how the ticket shop's code is split. Some of it **talks to people**: it takes a request in and sends an answer out. Some of it **decides**: who gets a refund, whether a seat is free. Some of it **remembers**: it puts records away and finds them again. It is a very common way to build this kind of program. If you work with programmers, you may hear the three called *controllers*, *services* and *repositories*.

It looks tidy, and it was ready for a certain kind of surprise. So the owner's second request was an easy one.

The shop kept its records in the computer's working memory, which is wiped when the program stops. Switch the shop off, and every ticket was gone. The owner would like that to stop. So we moved the records to disk, which keeps what is written on it. Now Ana can buy a ticket, we can restart the shop, and she can still cancel and get her \$25.

![](diagrams/DIA-504.svg)

On the right, the three files that remember had to change. None of the others did. The deciding code asks for Ana's ticket the same way it always has, and has no idea that the ticket now comes from a disk. It is Parnas's secret again, and it held.

Now the left side, the refund rule from section 1. It went straight through the files that decide: the one for tickets, the one for concerts and the one for reports. The walls between talking, deciding and remembering didn't help at all, because the trouble was all on one side of them. It was between one deciding file and another.

The shop has one wall around *how records are kept*. It had no wall around *what cancelled means*. Nobody chose that. It came with the usual way of building these things, and nobody asked whether refunds were likelier to change than disks.

**A program is never just flexible. It is flexible for something.**

> [!note]- How far to trust the second change
> We made it ourselves, on a small program, and it was close to the best case. Each remembering file now keeps its records in its own file on disk. All 17 of the shop's tests still passed, and a ticket bought before a restart could be cancelled after it. It is an exercise, not something to run a real shop on. Moving to a real database could reach further. For example, if two people buy the same seat at the same instant, the deciding code and the database may both need to be involved in saying no to one of them.
>
> The board leaves out the file that connects all the others. Neither change touched it. One of the five *decides* files only lists the error messages.

*If the trouble was one idea known in too many places, the cure sounds obvious. Find everything that looks the same and put it in one place. The owner's third request shows what that can do.*
