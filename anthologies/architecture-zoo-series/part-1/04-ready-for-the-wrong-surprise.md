---
title: "IV: Ready for the Wrong Surprise"
tags: [architecture, cost-of-change, systems-thinking]
draft: true
---

*Section 4 of 6*

*Every way of organizing a kitchen is a bet on what will change next.*

Our restaurant is organized the way many are. **Waiters** talk to people. **Cooks** decide what to do with an order and make it. The **pantry** keeps the ingredients and hands them over.

It looks tidy, and it is ready for some surprises. Here are two.

![](diagrams/DIA-504.svg)

First, the restaurant starts buying its vegetables from a new farm. The pantry has a new phone number, a new delivery day and different boxes. The cooks ask for tomatoes and get tomatoes. The waiters never hear about it.

Then the owner has a friendly idea. Let people leave anything out of any dish. No onions, no cheese, no sauce. It would fit on a sign in the window. But now every waiter needs a way to write it down, and every cook has to work out what their dish is without the thing that held it together. The neat split between waiters, cooks and pantry doesn't help, because this change runs straight through it.

Neither change is bigger than the other when you say it out loud. The restaurant was set up for one of them.

Programs are very often split the same way. Some of the code talks to people, some of it decides, and some of it remembers. Programmers call the three *controllers*, *services* and *repositories*, and you can read them as waiters, cooks and pantry. It is a good arrangement for changing farms. It does much less for you when the idea of a dish changes.

Every split is a bet, including this one. The trouble starts when nobody remembers making it. **A kitchen is never just flexible. It is flexible for something.**

> [!note]- We tried it on a real program
> Our ticket program is split into those three kinds of code. First we changed where it keeps its records, from the computer's working memory to its disk. That is the new farm. Three files changed, all in the pantry, and nothing else did. Then we compared that with the new refund rule from section 1. It also changed three files, all among the cooks, so the split did keep it away from the waiters and the pantry. What the split couldn't do was give the idea one home. Three cooks had to learn the new rule, and the sales report is the one that is easy to forget. This was one small program, and the first change was close to a best case. Moving to a full database could reach further.

*When one idea is known by every cook, the cure sounds obvious: make it once and share it. Sometimes that is how you ruin the bread.*
