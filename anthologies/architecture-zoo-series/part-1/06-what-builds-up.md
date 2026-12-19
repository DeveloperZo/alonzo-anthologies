---
title: "VI: What Builds Up"
tags: [architecture, cost-of-change, systems-thinking]
draft: true
---

*Section 6 of 6*

*Nobody decides to make a program hard to change. It fills up, a little at a time, one sensible step after another.*

When a program gets hard to change, people look for whoever made the mess. Usually there isn't one. Go back to the day somebody wrote the report. The word *cancelled* was sitting right there on the ticket. It was true, it was free, and using it took a minute. It was a reasonable thing to do.

Now picture that day happening again and again. A part that emails customers reads the word. So does one that counts empty seats, and one that does the taxes. Each was easy to add. Each one takes something for granted about what *cancelled* means.

![](diagrams/DIA-506.svg)

Donella Meadows, whose *Thinking in Systems* gives this series its way of looking, would call that level in the tub a **stock**: something that builds up over time.<sup><a href="sources#zoo-p1-ref-4">4</a></sup> You can't see it from the outside. The program works perfectly. The stock only shows itself on the day you need the word to mean something new, and then you meet all of it at once.

Watch what happens next. The fuller the tub, the scarier it is to change the word. So nobody does. Someone who needs a new meaning adds a second word beside the first, because that is quicker and safer today. Now there are two words for nearly the same thing, and the next person has to know about both. Hard to change leads to working around it, and working around it makes it harder to change.

Why not build a wall around everything, and be ready for any change at all? Because walls cost something too. In our shop, the code that remembers is about 80 lines out of nearly 600. It was there, being written, read and looked after, long before anyone asked for a disk. If nobody ever had, it would have bought us very little. Ralph Johnson, quoted by Martin Fowler, put the problem simply: "making everything easy to change makes the entire system very complex."<sup><a href="sources#zoo-p1-ref-5">5</a></sup> And complex things are hard to change.

So why does a small change sometimes cost so much? **Because most of the cost was not in the request. It was already in the program, in everything that relied on the thing you are about to change. The way the parts are split decides how much of that a change disturbs, and no split makes every change cheap.** Some splits are better than others. The best ones guess well about which changes are coming.

You can guess better. Before you touch something, ask four questions.

- **Which change do we expect?** The shop was ready for a disk. It was not ready for a new refund rule. Asking the owner what might change could have told us.
- **Who else relies on this, and what do they think it means?** It would have found the report before the owner did.
- **Do these copies have to agree forever?** The refund sum, yes. The six lines, no.
- **What does this wall cost if the change never comes?** Sometimes it is still worth it. You should know the price.

None of these needs a programmer to ask them. They need someone to ask *before* the change, while the answer is still cheap.

Ana got her \$25. The report now says \$25. It took four edits where we expected one, because two parts understood the same word differently.

> [!note]- What is measured here and what is reasoned
> The three changes to the ticket shop were made and tested, on one small program written for this series. They show how each kind of surprise works. They can't show how often it happens in real companies. The tub, and the way it fills, is reasoning: we didn't watch a program grow for years. The thesis is a way of looking, and the rest of the series puts it to work on other kinds of program.

*Part II takes up the question this one leaves open: what should have to change together?*
