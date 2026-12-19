---
title: "I: A Change Reaches What Depends on It"
tags: [architecture, cost-of-change, systems-thinking]
draft: true
---

*Section 1 of 6*

*When you change one thing, everything that depends on it may have to change too. Miss one, and it breaks.*

A restaurant makes its own sauce. The sauce goes on the noodles, and the menu says the noodles are nut-free.

![](diagrams/DIA-501A.svg)

On Monday the cook adds peanut butter to the sauce. It tastes better, but nobody updates the menu, so the menu still says nut-free. A customer with a peanut allergy could trust it and end up in hospital.

![](diagrams/DIA-501B.svg)

The cook thought the job was one ingredient. The whole job was the sauce and the menu, because what the menu says depends on what is in the sauce.

A link like that is called a **dependency**. If the menu depends on the sauce, then a change to the sauce may force a change to the menu.

Software is full of dependencies. We built a small program that sells concert tickets, and changed its refund rule so that people who cancel late get less money back. The program also has a sales report, and the report depended on the old rule: it assumed every refund was a full refund. We left the report alone to see what would happen. A customer paid \$55: \$50 for the seat and a \$5 fee. They cancelled late and got half the seat price back, \$25. The report told the owner that \$55 had been refunded. There was no error message, only a wrong number.

Missing a dependency can cost far more than that. In 2012 the trading firm Knight Capital added a new feature to the program it used to buy and sell shares. The feature was turned on by a switch that had once turned on an older feature, which was no longer used. The update was supposed to remove the old feature from all eight of the company's computers. One computer was missed.<sup><a href="sources#zoo-p1-ref-1">1</a></sup>

![](diagrams/DIA-501C.svg)

When the switch went on, seven computers ran the new feature. The eighth ran the old one, which had a fault: it could no longer tell when an order was finished, so it kept buying and selling. In about 45 minutes Knight traded hundreds of millions of shares that nobody had asked for, and getting out of that cost more than \$460 million. Knight had changed what the switch meant, and one computer still depended on the old meaning.

So the cost of a change has two parts: making it, and finding everything that depends on it. The second part is the one people forget to count.

How far a change reaches is decided by how the parts are arranged: what each part does, and which parts depend on which. That arrangement is the program's **architecture**, and this series is built on one statement about it:

**The ultimate purpose of architecture is to understand, manipulate, and predict the cost of change.**

*The next section looks at the most direct way to lower that cost: let fewer parts depend on the same detail.*
