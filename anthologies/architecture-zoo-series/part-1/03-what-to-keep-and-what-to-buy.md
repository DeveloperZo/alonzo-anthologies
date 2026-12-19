---
title: "III: What to Keep and What to Buy"
tags: [architecture, cost-of-change, systems-thinking]
draft: true
---

*Section 3 of 6*

*Keep what you use all the time and what makes you different. For everything else, compare the work of keeping it with the risk of depending on somebody else.*

A kitchen keeps things in three places.

**By the stove:** the house sauce and the dressing. The cooks make these themselves and use them all day. Nobody else makes them quite this way, and if they go wrong, it is the cooks who have to fix them.

**In the pantry:** rice, flour and tinned tomatoes. The kitchen buys them in bulk, so they are there when a cook needs them. Somebody has to check the shelves and throw out what has gone bad.

**At the store:** saffron. It is expensive and goes into one dish, so the restaurant buys it when it needs it. That takes no shelf space and no upkeep, but if the store runs out, that dish comes off the menu.

![](diagrams/DIA-503.svg)

Software has the same three places.

**By the stove** is the code you write yourself. You can change it whenever you like, and when it breaks you have to fix it.

**In the pantry** is a saved copy of information that belongs to somebody else, such as yesterday's exchange rates. Programmers call this a **cache**. Reading the copy is faster than asking for the information again. Like food, the copy goes out of date, and somebody has to decide when to replace it.

**At the store** is software that other people write and run, such as a card payment service. They do the upkeep. They can also change it, raise the price or shut it down, and your program has to deal with that.

Here is what it looks like when the store runs out. Programmers share small pieces of ready-made code through a service called npm. One of them, *left-pad*, added spaces to the start of a piece of text. In March 2016 its author got into a dispute and removed it, along with more than 270 other pieces of their code. Many projects used left-pad, often because something else they used needed it. For about two and a half hours, programmers trying to assemble those projects got errors, hundreds of them every minute.<sup><a href="sources#zoo-p1-ref-3">3</a></sup>

That isn't an argument for writing everything yourself. A restaurant that grew its own wheat would never get around to cooking. Most restaurants should buy their ketchup and make their own sauce, because the sauce is why people come. Most companies should buy their payment system for the same reason, and write the part that makes them different.

Before you depend on somebody else's product, though, answer one question: if it disappeared tomorrow, what would we do?

*The next section tries two different changes on the same restaurant. One is easy and the other is not.*
