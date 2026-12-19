---
title: "V: Six Lines That Look the Same"
tags: [architecture, cost-of-change, systems-thinking]
draft: true
---

*Section 5 of 6*

*Put things together because they must agree. Looking alike is not a good enough reason.*

Programmers are taught early not to repeat themselves. If the same line appears twice, write it once and use it twice. Then you only fix it in one place.

In section 1 that advice was right. The page that says what you would get back, and the part that gives it back, have to agree. If they ever differ, the shop has broken a promise. So the shop works out the refund in one place, and both of them use it.

The shop also has a line that appears six times. It asks: *has the concert started?*

Six copies of the same line looks like a mess, so we tidied it up. We wrote the question once, pointed all six places at it, and ran the tests. Everything passed. The question now lived in one place, and the program did exactly what it did before.

Then came the owner's third request. People turn up late. Let them buy a ticket until fifteen minutes after the concert starts.

Thanks to the tidying, that was a single edit: *started* now means fifteen minutes after the start. Ten minutes into the concert, a latecomer could buy a ticket. Done.

Ten minutes into the concert, the organizer could also call the whole thing off and give everybody their money back. We tried it on a concert with two tickets sold, and the shop paid back all \$110.

Nobody asked for that.

![](diagrams/DIA-505.svg)

It is the switch at Knight again: one thing, two meanings. The six lines were spelled the same, but they were answering two questions. Three of them decide when the shop stops selling. The other three decide when it is too late to back out. On the day we tidied, both questions had the same answer. The owner's request changed one answer, and we had tied it to the other.

Leaving the six lines alone has a price too. With separate copies, we had to find the three about selling and change each one, and missing one would have left the shop half changed. But calling off a concert that had already started stayed impossible, as it should.

The better arrangement is neither six copies nor one. It is two: *can we still sell?* and *can you still back out?* Two questions, each asked in one place.

So before joining two things that look alike, ask: **if one of these changes, must the other change with it?** If yes, put them together. If no, they only look alike.

> [!note]- Is there a name for this?
> Programmers call it *duplication* when the same thing is written in several places, and *coupling* when a change to one part forces a change in another. Tidying the six lines removed some duplication and added some coupling. The shop's own tests did catch the mistake: one of them checks that a concert can't be called off once it has begun. Without that test we would have found out from the organizer.

*The last question is why changes get harder as a program ages.*
