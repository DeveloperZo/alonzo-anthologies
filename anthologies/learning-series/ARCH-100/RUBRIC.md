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

## Board 1: The ticket office

1. **The report is circled**, and the arrow says why: it takes "cancelled" to mean "paid back in full". Forgetting it gives wrong totals and no error.
2. **Events is dealt with.** Either it changes because the report now needs an amount from it, or it stays still and the board shows how the report would know (for example, no amount means full refund, or a separate list of refunds).
3. **The rest stays still.** Holds and the payment company don't change. The ticket record gains a fact. Storage saves whatever it's given, so its code doesn't.

Worth extra notice: the board asks about tickets cancelled before the release, which lesson 1 covers. With stored records they'd need an amount filled in, or a default.

## Board 2: Changing a price

1. **The arithmetic.** Once a month: 72 hours against 230 (120 to build, 104 upkeep, 6 for changes). The lines never cross: upkeep is 2 hours a week and the saving is about 1.3. Twice a week: 624 against 276. They cross after about 13 weeks (120 / (12 - 3)).
2. **Left-out costs with a payer and a time.** For example: one bad price or one outage now reaches all three locations; a location forgotten in a manual release; waiting days for a price; work put off while the service is built.
3. **The choice depends on a forecast**: how often prices really change, and how sure anyone is of that. A flat "shared service is better" is missing.

## Board 3: Cutting up the kitchen

1. **The first cut is marked fairly.** A: Read only, if it turns the app's format into the same layout. B: all three. C: Print only. Marking the first cut bad for everything is the trap.
2. **The second cut hides a decision.** Something owns how orders are kept and offers operations to the rest. B then stays inside it, and A and C stay as cheap as before.
3. **The price is named.** An interface to agree on, extra calls, or a sort that can no longer reach into the list. If the interface gives away the layout, or that the list is in memory, this cut hasn't hidden B.

## Board 4: Two pieces of code that match

1. **Pair one is one rule.** The amount shown has to be the amount charged. Merging is one way. Calculating it once and passing it along is as good.
2. **Pair two is two rules.** The page says the offers have different owners. Asking first also passes, if the question is whether both follow one agreed threshold. Merged, a change to one offer silently moves the other.
3. **Pair three needs a question**, such as "if the website closes earlier, must the kitchen?" Either answer is fine with a reason. The general test: if one changes, must the other change for the business to stay right?

## Board 5: Where the rules live

1. **One place works out the price** when the order is placed, so the new coupon rule touches that place (and its tests). Any style passes: a function, an object or a service.
2. **What was paid is written down for each dish.** The refund reads it and doesn't work the price out again under today's rules.
3. **The undecided part is noticed.** A $10 coupon comes off the order, so somebody has to say how it's shared among the dishes before "what was paid for that dish" means anything. Orders that are all half-price starters, or coupons with little left to apply to, also count.

The four-line defence isn't used for placing. Compare it with LOGIC-100 and keep notes
for lesson 6: is the general rule really general, and would the last line change anyone's mind?

## Check 1: Adding a tip

1. **Part one.** The report now adds up amounts written on tickets, so everything that cancels a ticket has to write one. Other designs: no amount means full refund, or a separate record of refunds, which moves the change elsewhere.
2. **Part two, the circles fit the design drawn.** The order screen always has to ask, and the kitchen screen always stays still. The rest depends:
   - *Tip added into the total:* something has to add it, most likely pricing. Payment, the record's readers and points need no edit. Few edits, but "total" now means something else.
   - *Tip kept as its own field:* the record gains a field and payment has to charge total plus tip. Pricing and the report stay still, and "total" keeps its meaning.
3. **Part two, the quiet failures.** Tip in the total: the sales report counts tips as sales, and customers earn points on tips. Own field: the report is right, but points are still earned on tips, because the message carries the amount charged. If the tip is added before tax is worked out, it gets taxed as well.
4. **Part two, the choice and the question.** Either choice passes if its cost is named. Fewest edits is not the same as cheapest: the total design moves its cost to whoever reads the report. "Does a tip earn points?" is for the business and the points team. If it doesn't, the message has to say how much was tip, and the two teams have to agree on the format and the order of release.
