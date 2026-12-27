# ARCH-100: marking guide

<!--
Purpose: What a marker looks for on each board, and how the marks choose the next lesson.
Status: draft
Owner: zo
Human id: arch-100-rubric
Update trigger: when a board changes, or a photo shows a good answer this guide missed
Last updated: 2026-12-26
-->

**Zo: this file gives the answers. Read it after your boards are photographed.**

How to mark, and what the marks do, is in the [course guide](../COURSE-GUIDE.md#marking-a-photo).
One exception: everyone reads lesson 1, because it answers board 1. Board 1's marks decide
how much help comes with check 1.

## Board 1: How far does a change reach?

1. **The report is circled**, and the arrow says why: it takes "cancelled" to mean "paid back in full". Forgetting it gives wrong totals and no error.
2. **Support is dealt with.** Either it changes because the report now needs an amount from it, or it stays still and the board shows how the report would know (for example, no amount means full refund, or a separate list of refunds).
3. **The rest stays still.** Cart and the payment company don't change. The order record gains a fact, but storage saves whatever it's given, so its code doesn't.

Worth extra notice: the drawing raises orders cancelled before the release, which lesson 1 covers.

## Board 2: Three copies or one shared service

1. **The arithmetic.** Once a month: 72 hours against 230 (120 to build, 104 upkeep, 6 for changes). The lines never cross: upkeep is 2 hours a week and the saving is about 1.3. Twice a week: 624 against 276. They cross after about 13 weeks (120 / (12 - 3)).
2. **Left-out costs with a payer and a time.** For example: one bad price or one outage now reaches all three applications; a copy forgotten in a release; waiting days for a price; work put off while the service is built.
3. **The choice depends on a forecast**: how often prices really change, and how sure anyone is of that. A flat "shared service is better" is missing.

Research for lesson 2:
[Kazman and others, 2015](https://www.sei.cmu.edu/blog/a-case-study-in-locating-the-architectural-roots-of-technical-debt/)
estimated a restructuring at 14 person-months against 41.35 saved each year. That is a forecast for
one web portal, not an observed saving.
[Carriere, Kazman and Ozkaya, 2010](https://www.doi.org/10.1145/1810295.1810317) compared tracked
effort before and after a large restructuring at Vistaprint (abstract read).

## Board 3: Two ways to divide a system

1. **The first cut is marked fairly.** A: Read only, if it turns the new format into the same layout. B: all three. C: Print only. Marking the first cut bad for everything is the trap.
2. **The second cut hides a decision.** Something owns how the list is kept and offers operations to the rest. B then stays inside it, and A and C stay as cheap as before.
3. **The price is named.** An interface to agree on, extra calls, or a sort that can no longer reach into the list. If the interface gives away the layout, or that the list is in memory, this cut hasn't hidden B.

Research for lesson 3: the board is a simpler relative of the example in
[Parnas, 1972](https://www.cse.sc.edu/~mgv/csce590f20/ParnasCriteria.pdf). There, changing how the
lines are stored reached every module of the step-by-step design and one module of the other. Parnas
starts from the decisions likely to change, and warns that the second design can run much slower.
[Sullivan and others, 2001](https://libraopen.lib.virginia.edu/public_view/q237hr920) valued the
same two designs with a model of options and agreed (abstract read).

## Board 4: Two pieces of code that match

1. **Pair one is one rule.** The amount shown has to be the amount charged. Merging is one way. Calculating it once and passing it along is as good.
2. **Pair two is two rules.** Free shipping and fraud checks exist for different reasons. Merged, a change to free shipping silently moves the fraud check. Asking first also passes, if the question is whether both follow one agreed threshold.
3. **Pair three isn't settled by the code.** The best answer is a question, such as "do both follow one agreed cutoff, or does each set its own?" Merge or leave also passes with a reason, for example that packing has to run later than ordering. The general test: if one changes, must the other change for the business to stay right?

Research for lesson 4: in five systems,
[Juergens and others, 2009](https://arxiv.org/pdf/1701.05472) found that 52% of groups of copied code
had drifted apart. 28% of those had drifted by accident, and about half of the accidents were faults.
Against that, [Kapser and Godfrey, 2008](https://cormack.uwaterloo.ca/~migod/papers/2008/emse08-ClonePatterns.pdf)
judged between 33% and 71% of the copies they sampled in two systems to be reasonable. Those were
the authors' own ratings.

## Board 5: Where the rules live

1. **One place works out the price** when the order is placed, so the new coupon rule touches that place (and its tests). Any style passes: a function, an object or a service.
2. **What was paid is written down for each item.** The refund reads it and doesn't work the price out again under today's rules.
3. **The undecided part is noticed.** A $10 coupon comes off the order, so somebody has to say how it's shared among the items before "what was paid for that item" means anything. Orders where everything is on sale, or coupons with little left to apply to, also count.

Research for lesson 5: the coupon and the refund are a feature interaction, where one feature's
behavior is changed by the presence of another
([Apel and others, 2013](https://www.cs.cmu.edu/~ckaestne/pdf/FOSD13-fi.pdf)). The paper defines the
problem. It doesn't say where to put the rules, so lesson 5 still needs a source for that.

The four-line defence isn't used for placing. Compare it with LOGIC-100 and keep notes
for lesson 6: is the general rule really general, and would the last line change anyone's mind?

Research for lesson 6: [ATAM, 2000](https://www.sei.cmu.edu/library/atam-method-for-architecture-evaluation)
checks a design against quality goals and shows where they trade off (abstract read). In
[Tang and others, 2008](https://www.academia.edu/80926719/Design_Reasoning_Improves_Software_Design_Quality),
20 designers were split in two for a user interface task. Those told to reason step by step scored
9.1 of 12 for usability against 7.1. It isn't an architecture study. The
gain was mostly among people with five years or less, so expect less of it for Zo.

## Check 1: Adding a donation

1. **Part one.** The report now adds up amounts written on orders, so everything that cancels an order has to write one. Other designs: no amount means full refund, or a separate record of refunds, which moves the change elsewhere.
2. **Part two, the circles fit the design drawn.** The checkout page always has to ask. The rest depends:
   - *Donation added as an item:* pricing taxes it and the packing list shows it, unless both are edited. The sales report and points count it too.
   - *Donation added into the total:* something has to add it, most likely pricing. Payment, the packing list, the sales report and points need no edit. Few edits, but "total" now means something else.
   - *Donation kept as its own field:* the record gains a field (its code doesn't change) and payment has to charge total plus donation. Pricing, the packing list and the report stay still, and "total" keeps its meaning.
3. **Part two, the quiet failures.** Donation in the total: the sales report counts donations as sales, and customers earn points on donations. Own field: the report is right, but points are still earned on donations, because the message carries the amount charged. If the donation is added before tax is worked out, it gets taxed as well.
4. **Part two, the choice and the question.** Either choice passes if its cost is named. Fewest edits is not the same as cheapest: the total design moves its cost to whoever reads the report. "Does a donation earn points?" is for the business and the points team. If it doesn't, the message has to say how much was donation, and the two teams have to agree on the format and the order of release.
