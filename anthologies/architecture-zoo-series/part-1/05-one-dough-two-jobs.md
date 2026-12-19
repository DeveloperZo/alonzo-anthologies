---
title: "V: One Dough, Two Jobs"
tags: [architecture, cost-of-change, systems-thinking]
draft: true
---

*Section 5 of 6*

*Share things because they have to stay the same. Looking the same today is not enough.*

The pizza cook makes dough every morning. So does the bread cook. One day somebody compares the recipes and finds they are identical. Two people are doing the same work, so the restaurant does the sensible thing. One big batch, one tub, used for both. It saves an hour a day, and nothing tastes any different.

A month later, customers want the pizza thin and crisp. Easy. Use less yeast, and it won't puff up.

![](diagrams/DIA-505A.svg)

The pizza is great. The bread comes out flat.

The two doughs were the same by coincidence. The pizza needed a dough that was good for pizza, and the bread needed one that was good for bread, and for a while one recipe happened to do both. Sharing the tub turned that coincidence into a rule.

Now think back to the menu. The menu and the sauce *did* have to agree, always, because if they don't, somebody gets hurt. There, the label was the one place to look, and the menu had to follow it.

So before you share something, ask: **if one of these changes, must the other change too?** If yes, share it. If no, let them have their own, even if it means doing some work twice.

Programmers are taught early not to repeat themselves, and it is good advice most of the time. It just isn't a reason on its own to make two jobs share a tub.

Sharing can also happen across time, when something old is picked up and given a new job.

Knight Capital bought and sold shares for other people, using a program that ran on eight computers. In 2012 it added a new feature. To turn it on, the programmers reused an old switch. Years before, that switch had started a different feature, which Knight stopped using in 2003 and never took out.<sup><a href="sources#zoo-p1-ref-3">3</a></sup> The plan was to delete the old feature in the same update, so that the switch would only mean the new one.

The new program had to be copied onto all eight computers, and one got missed.

![](diagrams/DIA-505B.svg)

On August 1, seven computers took the switch to mean the new feature. The eighth took it to mean the old one. And the old one no longer worked properly. It was supposed to count what it had bought and stop when it had enough. Knight had moved the counting to another place in the program in 2005, and never tested the old feature again. While people tried to fix it, they took the new program off the seven good computers, which made the old feature start there as well.

It lasted about 45 minutes. Customers had sent 212 orders. Knight's computers turned them into more than 4 million trades, and the company lost over \$460 million.

More than one thing went wrong that morning, and the regulator's case was about missing checks. Nobody looked over the copying, and no written rule said anyone had to. But if the new feature had been given its own switch, the missed computer would probably never have started the old one. One switch had been given two meanings, like the name on the tub of house sauce.

> [!note]- The same mistake in our ticket program, for a lot less money
> The ticket program asks *has the concert started?* in six places. We tidied them into one. Then we let people buy tickets until fifteen minutes after the start, which meant changing one line. It worked. It also let the organizer call off a concert that was already playing and refund everybody. Three of the six places had really been asking *can we still sell?* and the other three *is it too late to back out?*

*Each of these was one change, on one day. The last question is why the same change costs more every year.*
