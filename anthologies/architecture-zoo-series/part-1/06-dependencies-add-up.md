---
title: "VI: Dependencies Add Up"
tags: [architecture, cost-of-change, systems-thinking]
draft: true
---

*Section 6 of 6*

*The same change gets more expensive every time something new depends on the thing you are changing.*

In its first year, the restaurant puts its sauce on one dish. Changing the recipe means tasting one dish again and checking one line of the menu.

The sauce is popular, so the cooks use it more. By the second year it is on five dishes. By the third it is on twenty. Each time, using the existing sauce was quicker than making a new one, so each decision made sense.

![](diagrams/DIA-506.svg)

Now the cook wants to change the recipe. The change itself is as small as it ever was: one ingredient. But twenty dishes have to be tasted and twenty lines of the menu have to be checked. The sauce is no harder to make than it was. It is harder to change, because more depends on it.

This is how software gets expensive to change, even when everybody working on it is careful. A useful piece of code gets used in more places because it is useful. Every new use is a new dependency. Dependencies are easy to add and are rarely removed, so the number climbs. Donella Meadows, whose book *Thinking in Systems* is the model for this series, calls a quantity that builds up like this a **stock**.<sup><a href="sources#zoo-p1-ref-4">4</a></sup> The word has nothing to do with soup. Think of the water in a bathtub: it rises whenever more runs in than drains out.

After a while, the number of dependencies makes the problem worse. Once the sauce is too risky to change, a cook who wants something slightly different makes a second sauce. Now there are two to make, store and keep track of, and dishes start to depend on the second one as well. Programmers do the same with code nobody dares to touch. They copy it, change the copy, and now have two versions to look after. Section 5 kept two doughs because pizza and bread need different things. Here the second sauce exists only because nobody dared to change the first.

You could try to prevent all of this by protecting everything: one person for every recipe, two suppliers for every ingredient, a check on every step. But protection costs money every day, whether or not the change ever comes. Too much of it makes the kitchen complicated, and a complicated kitchen is hard to change too. The programmer Ralph Johnson made the same point about software: "making everything easy to change makes the entire system very complex."<sup><a href="sources#zoo-p1-ref-5">5</a></sup>

So there are two costs to weigh: what a change will cost when it comes, and what it costs to be ready for it until then.

That answers the question we started with. **A small change is expensive when a lot depends on the thing you are changing. Architecture decides how much depends on it, and on which parts.** No arrangement makes every change cheap, but a good one makes the changes you expect cheap, at a price you are willing to pay every day.

Before you change something, ask:

- **What depends on this?** The menu depended on the sauce, and nobody checked.
- **Who needs to know this detail?** If the answer is five people, try to make it one.
- **Should we look after this ourselves, or depend on somebody else?** If somebody else, what do we do when it disappears?
- **Do these two things always have to change together?** If they don't, keep them apart.
- **Which changes do we expect?** Pay to be ready for those, and not for all of them.

> [!note]- What is real here and what is made up
> The restaurant is made up, to make the ideas easy to see. The ticket program is real but small. We built it for this series and ran every change described here, so it shows how these problems happen and not how often. Knight Capital and left-pad are real events. Knight's regulator focused on something we left out: the company had no second person checking the update, and no written procedure that asked for one. Parnas worked out his results on paper and chose the changes himself. The sauce spreading to twenty dishes is an illustration. We have not measured a program growing over years.

*Part II asks the question this one leads to: what should have to change together?*
