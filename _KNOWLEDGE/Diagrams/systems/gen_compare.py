"""DIA-323 and DIA-324: Meadows beside Zo's notation, same concepts, nothing added.

Each diagram draws one example twice with exactly the same stocks, flows and
links. Zo's reading (2026-11-23):

- The faucet stays on the flow. Whatever raises or lowers the flow (orders
  to the factory, a hand on the tap) points at the faucet, as in Meadows.
- The transplanter sits where the flow meets the stock and owns the delay.
  Without it, material would pass from flow to stock instantly. A transplanter
  can lengthen or shorten that delay.
- The delay is a first-order mark: a kebab of three dots inside the
  transplanter, coloured by the kind of loop it sits in (green balancing, red
  reinforcing). It is no longer a mark on an information link.
- Not everything is labelled. A system is always more complex than its
  drawing, so only what matters to the point is named.
"""
import os
from sd import Diagram, MUTED, GREEN, RED, INK

OUT = os.path.dirname(os.path.abspath(__file__))


def save(d, name):
    with open(d.path(OUT, name), "w", encoding="utf-8", newline="\n") as f:
        f.write(d.svg())


TOP = "MEADOWS"
BOT = "ZO: THE SAME CONCEPTS. THE FAUCET SETS THE FLOW, THE TRANSPLANTER OWNS THE DELAY"


def legend(d, y, lines):
    """Kebab key and reading notes under the two rows."""
    d.transplanter(46, y, "", w=44, h=26, kebab=GREEN)
    d.note(80, y + 4, "delay owned by the transplanter, in a balancing loop", size=12.5, color=INK)
    d.transplanter(46, y + 34, "", w=44, h=26, kebab=RED)
    d.note(80, y + 38, "delay owned by the transplanter, in a reinforcing loop", size=12.5, color=INK)
    for i, ln in enumerate(lines):
        d.note(24, y + 78 + i * 19, ln, size=12.5)


# ---------------------------------------------------------------- DIA-323
d = Diagram("DIA-323", "The bathtub: Meadows beside Zo",
            "The bathtub drawn twice with the same concepts: one stock of water in the tub, an inflow and an "
            "outflow, each with a faucet-style valve, and a cloud at each end. In the top row, Meadows' "
            "notation, water passes from the inflow into the tub with nothing between. In the bottom row, Zo's "
            "notation, the valves are unchanged and a transplanter sits where the inflow meets the tub. Inside "
            "it is a kebab of three green dots: the delay between water leaving the plant and water reaching "
            "the tub, owned by the transplanter. A key explains that green dots mark a delay in a balancing "
            "loop and red dots a delay in a reinforcing loop.",
            "The bathtub in both notations: the faucet sets the flow, the transplanter owns the delay",
            w=940, h=585)
y = 110
d.row_label(24, 44, TOP)
d.cloud(80, y)
s = d.stock(470, y, "Water in the tub")
d.pipe([(102, y), s.l()])
d.pipe([s.r(), (836, y)])
d.cloud(860, y)
d.valve(250, y, "inflow", side="up", lpos=(250, y + 34, "middle"))
d.valve(690, y, "outflow", side="up", lpos=(690, y + 34, "middle"))

y = 290
d.row_label(24, 224, BOT)
d.cloud(80, y)
s = d.stock(470, y, "Water in the tub")
supply = d.pipe([(102, y), s.l()])
d.pipe([s.r(), (836, y)])
d.cloud(860, y)
d.valve(250, y, "inflow", side="up", lpos=(250, y + 34, "middle"))
d.valve(690, y, "outflow", side="up", lpos=(690, y + 34, "middle"))
d.dock(supply, "end", "", kebab=GREEN)

legend(d, 392, [
    "The faucet still sets how much flows. The transplanter is what turns water in the pipe into water in the tub,",
    "and that takes time: water from the plant has to travel. A transplanter can lengthen or shorten that delay.",
    "Only what matters is drawn. The outflow has a transplanter too; it is left out because its delay is not the point.",
])
save(d, "CompareBathtub")

# ---------------------------------------------------------------- DIA-324
d = Diagram("DIA-324", "The car dealership: Meadows beside Zo",
            "The car dealership drawn twice with the same concepts: a stock of cars on the lot, deliveries in, "
            "sales out, orders to the factory acting on deliveries, a delivery delay, and customer demand "
            "acting on sales. In the top row, Meadows' notation, the delay is two bars on the link from orders "
            "to the deliveries valve. In the bottom row, Zo's notation, the orders link is plain and still "
            "points at the deliveries valve, because orders raise the flow. The delay has moved to a "
            "transplanter where deliveries meet the lot, shown as a kebab of three green dots: whatever moves "
            "cars from the flow onto the lot owns the delay.",
            "The dealership in both notations: orders raise the flow, the transplanter owns the delay",
            w=940, h=710)


def dealership(y, zo):
    d.cloud(80, y)
    s = d.stock(470, y, "Cars on the lot")
    inflow = d.pipe([(102, y), s.l()])
    d.pipe([s.r(), (836, y)])
    d.cloud(860, y)
    orders = d.aux(150, y + 100, "orders to\nthe factory", pos="below")
    demand = d.aux(790, y + 100, "customer\ndemand", pos="below")
    hd = d.valve(250, y, "deliveries", side="down")
    hs = d.valve(690, y, "sales", side="down")
    d.link(demand, hs, sag=15, sign="+", pol_side=1)
    if not zo:
        d.link(orders, hd, sag=-15, sign="+", pol_side=-1, pol_t=0.25, delay=True, delay_t=0.6,
               label="delivery delay", label_off=(58, 14))
    else:
        d.link(orders, hd, sag=-15, sign="+", pol_side=-1, pol_t=0.4)
        t = d.dock(inflow, "end", "", kebab=GREEN)
        d.note(t.x + 16, y - 24, "delivery delay", size=11.5, italic=True, anchor="end", color=MUTED)


d.row_label(24, 44, TOP)
dealership(110, zo=False)
d.row_label(24, 284, BOT)
dealership(350, zo=True)

legend(d, 540, [
    "Orders still raise the flow, so they point at the faucet. But the delay is not the orders.",
    "It belongs to whatever moves cars from the flow onto the lot. Without it they would arrive the instant they were ordered.",
    "Green, because this delay sits in the dealer's balancing loop (restocking the lot). Not everything is labelled, on purpose.",
])
save(d, "CompareDealership")
