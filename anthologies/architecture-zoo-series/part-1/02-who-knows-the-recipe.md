---
title: "II: Who Knows the Recipe"
tags: [architecture, cost-of-change, systems-thinking]
draft: true
---

*Section 2 of 6*

*The more people know a detail, the more people you have to find when it changes.*

You might think the safest kitchen is one where everybody knows everything. Let's try it.

In the first kitchen, all five cooks make their own house sauce. Each of them knows the recipe and knows where the sauce is kept. In the second, a sixth person makes it. The others don't know the recipe. They know where to hold out a bowl and what they will get.

Now change a few things.

![](diagrams/DIA-502.svg)

Take a new recipe that leaves the label true, say a little more garlic. It reaches five people in the first kitchen and one in the second. So does moving the sauce to another fridge. If you miss one cook out of five, you have two house sauces and nobody knows it.

Look at the last row, though. A new pasta shape only ever concerned the pasta cook, so both kitchens handle it equally well. The second kitchen is better at changes to the sauce.

In 1972 David Parnas showed this with a program.<sup><a href="sources#zoo-p1-ref-1">1</a></sup> He described two designs for it. In one, he split the work into steps, the way you would write a recipe, and every piece knew how the text inside was stored. In the other, only one piece knew. Then he asked what would happen if the storage changed. In the first design, all five pieces would have to change. In the second, one would.

He called the idea **information hiding**. Each part keeps a detail to itself, so the others can't come to count on it.

So is the secret recipe the answer? The last section should make you nervous. The peanut butter was a secret too.

That is why the tub needs a label. The recipe stays with the sauce cook. The label says the things other people are allowed to count on: what it is, how spicy it is, what could hurt somebody. So first find out what people count on, and put that on the label. After that the cook can change the rest without asking. Change something on the label, and you have to go and tell people. **Hide the recipe. Promise the label.**

It isn't free. Every bowl of sauce now means a walk to the sauce cook. Parnas warned about that kind of cost: all the asking back and forth between the pieces could make his second program much slower, if it was built in the usual way of the time.

> [!note]- What Parnas did and didn't show
> He worked the changes out on paper. He didn't time anyone making them, and he chose the changes himself. He listed five. Two of them reached all five pieces of the first design and only one piece of the second. One cost a single piece in both, like our pasta. He also found a fault in his own better design: one piece promised its list in a particular order when it didn't need to. That is a label with too much written on it.

*We have been deciding who in the kitchen makes the sauce. There is an earlier question. Should the kitchen make it at all?*
