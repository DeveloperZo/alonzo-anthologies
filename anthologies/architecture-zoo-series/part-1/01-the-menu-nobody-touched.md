---
title: "I: The Menu Nobody Touched"
tags: [architecture, cost-of-change, systems-thinking]
draft: true
---

*Section 1 of 6*

*We change one thing in the kitchen. Something we never touched becomes dangerous.*

Our restaurant has a house sauce. One cook makes it every morning and fills a big tub. Five dishes use it, and one of them is the noodles.

The menu says the noodles have no nuts in them. Whoever wrote that knew what was in the house sauce, and there were no nuts in it.

![](diagrams/DIA-501A.svg)

One morning the sauce cook tries a spoonful of peanut butter. It is delicious. Everyone agrees the sauce is better, so that is the new recipe. It took five minutes, and it changed one tub.

![](diagrams/DIA-501B.svg)

That night someone with a peanut allergy reads the menu and orders the noodles.

Nobody touched the menu. It is the same menu that was right yesterday. The change was small, it was an improvement, and it was made by the right person. So what went wrong? Look at the name on the tub.

![](diagrams/DIA-501C.svg)

To the sauce cook, *house sauce* means whatever is in the tub today. To the menu, it means the sauce with no nuts. For years those were the same thing, so nobody noticed there were two meanings.

The fix is to stop guessing. The sauce cook writes what matters on the label, and whoever keeps the menu checks it against the label. When the label changes, the menu is checked before anyone orders.

![](diagrams/DIA-501D.svg)

Programs are built the same way. A program has parts, each with its own job, like cooks in a kitchen. They leave things for each other, like the tub. And each part takes some things for granted about what it picks up. In one way a program is worse off than a kitchen. A cook might taste the peanuts and say something. A part of a program never will. It carries on and gives you the wrong answer.

The way a program is split into parts, and what those parts count on from each other, is called its **architecture**. This whole series rests on one claim about it:

**The ultimate purpose of architecture is to understand, manipulate, and predict the cost of change.**

In plainer words: know why a change is hard, arrange the parts so it gets easier, and see the trouble coming before you start.

> [!note]- The same thing in a real program
> For this series we built a small program that sells concert tickets, and then changed one rule: cancel late and you get less money back. We changed the part that pays the refund. A sales report, which we hadn't touched, kept telling the owner that customers were getting all their money back. One customer got \$25 and the report said \$55. Both parts used the word *cancelled*, and they no longer meant the same thing by it.

*The sauce cook changed one recipe. How many people would have had to change if everyone in the kitchen made that sauce?*
