---
title: "III: One Switch, Two Meanings"
tags: [architecture, cost-of-change, systems-thinking]
draft: true
---

*Section 3 of 6*

*A change travels along whatever the parts share. Sometimes that is a word. At Knight Capital it was a switch.*

When programmers worry about a change spreading, they usually look at which part calls which. That is a good place to look, and it would have missed our report. The report never calls the cancel part. All they share is a word on a ticket.

The same thing happened to a company called Knight Capital on August 1, 2012.

Knight bought and sold shares on the stock market for other people. Its program ran on eight computers. That summer the company added a new feature, and to turn it on, the programmers reused an old switch. Years before, that switch had started a different feature. Knight stopped using the old feature in 2003, but never took it out.<sup><a href="sources#zoo-p1-ref-2">2</a></sup>

The plan was simple. Put the new program on all eight computers. The old feature disappears, and the switch gets a new meaning.

One computer got missed.

![](diagrams/DIA-503.svg)

On seven computers, *on* meant start the new feature. On the eighth, it still meant start the old one. And the old one had a problem no test had caught. It was supposed to count what it had bought and stop when it had enough. In 2005 someone had moved the counting to a different place in the program, and nobody tested the old feature afterwards.

So when the market opened, the eighth computer bought and sold, and didn't stop.

Then the staff tried to fix it, and one of their fixes was to take the new program *off* the seven healthy computers. That brought the old feature back on those seven, with the switch still on. Now they were doing it too.

It lasted about 45 minutes. Customers had sent 212 orders. Knight's computers turned them into more than 4 million trades, and the company lost over \$460 million.

More than one thing went wrong that morning. Nobody double-checked the copying, and no rule said anyone had to. But ask what turned one missed computer into a disaster. If the new feature had been given a new switch, the eighth computer would have had nothing to start. **The switch meant two things at once, and nobody noticed.** That is this article's reading of the case. The regulator's own focus was on the missing checks.

Our report did the same thing with *cancelled*, for \$30.

> [!note]- What else can carry a change
> Parts can share more than a word or a switch. They can share a promise about what they send each other. They can depend on running in a certain order, on being updated on the same day, or on two teams of people agreeing.
>
> There is some evidence that these ties matter at the size of a company. A 2015 study looked at 77 programs inside one medicine company. Programs in the largest tangle, where each one depends on all the others directly or through a chain, were estimated to cost more to change.<sup><a href="sources#zoo-p1-ref-3">3</a></sup> Those were people's estimates from a single company, and the link was modest.

*So can we build walls in advance? Our ticket shop already had some. They were ready for a surprise, just not the one that came.*
