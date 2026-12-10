# Systems reference diagrams

<!--
Purpose: Home for the DIA-3xx stock-and-flow set: the structures and traps from Meadows' "Thinking in Systems", drawn fresh.
Status: draft
Owner: zo
Human id: diagrams-systems-readme
Update trigger: when a diagram is added, the notation changes, or the set is adopted by a piece of writing
Last updated: 2026-11-23
-->

A reference set of stock-and-flow diagrams covering the main structures in
Donella Meadows' *Thinking in Systems*. They are original drawings in
conventional notation, not tracings of the book's figures. They exist to be
reused by the AI governance series and the kitchen SDLC article, and as the
baseline for Zo's own changes to the notation.

This folder keeps its own numbers: `DIA-300` to `DIA-399`. That block is
used nowhere else in the repo (`DIA-0xx` and `DIA-2xx` are the AI governance
series, `DIA-1xx` is taken both here and in the home library series).

## How they are made

Every SVG is generated. Do not hand-edit an SVG; change the generator and
rerun it.

- `sd.py` holds every primitive (stock, pipe, valve, cloud, auxiliary,
  link, polarity, delay mark, loop badge, broken link). A notation change
  goes here and lands on the whole set.
- `gen_core.py` writes DIA-300 to DIA-307.
- `gen_traps.py` writes DIA-310 to DIA-317.

```powershell
python gen_core.py; python gen_traps.py
```

## Status

Baseline only. The notation is expected to change once Zo's improvements
are in, so the `.md` spec siblings required by
[`_META/Definitions/Diagram.md`](../../../_META/Definitions/Diagram.md) are
not written yet. Each SVG already carries its title, a prose `desc` and the
caption inside the artwork.

## Zo's notation change: the transplanter (in progress)

Zo's proposal, 2026-11-23. The model is a factory belt, an inserter and a
chest. A flow is the belt: it carries material. A **transplanter** is the
inserter at the end of a flow, right before a stock. It moves material from
the belt into the stock (inflow), from the stock onto a belt (outflow), or
straight from one stock into another. Some sinks and sources connect to
flows directly, with no transplanter. The notation is fractal: a
transplanter opens up into stocks, flows and loops of its own.

Capacity rule (Zo, on the bathtub with an adjustable stopper): the flows
are the pipes to and from the tub, and each has a capacity. The faucet and
the drain stopper are both transplanters. Neither can move more than its
pipe carries, and both can go to zero.

The bathtub version was reviewed by six critics on 2026-11-23. Their
findings and the revised rule set, which Zo accepted the same day, are in
[GRILLING-2026-11-23-Bathtub.md](./GRILLING-2026-11-23-Bathtub.md). The
revised rules supersede the earlier wording above wherever they differ (a
pipe that holds material is a stock; the flow is the rate through it).
DIA-322 (`gen_bathtub_revised.py`) is the bathtub drawn under them.

A transplanter is never placed in the middle of a pipe in place of a valve.
An earlier draft did that and Zo corrected it.

Constraint from Zo: Meadows kept the actor inside the valve on purpose, so
that nobody reads it as a fixed point they can set from outside. A
transplanter is a component that responds like any stock, flow or loop,
never a free-standing lever.

The pressure test asks whether decoupling the flow from how it arrives at
the stock means anything: is the transfer at the stock's door a different
thing from the flow on the belt? Running the generators with
`SD_TRANSPLANT=1` redraws every diagram with transplanters docked at the
stock, into `transplanted/` as `DIA-3xxT`. `transplants.py` lists the docks
and the verdict for each. DIA-320 and DIA-321 (`gen_transplanter.py`) draw
two cases three ways. The glyph and docking are `Diagram.transplanter` and
`Diagram.dock` in `sd.py`.

## Index

| ID | Diagram |
| --- | --- |
| DIA-300 | [The bathtub: one stock, one inflow, one outflow](./DIA-300-Bathtub.svg) |
| DIA-301 | [A balancing loop: the cooling cup of coffee](./DIA-301-BalancingLoop.svg) |
| DIA-302 | [A reinforcing loop: interest on savings](./DIA-302-ReinforcingLoop.svg) |
| DIA-303 | [Two loops on one stock: population](./DIA-303-Population.svg) |
| DIA-304 | [Two balancing loops pulling one stock: the thermostat](./DIA-304-Thermostat.svg) |
| DIA-305 | [Delays in a balancing loop: the car dealership](./DIA-305-DealershipDelays.svg) |
| DIA-306 | [Capital against a nonrenewable resource](./DIA-306-Nonrenewable.svg) |
| DIA-307 | [Capital against a renewable resource](./DIA-307-Renewable.svg) |
| DIA-310 | [Policy resistance](./DIA-310-PolicyResistance.svg) |
| DIA-311 | [The tragedy of the commons](./DIA-311-TragedyOfTheCommons.svg) |
| DIA-312 | [Drift to low performance](./DIA-312-DriftToLowPerformance.svg) |
| DIA-313 | [Escalation](./DIA-313-Escalation.svg) |
| DIA-314 | [Success to the successful](./DIA-314-SuccessToTheSuccessful.svg) |
| DIA-315 | [Shifting the burden to the intervenor](./DIA-315-ShiftingTheBurden.svg) |
| DIA-316 | [Rule beating](./DIA-316-RuleBeating.svg) |
| DIA-317 | [Seeking the wrong goal](./DIA-317-SeekingTheWrongGoal.svg) |
| DIA-320 | [Transplanter test: the dealership's deliveries](./DIA-320-TransplanterDealership.svg) |
| DIA-321 | [Transplanter test: shifting the burden](./DIA-321-TransplanterIntervenor.svg) |
| DIA-322 | [The bathtub under the revised rules](./DIA-322-BathtubRevised.svg) |
| DIA-323 | [The bathtub: Meadows beside Zo](./DIA-323-CompareBathtub.svg) |
| DIA-324 | [The car dealership: Meadows beside Zo](./DIA-324-CompareDealership.svg) |

## Changelog

- 2026-11-23: Added DIA-323 and DIA-324 (`gen_compare.py`): Meadows beside Zo's notation with the same concepts. Zo asked that the comparison add nothing to the model and only mark where his notation asks for more description; the amber numbered markers do that.
- 2026-11-23: Added the transplanter work: DIA-320 to DIA-322, `transplanted/`, and the bathtub grilling.
- 2026-11-23: Created with the baseline set, DIA-300 to DIA-317.
