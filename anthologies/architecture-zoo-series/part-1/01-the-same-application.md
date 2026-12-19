---
title: "I: The Same Application"
tags: [architecture, cost-of-change, systems-thinking]
draft: true
---

*Section 1 of 6*

*One refund rule changed. The part of the program that broke was one nobody had mentioned.*

Here is a ticket office. We are going to change one rule and watch what has to move.

The ticket office sells seats for live events. Ana buys seat A1. The seat is 50.00, the booking fee is 5.00, so she pays 55.00. She can ask what she would get back, and then she can cancel.

The rule today: cancel a ticket, get everything back.

![](diagrams/DIA-501A.svg)

Follow the arrows. Cancelling writes one word on Ana's ticket: *cancelled*. Later, somebody at the venue opens the sales report and wants to know how much money went back to buyers. The report finds the cancelled tickets and adds up what they paid. Ana paid 55.00, so it says 55.00. Correct.

Now the business changes its mind. From today:

- Cancel a week or more before the event and you get the seat price back.
- Cancel later than that, but at least a day before, and you get half the seat price.
- Cancel in the last day and you get nothing.
- The booking fee stays with the venue whenever a buyer cancels.

Before you look at the next board, write down which parts of the program you would open.

You might write two. The part that cancels a ticket, because it hands the money back. The part that quotes a refund, because it has to promise the same amount. Both are right. So we change those two, and nothing else, and Ana cancels two days before the show.

![](diagrams/DIA-501B.svg)

Ana gets 25.00. The report says 55.00.

No error appeared. The venue kept 30.00 and the report says it kept nothing. (The program's tests do catch it. One of the seventeen fails, the one for the sales report.)

So what did we break? Look for the arrow between *cancel a ticket* and *sales report*. There isn't one. The report never calls the cancelling code, and the cancelling code never calls the report. Trace the calls out from the refund rule and you will not reach it.

Now look at what the report does: *cancelled? Then add what they paid.* That is an assumption, and it was true only under the old rule, when what buyers paid and what they got back were the same number. We changed the rule, and the two numbers came apart.

The two parts were connected the whole time. They were connected by what the word *cancelled* meant.

Let's fix it.

![](diagrams/DIA-501C.svg)

The report needs to know what was given back, and the ticket is where it already looks. So the ticket gets a new line. Cancelling fills it in, and the report adds that line up instead.

The fourth red name on the board is the odd one. When the organizer cancels a whole event, every buyer still gets everything back. That rule did not change. But this report now relies on the new line, so cancelling an event has to fill it in too, with the full amount. Leave that out, cancel an event, and the refund total on the report is no longer a number.

There are other ways to do this. The office could keep a separate list of refunds. The report could treat a missing line as a full refund. You could also argue that the amount should have been stored from the first day. It was not, because nothing had needed it yet.

Count what we have. Two parts changed because of the rule. Two more changed because of something the rule disturbed.

Now bring in three architects and ask each of them to describe the program we just changed. It answers eleven requests in all: create an event, hold a seat, buy a ticket, and so on. Each dot is one request.

![](diagrams/DIA-501D.svg)

The first architect sees layers: controllers that talk to callers, services that run the business, repositories that keep the records. To her, the change stayed put. One layer of three.

The second sorts requests by whether they write or read. To him, the change crossed over. Two of the writes, two of the reads. (Every request also starts by freeing seats that were held but never bought. I left that off the board.)

The third asks what can be released without releasing something else. To them the question of where the change stayed is beside the point. The program ships as one piece, so the seven requests that did not change go out with the four that did.

All three are right. Nobody has compared two designs here. It is one program, and each architect asked it a different question. "It's a layered system" answers only the first.

So be careful what you take from this board. It does not show that layers are cheaper than anything. It is one small program, written for this series, and one change. (When we changed it for real, we listed the report among the files to edit before starting. I left it alone for one board so you could watch it go wrong.) What it shows is narrower. The first board already had an arrow from the ticket to the report. Had we asked what the report assumes about a cancelled ticket, we would have known to open it.

That is the work this series is about. The ultimate purpose of architecture is to understand, manipulate, and predict the cost of change. On these boards we have only worked on the first: why one rule needed four edits.

What else would we have had to change if the same application had been organized differently?

*Section 2 takes that question to 1972, when David Parnas designed one small program twice and asked both versions to change.*
