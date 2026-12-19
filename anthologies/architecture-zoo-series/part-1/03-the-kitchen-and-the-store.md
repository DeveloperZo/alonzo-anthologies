---
title: "III: The Kitchen and the Store"
tags: [architecture, cost-of-change, systems-thinking]
draft: true
---

*Section 3 of 6*

*You can't keep everything in the kitchen, and you can't run to the store for salt. Where you keep a thing decides what it costs you later.*

Watch a cook for a minute and you will see that nothing is where it is by accident. Salt is within reach. Flour is down the hall in the pantry. Saffron isn't in the building. Somebody buys it when a dish calls for it.

![](diagrams/DIA-503.svg)

Why not keep everything by the stove? Because there isn't room, food goes bad, and every single thing you keep is a thing you have to look after. Why not keep nothing, and buy each thing when you need it? Because then every dish waits for a trip to the store, and you are counting on the store to be open, to have it, and to sell the same kind as last time.

So a good kitchen asks a few questions about each thing.

- **How often do we reach for it?** Salt goes in everything. It belongs by the stove.
- **How fast does it go bad?** Rice keeps for months. Fish doesn't, so you don't stock up on fish.
- **What happens tonight if the store doesn't have it?** If the answer is that we close, keep some.
- **Is it what people come here for?** We make the house sauce ourselves, because it is ours. Nobody comes for the ketchup. Buy the ketchup.

People who build programs answer the same questions. Some things they write themselves and keep close. Some things they copy from somewhere else and store nearby, like a pantry. A copy is quick to reach, and it can go stale: the price you saved last week may not be the price today. And some things they leave outside, and fetch from another company or another team every time they need them.

It is easy to forget that last group, because the shelf has always been full. On March 22, 2016, part of it was suddenly empty. Programmers around the world share small pieces of code through a kind of public store called npm. One of the pieces was called *left-pad*, and about all it did was add spaces to the front of a piece of text. Its author had a dispute over the name of another of their projects, and took everything they had made off the shelf, more than 270 pieces in all.<sup><a href="sources#zoo-p1-ref-2">2</a></sup>

A great many programs counted on left-pad, plenty of them without knowing it. They used something that used something that used it. Before a program like that can run, its pieces have to be gathered and put together, which is called *building* it. Those builds began to fail, hundreds of them a minute. It took about two and a half hours to put things right.

It would be easy to say they should all have written left-pad themselves. For something that small, maybe. But nobody can write everything, just as no restaurant grows its own wheat. **Before you count on a supplier, know what you will do if they stop.**

> [!note]- What this looks like in a program
> Four places a program can keep something, from close to far: in the same part that uses it, in another part of the same program, in a saved copy of something that belongs to someone else, or with someone else entirely. Each step away usually makes it slower to reach and leaves you with less say over when it changes. It also means there is less for you to look after. A saved copy is the one that surprises people. It answers quickly even when the answer has gone out of date.

*Say everything is in its place now, and the kitchen runs well. How well it handles a change still depends on which change comes.*
