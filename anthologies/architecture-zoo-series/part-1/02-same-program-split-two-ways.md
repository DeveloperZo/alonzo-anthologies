---
title: "II: The Same Program, Split Two Ways"
tags: [architecture, cost-of-change, systems-thinking]
draft: true
---

*Section 2 of 6*

*Split a program by its steps, and everyone ends up knowing everything. Split it by its secrets, and most changes stay put.*

The natural way to split a job is by steps. First do this, then that, then the next thing, and give each step to someone. It is how you would write a recipe. It is also how most programmers of the time split a program, according to David Parnas, and he thought it was almost always the wrong place to begin.<sup><a href="sources#zoo-p1-ref-1">1</a></sup>

He made his case with a small program that builds an index. It reads lines of text, makes a list from them, sorts the list and prints it. He described two designs for it. Both do the same job for the person using it.

In the first design, each piece is a step: read, build the list, sort, print, and one more piece to run the others. To work together, they all share the same stored text. So every piece has to know exactly how that text is stored.

In the second design, each piece keeps a **secret**. One piece knows how the text is stored, and nobody else does. If another piece wants a letter, it asks for it. (This design has one extra piece, whose only job is storing the text.)

Then he asked what would happen if somebody changed their mind.

![](diagrams/DIA-502.svg)

Look at the second row. Suppose the text gets too big and has to be stored another way. In the first design, all five pieces have to change, because all five knew. In the second, one piece does. The others never knew how the text was stored, so nothing they know has become false.

Now look at the first row. Change how the text is read in, and both designs cost the same: one piece. Here the first design had already kept the knowledge in one piece, so there was nothing to gain.

The second design has limits, and Parnas pointed at two of them himself. One of his pieces gave away more than it needed to: it promised its list in a particular order. If you ever wanted the list made in a different order, that promise would have to change. He called it a design error, in his own design. He also warned that all that asking could make the program slower if it was built in the usual way of the time.

Call a secret like that a **wall**: one part keeps a detail to itself, so no other part can rely on it. **What no other part relies on can change without breaking them.** Our shop had no wall around the refund rule. The report was relying on everyone getting all their money back.

> [!note]- About this comparison
> Parnas worked out the effects by reasoning about the two designs. He didn't time anyone making the changes, and he picked the changes himself, calling them a partial list. The board shows four of his five. The fifth, about when the sorting happens, he only describes as difficult for the first design, so there is nothing to count.

*A wrong report is annoying. The same mistake, in a program that trades with real money, took forty-five minutes.*
