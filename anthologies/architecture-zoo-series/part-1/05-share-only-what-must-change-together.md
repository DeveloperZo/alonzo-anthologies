---
title: "V: Share Only What Must Change Together"
tags: [architecture, cost-of-change, systems-thinking]
draft: true
---

*Section 5 of 6*

*When two things share a part, every change to that part changes them both. Make sure you want that.*

A restaurant makes pizza and bread. Both use the same dough recipe, so instead of making the dough twice, the kitchen makes one big batch each morning. It saves an hour a day.

Then customers ask for a thinner, crisper pizza. The cook puts less yeast in the dough. The pizza comes out the way people wanted, and the bread comes out flat.

![](diagrams/DIA-505.svg)

When there were two batches, the cook could change the pizza without touching the bread. Sharing one batch saved an hour a day and took that freedom away.

Programmers face this choice all the time. When the same code appears in two places, the usual advice is to write it once and use it in both. That is good advice when the two must always match. It is bad advice when they only happen to match today.

We made this mistake on purpose in the ticket program. The program has to know whether a concert has started for two reasons: to stop selling tickets, and to stop the organizer cancelling the concert and refunding everybody. The check was the same, so we wrote it once and used it for both. Then we changed the sales rule, so that latecomers could buy a ticket up to fifteen minutes after the start. That worked, but cancelling used the same check, so its limit moved by fifteen minutes too. An organizer could now cancel a concert that was already playing, and the program would refund every ticket.

Before you share something, ask: **if one of these changes, do I always want the other to change with it?**

For the five cooks in section 2, the answer is yes. The house sauce should taste the same whoever is cooking, so they should share one recipe. For the pizza and the bread, the answer is no. They should have separate dough, even though it costs an hour a day.

*That hour a day is a real cost, and so is every dependency. The last section adds them up.*
