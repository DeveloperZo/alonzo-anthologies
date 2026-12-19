---
title: "IV: Every Arrangement Suits Some Changes"
tags: [architecture, cost-of-change, systems-thinking]
draft: true
---

*Section 4 of 6*

*An arrangement makes certain changes cheap. A change it wasn't designed for has to be made in several places.*

Most restaurants divide the work three ways. Waiters take the orders. Cooks make the food. Pantry staff buy the ingredients and store them.

Now make two changes.

**Buy the vegetables from a different farm.** The pantry staff deal with a new supplier and a new delivery day. The cooks still ask for tomatoes and still get tomatoes, so nothing changes for them or for the waiters.

**Use less salt in every dish.** The pantry staff buy the same salt and the waiters take the same orders. But each cook salts their own dishes, so all five cooks have to change what they do, and one who forgets sends out food that is too salty.

![](diagrams/DIA-504.svg)

The first change stays in the pantry because buying ingredients is one group's job. The second reaches every cook because no one person is in charge of salt. Dividing the restaurant into waiters, cooks and pantry staff helped with the farm. It didn't help with the salt, because the salt was spread out inside one of the groups.

A lot of software is divided the same way. One group of code handles requests from users, like the waiters. One group applies the business rules, like the cooks. One group stores and finds the data, like the pantry. Programmers call them **controllers**, **services** and **repositories**.

Our ticket program is built like that, so we tried two changes on it. First we changed where it stores its data. Only the repositories had to change: three files, and the controllers and services stayed as they were. This is like changing farms. One group does the work and the others don't notice.

Then we looked again at the refund rule from section 1. That change went into three different services, because refunds were handled in three places: when a customer cancels a ticket, when the organizer cancels a concert, and when the report adds up the refunds. This is like the salt. The controllers and repositories didn't have to change, but inside the services the rule was spread out, and every copy had to be found.

So "is this a good architecture?" can't be answered on its own. You have to ask which changes you expect. This arrangement is good if you expect to change where the data is stored. If you expect the refund rules to change every month, you want one part of the program to be in charge of refunds.

*Putting related things together sounds like the answer to everything. It goes wrong when two things look the same but have different jobs.*
