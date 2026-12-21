---
title: "Part I: The Cost of Change"
tags: [architecture, cost-of-change, systems-thinking]
draft: true
version: "1.0"
---

*An analysis · December 2026*

## I. Two more for dinner

You’re having a few friends over for dinner Saturday. Four of you altogether. You’ve settled on the menu, done the shopping and agreed on seven o’clock.

Friday afternoon you find out two more friends are in town. Can you make it six?

There’s plenty of rice. You’ll need two more pieces of fish. You can borrow a couple of folding chairs from next door.

Where do you put them?

Your table seats four. One end is up against the wall. Pull it out far enough to seat somebody at each end and you can still get into the kitchen, provided the person by the door gets up every time you do.

You could go out.

The restaurant down the street has a table for six at five thirty. At seven, it’s booked.

Now you’re checking to see if everybody can make it by five thirty. A few minutes ago, the only question was where to put two chairs.

What if you’d bought the table with the extra leaf? You’d have paid for the option of seating six the day you bought it. You’d still need somewhere to put the extra two feet of table.

Each arrangement changes what it costs to say yes, who pays and when. Sometimes you pay for the extra room years before you need it. Sometimes the person by the kitchen door pays a little at a time, all through dinner.

That gives us a way to study software architecture. When someone asks for a change, we can trace the work it sets in motion. What else depends on the thing we’re changing? What will it cost to make the change? And if we overlook something, who’s likely to find out first?

Two more people at a buffet, two more at a seven-course dinner, two more in line for lunch. The head count changes by the same amount each time. What happens to the work?

So let’s start our study of software architecture where it comes up naturally… in a food truck.

## II. Why is everybody waiting?

It’s Friday, just past noon. You’re in line at the food truck around the corner when you get the news about your two friends.

The customer at the window is placing an order for the office. Halfway through, a text comes in. Two people want to change their orders. The cashier passes the changes along to the kitchen and starts reading the whole order back.

You ordered your fish sandwich online and paid for it. So did the two people ahead of you. You can see all three lunches sitting on the counter in paper bags.

One of the cooks notices the three of you eyeing the bags. She slides open a second window and asks, “Who’s here for pickup?”

By the time the cashier finishes reading back the office order, you’re halfway down the block.

I’d call that cook an architect.

She noticed that three of you were waiting on an order that had nothing to do with yours. She figured she could get you on your way while the cashier sorted it out.

Who had to wait while she did that?

The two people who’d changed their orders. She put off starting their lunches long enough to hand you yours.

That might work out just fine once or twice over lunch. What if she has to spend the whole lunch rush at that window? Who’s cooking?

The engineers at a company called Segment had a line backing up, too. In their case, it was a line of messages.

Say you buy a pair of shoes online. The store wants one company to include the sale in its daily figures and another to quit showing you ads for the shoes you just bought. Segment’s job was to get word of the sale to both companies.

The messages waited in the same line, or *queue*. When the advertising company had trouble accepting messages, Segment kept trying to deliver them. After enough tries, messages headed elsewhere started backing up, too.

Now the store is waiting on its sales figures because the advertising company is having a bad afternoon.

Segment gave each destination a queue of its own and a separate program to deliver its messages. The advertising company could fall behind and the sales figures could still go through.

The engineers could also update one delivery program while the others kept running. That’s one reason software teams choose an arrangement called *microservices*.

What happens when all the programs need the same correction?

By the time Segment’s engineers wrote about the experience,[^segment] they could write a correction once and still have more than 140 programs to update.

## III. The flower that wouldn’t fruit

By Saturday evening you’ve found room for all six of you. Dinner went well. You’re putting a scoop of vanilla ice cream on the last brownie when one of your friends asks what brand you bought.

You turn the carton around so they can see.

The name of the company that made the ice cream is in big letters across the front. The back tells you there’s real vanilla in it.

Where does vanilla grow?

Vanilla is an orchid. What we call the bean is its fruit. The vine that gives us much of the world’s vanilla is native to Mexico. By the early nineteenth century, growers had brought it to Réunion, an island east of Madagascar in the Indian Ocean.

Growers on Réunion could get the vine to climb. They could get it to flower. Getting a bean was another matter.

On a plantation called Bellevue, above the town of Sainte-Suzanne, Ferréol Bellier-Beaumont had a vine that had yet to produce a single vanilla bean.

An enslaved Black boy named Edmond grew up at Bellevue. He was born on Réunion in 1829. His mother died giving birth to him.

Bellier-Beaumont, the man who held Edmond in slavery, collected plants. He taught Edmond how to tend them and what the scientists called them. He never taught him to read or write.

The account we have of the first bean on that vine comes from a letter Bellier-Beaumont wrote years later.

He and Edmond were walking together when Bellier-Beaumont spotted a green bean hanging from the vine. He told Edmond how surprised he was to see it.

Edmond told him he’d pollinated the flower.

Bellier-Beaumont didn’t believe him.

A few days later he spotted a second bean. This time Edmond showed him how he’d done it.

Inside a vanilla flower, the pollen sits close to the surface it needs to reach. Between the two is a little flap of tissue.

Edmond had figured out how to lift that flap out of the way and press the two parts together. The surviving accounts[^smithsonian] leave some uncertainty about whether he used a needle or a sliver of wood to lift it.

It was 1841. Edmond was twelve years old.[^villele]

Bellier-Beaumont took Edmond around the island to demonstrate the technique to other growers. They knew how to bring a vanilla vine into bloom. Now, when a flower opened, they knew what to do next.

Edmond had taught them.

## IV. What do the kitchens share?

A few months after your dinner party, the owner of the food truck around the corner opens a second one across town. You stop by the new truck on Friday and order your usual fish sandwich.

It tastes just like the one around the corner.

How’d they manage that?

Maybe the cook who opened that second window spent a morning teaching the new cook how to mix the seasoning and left her a copy of the recipe. Maybe she mixes enough for both trucks every Monday and sends a jar across town.

You’d have a hard time telling from the sandwich. Come Monday, the first cook goes on vacation.

If the new cook has the recipe, lunch goes on pretty much as usual. If she’s expecting a jar, how much seasoning was left on Friday?

When the first cook gets back, the owner wants to try a little less salt at both trucks.

If each cook makes her own seasoning, both have to change the way they make it. If one cook mixes it for everybody, she can make the change herself.

When will you taste the difference?

Suppose the new mix arrives at both trucks Monday morning. One truck has enough of the old mix to last till Tuesday. The other has enough to last till Friday. If the owner wants both trucks serving the new recipe by lunchtime Monday, somebody has to decide what to do with two perfectly good jars of seasoning.

That gives us two dates to keep track of. When did the recipe change? When did the sandwich change?

That’s how Segment’s engineers could make one correction and still have more than 140 programs to update. Take the code that looked up your first name when you bought those shoes.

One store might send your name in a field labeled `firstName`. Another might label it `first_name`. A third might use `FirstName`. Segment’s engineers wrote the code to look for all three in a *library* the delivery programs shared.

Suppose the shoe store uses a fourth spelling. An engineer adds it to the library on Monday morning.

You place your order that afternoon. The company that handles sales figures gets your first name along with the sale. The advertising company gets a blank where your name ought to be.

How could that happen if both programs use the same library?

They can use different versions of it. The first program has Monday’s version. The second is still running Friday’s. To get the correction to every destination, the engineers had to update, test and put each delivery program back into service.

The store has good reason to want its sales figures to go through even when the advertising company is having trouble. It has equally good reason to expect both companies to get your name right.

How much work did the engineers take on when they gave each destination a program of its own?

## V. Somebody still has to do the work

When Segment’s engineers finished adding a new destination, they could cross it off one list and put it on another.

One fewer destination to set up. One more program to look after.

The team was adding about three destinations a month. Suppose they went a whole month without adding one. Would the second list get any shorter?

Only if they took a program out of service.

In *Thinking in Systems*,[^meadows] Donella Meadows gives us a useful distinction. The number of programs in service today is a *stock*. How many go into service each month and how many come out are the two *flows* that change it.

Think of the line at the food truck. You can count the people in it at noon. To say how long the line will be at twelve fifteen, you’ll need to know how fast people are joining it and how fast they’re leaving. The cook who opened the second window changed one of those rates.

At Segment, the benefit of separate queues showed up the next time a destination slowed down. It took a while to accumulate more than 140 programs. By then, calls to deal with surges in traffic were regularly waking the engineers up at night.[^segment]

How long would we have had to watch before we could see both consequences of that decision?

### The vanilla harvest

On Réunion, we left Edmond showing growers how to pollinate a vanilla flower. What happened the next time a flower opened?

Someone had to go out to the vine and do it again.

A grower could learn Edmond’s technique in one garden and teach it in another. The work still had to be done flower by flower. Growers still do much of it by hand.[^ec]

Then there was the harvest. The green beans had to be cured. Two growers, Ernest Loupy and David de Floris, helped speed up the process by dipping the beans in hot water before drying them. Within a generation Réunion was a leading producer of vanilla.

What became of Edmond?

He’d hoped to get work as a cook aboard a ship bound for France.

The records of Réunion’s vanilla industry tell us how much the island produced and where growers took the crop next. They tell us considerably less about where Edmond wanted to go.

Seven years passed between the appearance of those first beans and Edmond’s freedom. He was nineteen when slavery was abolished on Réunion on December 20, 1848. He took the surname Albius.

The job aboard ship didn’t come through. Edmond went to work in a naval captain’s household. He eventually returned to Sainte-Suzanne, where he worked as a cook, a stonemason and a farm laborer. He married in 1871 and was widowed five years later.

He died in 1880, at fifty-one, in the public hospital in Sainte-Suzanne. The local paper’s obituary[^smithsonian] managed to fit the prosperity his discovery had brought the colony and the poverty in which he died into a few lines.

There’s a bronze statue of Edmond in Sainte-Suzanne today. The artist, Jack Beng-Thi, gave us Edmond as a grown man, in a jacket and bow tie, with one hand held out.[^statue]

## VI. Back where we started?

Segment’s engineers had a question. Could they shorten the list of programs they had to maintain without dropping a single destination?

The team was considering an arrangement it knew well. One program could handle all the deliveries.

Take the change that lets the library recognize the shoe store’s way of writing `firstName`. There’d be only one program to update. How long would it take to run the tests for every destination before putting that program into service?

As much as an hour. The tests for one slow destination could take five minutes all by themselves.

Some of that hour went to waiting for replies from other companies. If the engineers already knew how the advertising company had answered on Monday, could they use that reply to test Tuesday’s code?

They recorded the messages their software sent and the replies it got back. Playing those exchanges back let them check how the new code handled a familiar reply. Finding out whether the company had changed its answer since Monday would still take a live call.

With the recordings, the tests for all the destinations ran in milliseconds.[^segment]

The team also built a separate system to manage the flow of work to the delivery program. With those changes in place, they brought the delivery code together in one service. One engineer could put a shared change into service in minutes.

What could go wrong now? Suppose the code that sends messages to the advertising company has a bug serious enough to crash the program. Deliveries to the company that keeps the sales figures stop, too.

Count the delivery programs at the beginning and the end and you get one both times. That count tells us very little about how long it takes to test a change or how many deliveries a single bug can interrupt.

### A second look at the restaurants

A food truck tells us where the kitchen is. A buffet tells us who’s fixing the plate. Fine dining tells us something about the experience the restaurant promises. A personal chef tells us who the cook works for.

A personal chef could serve a seven-course dinner out of a truck. How much trouble would it be to add two guests?

If the chef is still at the fish counter, two more fillets might take a minute. If the truck is parked outside your house with just enough fish for four, somebody’s going back to the store.

We can learn something from the names we give software, too. Calling an application a *monolith* tells us it ships as one unit. Calling it a ticket office tells us what it does.

Which of those tells us how much work it’ll take to change the refund policy?

## VII. The cost of change

The ticket office built for this series sells seats to concerts. The application fits in fourteen files. That’s small enough to read through, write down which files a change ought to reach and check the prediction afterward.

A ticket costs fifty dollars for the seat and five for the booking fee. Under the original policy, if you cancel, you get fifty-five dollars back. If the promoter calls off the concert, you get fifty-five dollars back.

How much has the ticket office refunded for this concert? The sales report adds up the price and fee on every cancelled ticket.

Now the promoter wants to keep the booking fee when you cancel and base the rest of your refund on how much notice you give. If the promoter cancels, you still get every penny.

You cancel three days before the show. Under the new rule you get half the seat price back. Twenty-five dollars.

Leave the report alone and it tells the owner you got fifty-five.

The report never asks the part of the program that handles cancellations how much you got back. It sees the word *cancelled* on your ticket and does the arithmetic. Until today, it could count on a cancelled ticket meaning a full refund.

There’s a dependency we could easily miss. Two parts of the program can depend on the same understanding of a word without ever speaking to each other.

### What has to change?

Before the work began, the prediction was that three files would change. The one that figures out what you’re owed. The one that produces the report. And the one that handles a promoter calling off a concert.

Why that third one? The rule for calling off a concert hadn’t changed.

The plan was to record the amount of each refund on the ticket. That way the report could add up the amounts recorded, whatever the refund policy happened to be. For that to work, somebody had to record the fifty-five dollars, too.

Those were the three files that changed.[^ticket]

An earlier prediction fared worse. We expected the change to reach more layers of the software than operations at the ticket office.

All three files sit together in one layer of the program, the part that handles business rules. Count the things people can do and we get four. You can ask for a refund quote or cancel your ticket. The promoter can call off the show. The owner can run the report.

We’d counted the same work two ways. We still couldn’t say which arrangement would have cost less to change. We’d only built one.

### What about the next change?

Suppose the promoter raises the refund from half the seat price to three quarters. How far should that change travel?

This time the prediction was one file. Change the calculation. Leave the report alone.

We tried it with two fifty-dollar seats at the same concert. Both cancellations came three days before the show. Yours went through just before the rate changed. The other went through just after.

You got twenty-five dollars. The other customer got thirty-seven dollars and fifty cents.

How much did the report say the ticket office had refunded?

Sixty-two dollars and fifty cents.[^check]

Had the report applied the latest rule to both tickets, it would have said seventy-five. It didn’t need to know either rule. It had a record of what happened.

**The ultimate purpose of architecture is to understand, manipulate, and predict the cost of change.**

We can explain why the first change reached the report. We can rearrange the work so the next change in the rate leaves the report alone. And we can make that prediction before we touch the code.

The price of leaving the report alone is a little bookkeeping every time somebody issues a refund. The ticket office will keep paying it even if the promoter never changes the rate again.

Knowing which files will change still leaves us with a question. How long will it take for the next customer to get the new rate? The two trucks could change the recipe on Monday and be serving different sandwiches on Wednesday.

### One last thing about Saturday

How did you get six people around that table?

You didn’t. You got six people to enjoy being together. Some ate at the table and others ate on the couch, but everyone ate together, which for you was more important than where they ate.

---

## Appendix: sources and notes

The dinner, the food trucks, the restaurants and the shoe store are imagined. Segment, Edmond Albius and the ticket office are real.

[^segment]: Alexandra Noonan, "Goodbye Microservices: From 100s of problem children to 1 superstar," Segment engineering blog, July 10, 2018. It describes Segment's delivery pipeline, the 140-plus programs, the shared library, the paging, the test times and the recorded test traffic. <https://www.twilio.com/en-us/blog/developers/best-practices/goodbye-microservices>
[^meadows]: Donella Meadows, *Thinking in Systems: A Primer* (2008). Stocks and flows are introduced in chapter 1, and the systems zoo in chapter 2.
[^smithsonian]: Jay Cheshes, "The Bittersweet Beginnings of Vanilla Cultivation Can Be Traced Back to the Far-Flung Isle of Réunion," *Smithsonian Magazine*, June 2025. Source for the two beans (from Bellier-Beaumont's own later letter), the needle or sliver of wood, Edmond's hopes for work aboard ship, his later years and the obituary. <https://www.smithsonianmag.com/travel/the-bittersweet-beginnings-of-vanilla-can-traced-back-far-flung-isle-reunion-180986580/>
[^villele]: Villèle historical museum and Réunion Departmental Archives, "Edmond..." exhibition. <https://www.musee-villele.re/en/edmond>
[^ec]: European Commission, "Vanille de l'île de La Réunion PGI." Source for hand pollination today. <https://agriculture.ec.europa.eu/farming/geographical-indications-and-quality-schemes/geographical-indications-food-and-drink/vanille-de-lile-de-la-reunion-pgi_en>
[^statue]: Memorial to Edmond Albius, Le Bocage, Sainte-Suzanne, by Jack Beng-Thi, installed 2004. Described from photographs on the Réunion slavery memorial site. <https://www.portail-esclavage-reunion.fr/en/lieux-de-memoire/the-slave-mario-and-the-black-madonna/>
[^ticket]: The ticket office uses simulated payments. The person who predicted the three files had worked on the program and knew the proposed change. The rule, forecast and result are recorded in `ticket-office/CHANGE-1.md`, `PREDICTION-1.md` and `RESULT-1.md`.
[^check]: For the second check, only the refund calculation was changed, in memory, in `csr-change-1` at commit `bcb063d0`. The quotes, simulated refunds and concert report agreed. This checks one change in one running program. It doesn't measure the time or cost of releasing it.
