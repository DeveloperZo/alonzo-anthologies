---
title: "II: Keep Each Detail in One Place"
tags: [architecture, cost-of-change, systems-thinking]
draft: true
---

*Section 2 of 6*

*If only one part knows a detail, only that part has to change when the detail does.*

Five cooks use the house sauce. There are two ways to run that kitchen.

In the first, every cook has the recipe and makes their own sauce. When the recipe changes, five people have to learn it. If one of them misses the news, the same dish tastes different depending on who made it.

In the second, one extra person makes the sauce for everybody. When the recipe changes, one person has to learn it. The other five carry on as before.

![](diagrams/DIA-502.svg)

The bottom row matters as much as the top one. A new pasta shape only affects the pasta cook, so both kitchens handle it equally well. Keeping the recipe in one place makes sauce changes cheaper. It makes no difference to other kinds of change.

Programmers call this **information hiding**. David Parnas described it in 1972 by designing the same small program twice.<sup><a href="sources#zoo-p1-ref-2">2</a></sup> In the first design, all five parts knew how the program stored its text. In the second, only one part did. Change how the text is stored, he showed, and the first design needs changes in all five parts. The second needs a change in one.

Hiding a detail doesn't mean telling people nothing. The sauce cook can keep the recipe private, but has to tell everyone that the sauce contains peanuts, because the menu depends on that. In software, the information a part gives to other parts is called its **interface**. A part can change anything it keeps private without affecting the others. If it changes its interface, the problem from section 1 is back, and everything that depends on it has to be found and checked.

There is a price. Each cook now has to go and get sauce instead of reaching for their own, and that costs a little time on every order. Parnas warned about a similar price. In his second design the parts have to ask each other for things far more often. Each request takes a moment, and he said the moments would add up to a slower program unless it was built with care.

*Some details don't have to be in your kitchen at all. Somebody else can look after them.*
