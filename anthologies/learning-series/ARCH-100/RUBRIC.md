# ARCH-100: marking guide

<!--
Purpose: What a marker looks for on each board, and how the marks choose the next lesson.
Status: draft
Owner: zo
Human id: arch-100-rubric
Update trigger: when a board changes, or a photo shows a good answer this guide missed
Last updated: 2026-12-27
-->

**Zo: this file gives the answers. Read it after your boards are photographed.**

How to mark, and what the marks do, is in the [course guide](../COURSE-GUIDE.md#marking-a-photo).
Boards place lessons 1 and 3 to 6. Everybody reads lessons 2 and 7 to 10. Problem answers are on the page,
closed under each problem. These are the answers to the boards, the checks and the review board.

## Board 1: How far does a change reach?

1. **The report is circled**, and the arrow says why: it takes "cancelled" to mean "paid back in full". Forgetting it gives wrong totals and no error.
2. **Support is dealt with.** Either it changes because the report now needs an amount from it, or it stays still and the board shows how the report would know (for example, no amount means full refund, or a separate list of refunds).
3. **The rest stays still.** Cart and the payment company don't change. The order record gains a fact, but storage saves whatever it's given, so its code doesn't.

Worth extra notice: the drawing raises orders cancelled before the release, which lesson 1 covers.

## Board 2: Three copies or one shared service

1. **The arithmetic.** Once a month: 72 hours against 230 (120 to build, 104 upkeep, 6 for changes). The lines never cross: upkeep is 2 hours a week and the saving is about 1.3. Twice a week: 624 against 276. They cross after about 13 weeks (120 / (12 - 3)).
2. **Left-out costs with a payer and a time.** For example: one bad price or one outage now reaches all three applications; a copy forgotten in a release; waiting days for a price; work put off while the service is built.
3. **The choice depends on a forecast**: how often prices really change, and how sure anyone is of that. A flat "shared service is better" is missing.

## Board 3: Two ways to divide a system

1. **The first cut is marked fairly.** A: Read only, if it turns the new format into the same layout. B: all three. C: Print only. Marking the first cut bad for everything is the trap.
2. **The second cut hides a decision.** Something owns how the list is kept and offers operations to the rest. B then stays inside it, and A and C stay as cheap as before.
3. **The price is named.** An interface to agree on, extra calls, or a sort that can no longer reach into the list. If the interface gives away the layout, or that the list is in memory, this cut hasn't hidden B.

## Board 4: Two pieces of code that match

1. **Pair one is one rule.** The amount shown has to be the amount charged. Merging is one way. Calculating it once and passing it along is as good.
2. **Pair two is two rules.** Free shipping and fraud checks exist for different reasons. Merged, a change to free shipping silently moves the fraud check. Asking first also passes, if the question is whether both follow one agreed threshold.
3. **Pair three isn't settled by the code.** The best answer is a question, such as "do both follow one agreed cutoff, or does each set its own?" Merge or leave also passes with a reason, for example that packing has to run later than ordering. The general test: if one changes, must the other change for the business to stay right?

## Board 5: Where the rules live

1. **One place works out the price** when the order is placed, so the new coupon rule touches that place (and its tests). Any style passes: a function, an object or a service.
2. **What was paid is written down for each item.** The refund reads it and doesn't work the price out again under today's rules.
3. **The undecided part is noticed.** A $10 coupon comes off the order, so somebody has to say how it's shared among the items before "what was paid for that item" means anything. Orders where everything is on sale, or coupons with little left to apply to, also count.

The four-line defence isn't used for placing. Compare it with LOGIC-100 and keep notes
for lesson 10: is the general rule really general, and would the last line change anyone's mind?

## Check 1: Adding a donation

1. **Part one.** The report now adds up amounts written on orders, so everything that cancels an order has to write one. Other designs: no amount means full refund, or a separate record of refunds, which moves the change elsewhere.
2. **Part two, the circles fit the design drawn.** The checkout page always has to ask. The rest depends:
   - *Donation added as an item:* pricing taxes it and the packing list shows it, unless both are edited. The sales report and points count it too.
   - *Donation added into the total:* something has to add it, most likely pricing. Payment, the packing list, the sales report and points need no edit. Few edits, but "total" now means something else.
   - *Donation kept as its own field:* the record gains a field (its code doesn't change) and payment has to charge total plus donation. Pricing, the packing list and the report stay still, and "total" keeps its meaning.
3. **Part two, the quiet failures.** Donation in the total: the sales report counts donations as sales, and customers earn points on donations. Own field: the report is right, but points are still earned on donations, because the message carries the amount charged. If the donation is added before tax is worked out, it gets taxed as well.
4. **Part two, the choice and the question.** Either choice passes if its cost is named. Fewest edits is not the same as cheapest: the total design moves its cost to whoever reads the report. "Does a donation earn points?" is for the business and the points team. If it doesn't, the message has to say how much was donation, and the two teams have to agree on the format and the order of release.

## Check 2: Say what good means

1. **Memory.** Source, stimulus, environment, artifact, response, response measure. The measure makes the rest testable.
2. **The scenarios could fail.** Each has a number and a condition, and invented numbers are marked. "Reliable" as "booking works while the calendar system is down" is clear. "Works 99.9% of the time" is partly there unless it says when and for whom.
3. **They separate the designs.** At least one scenario passes on one design and fails on the other. The conflict is named (often secure against easy, or live data against staying up), and so is the person who ranks it. "The team" isn't a person.

## Check 3: Who pays, and when

1. **The sums.** By hand 16 hours a report. Builder: 200 + 3 a week + 4 a report. At 20 a year the gain is 12 × 0.385 − 3 = 1.6 hours a week, so it pays back after about 124 weeks. The lines don't cross within two years: 640 against 672. Never pays below 0.25 a week, 13 a year. Pays back within a year at about 30 a year.
2. **The forecast is handled.** Count requests for two months, or ask the managers to name the reports. If demand triples to 60, the builder gains about 11 hours a week, so eight weeks of waiting costs about 87 hours. Building now and staying at 20 leaves you 32 hours behind after two years, so the two mistakes are both modest. Saying so is clear.
3. **Outside costs have a payer.** For example: the team that keeps the builder running, managers who wait during the build, one bug now in every report.

## Check 4: What each module keeps to itself

1. **Today's reach.** The new source: the reading module, if it turns the data into the same list. Email: the sending module, and the shared list too, since it needs an address and a choice of channel, which every module can see. Time by clinic: the picking module. Wording: the writing module. Saying everything is bad is the trap again.
2. **Decisions hidden.** Where appointments come from, when somebody is due a reminder, what it says, how it's delivered. An interface such as **remind(person, text)** hides the channel. **sendSms(number, text)** doesn't.
3. **One left undesigned, with a rate.** Any choice passes with a reason. Wording changes monthly but may need only a text file. The new source happens once.

## Check 5: When code matches

1. **The question, and the ties.** "If one changes, must the other change for the business to stay right?" Then value, release, uptime, meaning.
2. **The pairs.** One: the same rule, since both make the same promise. Best worked out in one place and shown by both. Two: lookalikes. Three: ask first. The billing address may be a different fact, whoever pays. If it's the same fact, one owns it, and the other asks or keeps a copy that's updated by a message.
3. **Time is drawn.** During the next minute the asking design is right but fails if the owner is down. The copying design may send one email to the old address. A drifting copy needs a way to be found, such as a nightly comparison.

## Check 6: Where the rules live

1. **The sums, with the assumption said aloud.** Old rules: 20% off, then half, is $20. Taking both off the full fee is $15. The rules don't say which. New rules: $25.
2. **What was paid is stored,** and the refund reads it: the student paid $20, or $15, under yesterday's rules, not $25. Pricing is worked out in one place.
3. **The pairs.** Three rules, three pairs. Student with first month needs a decision on how they combine. First month with cancelling needs one: "the first week of a month" could mean the calendar or the membership. Student with cancelling needs none if the refund is what was paid. Somebody in the business is named.

## Check 7: Four shapes

1. **Memory.** Each style has a constraint, and the cheap and expensive changes follow from it.
2. **Delete is followed through.** In a pipeline nobody holds the photo, and a step still running can put a deleted one back. With shared storage or an owner, delete is one call, but new steps are harder to add. With events, every listener has to handle "deleted", perhaps before it has handled "uploaded".
3. **The choice names its price.** A common good answer: an owner for photos, which announces uploads to independent steps, and each step checks with the owner before writing. Worse: more messages, and no single place that shows progress. Noticed by measuring time from upload to gallery against the ten seconds.

## Check 8: Who has to talk

1. **Memory.** Systems take the shape of communication, because interfaces come from agreements between people. For: the matched pairs. Limits: the review found open collaborative projects don't fit, or the direction isn't known.
2. **Real changes were counted,** not imagined ones, and the boundary crossed most is marked.
3. **The move fits the finding,** and the count is redone with it. "Accept it" passes if the crossings are rare.

## Check 9: Keep it true

1. **Every arrow sorted.** Agree: Web to Booking, Mobile to Booking, Booking to Rooms, Booking to Notices. Not planned: Web to Rooms, Mobile to Rooms, Notices to Booking. Planned and unused: Booking to Calendar. A change of meaning, as in lesson 1, can't be found this way.
2. **Findings are questions first.** Mobile may only read rooms for a list, or it may book rooms by its own rules. Which calls write, and whether Mobile repeats a check Booking makes, settles it. For Calendar, look for another route, such as a message or a direct write, then ask whether the feature was ever built. If Mobile writes, it comes first, since two sets of rules can double-book a room. If it only reads, the loop between Booking and Notices is a good first.
3. **The record is honest.** For what's allowed, usually Web reading Rooms for a list: context with a reason, one decision, at least one bad result, and a condition or date for looking again.

## Check 10: Choose and defend

1. **The cells.** The 0.2 seconds was measured. The 0.8 is an estimate and the 30% a guess, and both sit on the design that looks cheaper. The rest are choices or estimates of work.
2. **The trade-off point:** where search reads its data. It moves search speed, order speed, freshness and upkeep.
3. **What's missing, then a defense that can lose.** For example: what the 4 seconds is made of, whether anybody minds results five minutes old, what happens when the refresh fails, deleted items still showing up, growth. A good next step may be one week spent testing the guess. The last line of the defense names a number.

## Review board: lessons 1 to 5

1. **A scenario with a measure.** For example: the library changes the length of a loan, one developer releases it within a day, one module is edited, and no wrong letters go out.
2. **The reach starts at the due date.** Loans gains renewing, and moves the due date. Something must show that a renewal was used. A new field works. So does comparing the due date with the start date, though that ties the check to today's loan length. Reminders fails without an error: it counts 21 days itself, so people who renewed get letters. They notice first. Fines is safe if Loans works out lateness from the new due date. Statistics is safe only if it reads the due date. The board can't tell, so asking is clear. Catalog stays still.
3. **21 is one rule.** A reminder is due because the loan is late. Reminders should read the due date and not know the number.
4. **The module hides loan length and renewing.** For example **dueDate(loan)**, **renew(loan)**, **isLate(loan, day)**. Handing out "21" or "days allowed" leaks it.
5. **The sum.** 30 / (9 − 3) = 5 changes. With no upkeep it always pays in the end, so what's unknown is how long five changes take to arrive.
6. **The weak point is a real one,** such as an assumption about who reads the record.

## Final project

The criteria are on the page. Prepare three questions before marking: one on the least certain number,
one on a reader or team that isn't on the board, and one that ranks the scenarios another way.
