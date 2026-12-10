# Grilling the transplanter on the bathtub

<!--
Purpose: Record of the six-critic review of Zo's transplanter notation, bathtub only, and the rule set that came out of it.
Status: draft
Owner: zo
Human id: diagrams-systems-grilling-bathtub
Update trigger: when Zo accepts, rejects or changes any of the revised rules
Last updated: 2026-11-23
-->

On 2026-11-23 Zo asked for the bathtub version of the transplanter to be
grilled "with swarms". Six critics reviewed it independently, each from one
angle: system dynamics, hydraulics, factory logistics, notation and
teaching, Meadows' intent, and edge cases. What follows is their opinion,
not checked fact. Zo accepted the revised rule set the same day ("accept and show me"); DIA-322 draws the bathtub under it.

## What was grilled

- The flows are the pipes (supply pipe, drain pipe). Each has a capacity.
- The faucet and an adjustable drain stopper are transplanters, docked
  where each pipe meets the tub (belt, inserter, chest).
- A transplanter runs from zero up to its pipe's capacity, never more.
- It is where material changes state.
- It is never a free-standing lever; it responds like any component.
- It is fractal: opened up, it is stocks, flows and loops.
- Some sinks and sources connect automatically, with no transplanter.
- Candidate rate rule: the smallest of what the source offers, the
  transplanter's setting, and the pipe's capacity.

## Where the critics agreed

| Finding | Critics | Severity |
| --- | --- | --- |
| "The flow is the pipe" mixes two things. A flow is a rate. A pipe that holds water (full behind a closed faucet, backed up when blocked) is a stock. | 5 of 6 | Fatal to the wording, fixable |
| On the one-faucet bathtub the transplanter is Meadows' valve renamed. One faucet on one pipe gives one number, and her valve already is that number. | 4 of 6 | Fatal for this example as the test case |
| The rate rule has no term for the receiving side. A full tub and a blocked drain both keep "flowing". | 5 of 6 | Fixable |
| "Automatic, no transplanter" is inconsistent. A drain with no stopper behaves exactly like a stopper stuck open. | 5 of 6 | Fixable |
| A setting with nothing feeding it is a dial, which is what Zo ruled out. And "fractal" has no stopping point. | 4 of 6 | Fixable |
| A setting shapes what the stock pushes out (opening times water depth). It is not a separate cap beside it. | 2 of 6 | Fixable |
| "Changes state" is false for water. It only changes place. | 3 of 6 | Fixable |

One critic (Meadows' intent) disputed the premise that Meadows folded the
actor into the valve. On that reading her valve is only a rate, and the
actor lives in the information link from the stock back to the valve.

## What all six said it gets right

It shows which limit is binding right now. Meadows' single valve fuses
several limits into one number: the setting, the pipe's physical ceiling,
what the source can give, and what the receiver can take. The diagram never
says which one is in charge, and the answer moves: half-open faucet
(setting), wide-open faucet on a thin pipe (pipe), nearly empty tub (source),
water at the rim (receiver). Turning the faucet does nothing when the
faucet is not the binding limit. That is a statement about leverage, and
Meadows' drawing cannot make it.

Second gain: material waiting in the pipe becomes visible. Cold water comes
out of the hot tap first, because the pipe's contents have to flush. That is
a delay, and a single valve between a cloud and the tub erases it.

## Where they disagreed

- **Automatic flows.** Three said every junction gets a transplanter and
  "automatic" means its setting is fixed by physics. Two said draw a
  transplanter only where the setting can vary, and give the automatic
  joint its own small mark so it does not look forgotten.
- **Is the bathtub the right example?** Two said keep Meadows' bathtub as
  diagram one and introduce the transplanter on a second example. Two said
  the bathtub works if it has two taps on one supply, or an overflow.

## Revised rule set (accepted by Zo, 2026-11-23)

1. A flow is a rate. A pipe that holds material is a stock in transit, and
   is drawn as one whenever its contents or its delay matter.
2. A transplanter sits where material leaves one stock's count and enters
   another's. It has a setting from closed to fully open.
3. Rate = the smallest of: what the source pushes at that setting, the
   capacity of the path, and what the destination can accept.
4. Capacity belongs to the pipe, or to the transplanter when there is no
   pipe (a bucket). Everything drawing on one pipe shares its capacity by a
   stated rule (first come, or in proportion).
5. Every setting has a drawn cause: an information link from something in
   the diagram, or an explicit mark that the cause is outside the boundary.
6. A flow whose rate depends only on its stock (evaporation, overflow at
   the rim, an open drain) is automatic. Open question: no transplanter and
   a small mark, or a transplanter with a fixed setting.
7. A transplanter may be opened into stocks, flows and loops. Stop where
   more detail stops changing the behaviour.

8. One stock, one unit. A stock counts one thing, and every flow into or
   out of it is in that unit. A transplanter cannot deliver a distinction
   the stock does not keep. (Added by Zo, 2026-11-23.)

9. The transplanter owns the delay (Zo, 2026-11-23; drawn in DIA-323 and
   DIA-324). This narrows what a transplanter is and replaces the earlier
   reading that the faucet is the transplanter.
   - The faucet stays on the flow. Whatever raises or lowers the flow
     points at the faucet, as in Meadows: orders to the factory raise
     deliveries.
   - The transplanter sits where the flow meets the stock. It is what moves
     material from the flow into the stock, so it owns the delay. Without
     it the move would be instant. In most cases a transplanter in a
     diagram signals a delay in the system, and a transplanter can lengthen
     or shorten that delay.
   - The delay is a first-order mark: a kebab of three dots inside the
     transplanter, coloured by the kind of loop it sits in (green
     balancing, red reinforcing). Information links carry no delay marks.
   - The delay is not the thing that asked for the material. Orders are not
     the delivery delay; whatever transplants the cars onto the lot is.
10. Label only what matters (Zo, 2026-11-23). Following Meadows, a system
    is always more complex than its drawing. A diagram names what is
    important to its point and leaves the rest out without apology.

Rules 2 to 5 above were written when the transplanter was also the rate
setter. Where they conflict with rule 9, rule 9 wins. They need a pass with
Zo.

## The bathtub under the accepted rules

[DIA-322](./DIA-322-BathtubRevised.svg), from `gen_bathtub_revised.py`: a
tub tap and a basin tap on one supply pipe (opening one takes from the
other), a stopper on the tub, the overflow at the rim, and an open plughole
on the basin. For rule 6 it uses the open ring and no transplanter on
automatic flows. Zo has not ruled on that choice separately.

The first draft used hot and cold taps into one tub. Zo rejected it: hot
and cold are different flows into temperature, and a tub that counts litres
collapses that dimension. That correction is rule 8.
