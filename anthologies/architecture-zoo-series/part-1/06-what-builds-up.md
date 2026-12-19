---
title: "VI: What Builds Up"
tags: [architecture, cost-of-change, systems-thinking]
draft: true
---

*Section 6 of 6*

*Nobody decides to make a kitchen hard to change. It happens one good dish at a time.*

When a program gets hard to change, people look for whoever made the mess. Often there isn't one.

Go back to the house sauce. It is good, it is already made, and it is sitting right there. So somebody puts it on the fries. Somebody else uses it in a salad dressing. A third person builds a whole new sandwich around it. Each of those is a good idea that takes a minute, and each one is another dish that counts on the sauce staying the way it is.

Picture a bathtub. The water in it isn't sauce. It is all the dishes that count on the sauce.

![](diagrams/DIA-506.svg)

Donella Meadows, whose *Thinking in Systems* gives this series its way of looking, would call the water in that bath a **stock**: something that builds up over time.<sup><a href="sources#zoo-p1-ref-4">4</a></sup> Nobody sees this one filling. Every dish tastes fine. It shows itself on the day you want to change the sauce, and then you meet all of it at once.

Watch what happens next. Changing the sauce now means checking every one of those dishes, so nobody wants to. A cook who needs something a little different makes a second sauce and puts it beside the first. That is quicker, and tonight it is safer. Now there are two tubs that look alike. The next cook has to know which is which, and the one after that makes a third. The harder the sauce is to change, the more people work around it, and the more they work around it, the harder the kitchen is to change.

So why not protect everything? Give every sauce its own cook, every tub its own label, every ingredient its own spare supplier. Because then you have twenty specialists making lunch for ten people. Each protection is one more thing to keep up, and one more line to stand in. Ralph Johnson, quoted by Martin Fowler, said it about programs: "making everything easy to change makes the entire system very complex."<sup><a href="sources#zoo-p1-ref-5">5</a></sup> And complicated kitchens are hard to change too.

So why does a small change sometimes cost so much? **Because the request says what you want. It doesn't say what already counts on the thing you are about to change.** How the work is split, what is kept close, and what is shared decide how much of that a change disturbs. No arrangement makes every change cheap. Some are still much better than others, and the best ones are good guesses about which changes are coming.

You can guess better. Before you change something, or build something you will have to change later, ask:

- **What is likely to change?** The sauce will. The salt won't. Put your effort where the change is.
- **Who counts on this, and for what?** It would have found the menu before dinner.
- **Do these have to stay the same, or do they only look the same today?** The menu and the sauce, yes. The pizza and the bread, no.
- **Should we keep this, or go and get it?** If we go and get it, what do we do the day it isn't there?
- **What does this protection cost if the change never comes?** Sometimes it is still worth it. Know the price.

You don't need to be a programmer to ask any of these. They need to be asked before the change, while the answer is still cheap.

The house sauce still has peanut butter in it. It really is better. The label says so, and so does the menu.

> [!note]- What is made up, what is tested and what is reasoned
> The restaurant is made up, to make the ideas easy to see. A story can explain an idea, and it can't prove one. The ticket program is real and small, and we ran every change described in the notes. Knight Capital and left-pad happened, and the sources are below. The bathtub, and the way it fills, is reasoning: we didn't watch a program grow for years.

*Part II takes up the question this one leaves open: what should have to change together?*
