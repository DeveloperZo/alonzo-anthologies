"""DIA-322: the bathtub under the revised transplanter rules (accepted by Zo, 2026-11-23).

Rules shown: a pipe that holds water is a stock in transit; a transplanter sits
where water leaves one stock's count and enters another's; taps on one pipe
share its capacity; every setting has a drawn cause; automatic flows carry an
open ring and no transplanter.

One stock, one unit (Zo, 2026-11-23): every stock here counts litres of water,
so every flow is litres. An earlier draft used hot and cold taps into one tub.
Hot and cold differ only in heat, and a stock of litres cannot keep that, so
the distinction collapsed at the tub. Temperature would need its own stock
with its own flows. The two taps are now the tub tap and the basin tap: same
water, one shared pipe, two stocks.
"""
import os
from sd import Diagram, MUTED

OUT = os.path.dirname(os.path.abspath(__file__))

d = Diagram("DIA-322", "The bathtub under the revised rules",
            "A bathroom with one supply pipe feeding two stocks. Mains water enters a stock labelled water in "
            "the supply pipe through an automatic joint marked with an open ring. Two flows leave that stock, "
            "each ending in a transplanter: the tub tap, docked at a stock of water in the tub, and the basin "
            "tap, docked at a stock of water in the basin. The two taps share what the pipe can carry. The tub "
            "drains through a transplanter labelled stopper and spills through an automatic overflow at the "
            "rim. The basin drains through an open plughole, an automatic flow with an open ring and no "
            "transplanter. A bather's gap between the level wanted and the level seen sets the tub tap and "
            "the stopper; someone washing their hands sets the basin tap. A panel lists the four limits that "
            "can bind. Every stock and every flow is measured in litres of water.",
            "The bathtub with transplanters: two taps share one pipe, and the diagram shows which limit binds",
            w=940, h=680)

yt, yb = 170, 350          # tub row, basin row

# supply: mains -> pipe (a stock in transit)
d.cloud(60, 260)
sup = d.stock(230, 260, "Water in the\nsupply pipe", "stock in transit", w=150, h=260)
d.pipe([(82, 260), sup.l()])
d.auto(*sup.l())
d.note(118, 244, "mains", size=13, italic=True, anchor="middle", color=MUTED)

# the two stocks, both litres of water
tub = d.stock(640, yt, "Water in\nthe tub", w=150, h=100)
basin = d.stock(640, yb, "Water in\nthe basin", w=150, h=80)

# two flows from the one pipe, each ending in a tap docked at its stock
to_tub = d.pipe([(sup.cx + sup.w / 2, yt), tub.l()])
to_basin = d.pipe([(sup.cx + sup.w / 2, yb), basin.l()])
tub_tap = d.dock(to_tub, "end", "Tub tap", label_side="above")
basin_tap = d.dock(to_basin, "end", "Basin tap", label_side="above")

# tub out: stopper (a transplanter), then the drain pipe; overflow is automatic
drain = d.pipe([tub.r(), (846, yt)])
d.cloud(870, yt)
stopper = d.dock(drain, "start", "Stopper", label_side="above")
d.note(800, yt + 26, "drain pipe", size=13, italic=True, anchor="middle", color=MUTED)
d.pipe([tub.t(0.5), (640, 62)])
d.cloud(640, 40)
d.auto(*tub.t(0.5))
d.note(662, 92, "overflow at the rim\n(automatic)", size=11.5, italic=True)

# basin out: an open plughole, automatic
d.pipe([basin.r(), (846, yb)])
d.cloud(870, yb)
d.auto(*basin.r())
d.note(790, yb + 26, "open plughole\n(automatic)", size=11.5, italic=True, anchor="middle")

# the cause of every setting
want = d.aux(345, 258, "level\nwanted", pos="below")
gap = d.aux(450, 258, "gap the\nbather sees", pos="below")
d.link(want, gap, sign="+", pol_side=1)
d.link(tub.b(0.12), gap, sag=10, sign="-", pol_side=-1, pol_t=0.45)
d.link(gap, tub_tap, sag=-12, sign="+", pol_side=1)
d.link(gap, stopper, sag=-135, sign="-", pol_side=-1, pol_t=0.55)
hands = d.aux(450, 440, "hands to wash", pos="below")
d.link(hands, basin_tap, sag=-15, sign="+", pol_side=-1)

d.note(sup.cx, 412, "the taps share the pipe:\ntub + basin ≤ what it carries", size=11.5, italic=True,
       anchor="middle")

# which limit binds
x0, y0 = 24, 540
d.note(x0, y0, "WHICH LIMIT BINDS ON THE TUB?   (every stock and flow here is litres of water)", size=11.5,
       weight=700, color=MUTED)
rows = [("Tub tap part open", "the tap: turn it and the flow changes"),
        ("Both taps wide open", "the supply pipe: opening the basin tap takes from the tub"),
        ("Tub nearly empty, stopper out", "the water itself: the drain slows whatever the stopper does"),
        ("Water at the rim", "the tub: the overflow takes the rest, and the tap no longer raises the level")]
for i, (when, what) in enumerate(rows):
    d.note(x0, y0 + 20 + i * 17, when, size=12, weight=700, color="#2B2B3A")
    d.note(x0 + 215, y0 + 20 + i * 17, what, size=12)

with open(d.path(OUT, "BathtubRevised"), "w", encoding="utf-8", newline="\n") as f:
    f.write(d.svg())
