"""DIA-320 and DIA-321: testing the transplanter against Meadows' notation.

Each diagram draws one situation three ways: Meadows' valve, the collapsed
transplanter, and the transplanter opened up as a stock between two flows.
"""
import os
from sd import Diagram, MUTED

OUT = os.path.dirname(os.path.abspath(__file__))


def save(d, name):
    with open(d.path(OUT, name), "w", encoding="utf-8", newline="\n") as f:
        f.write(d.svg())


# ---------------------------------------------------------------- DIA-320
d = Diagram("DIA-320", "Transplanter test: the dealership's deliveries",
            "The car dealership's deliveries drawn three ways. First, Meadows' notation: a cloud feeds a valve "
            "labelled deliveries into the inventory stock, and orders to the factory reach the valve through a "
            "link with a delay mark. Second, the valve is replaced by a transplanter labelled factory, a rounded "
            "capsule with two chevrons; orders link to the factory and there is no delay mark. Third, the factory "
            "is opened up inside a dashed outline: a production flow fills a stock of cars in the pipeline, and a "
            "deliveries flow drains it into inventory. The delay has become a stock between two flows.",
            "Transplanter test: the delivery delay as a mark, as a component, and as a stock between two flows",
            w=900, h=720)

# 1. Meadows
y = 100
d.row_label(24, 44, "1. MEADOWS: A VALVE WITH A DELAY MARK")
d.cloud(80, y)
inv = d.stock(650, y, "Inventory\nof cars", h=56)
d.pipe([(102, y), inv.l()])
hv = d.valve(340, y, "deliveries", side="down")
orders = d.aux(180, 190, "orders to\nthe factory", pos="below")
d.link(orders, hv, sag=-15, sign="+", pol_side=-1, pol_t=0.3, delay=True, delay_t=0.6,
       label="delivery delay", label_off=(62, 18))

# 2. Transplanter at the lot's door
y = 320
d.row_label(24, 264, "2. TRANSPLANTER AT THE DOOR: BELT, INSERTER, CHEST")
d.cloud(80, y)
inv = d.stock(650, y, "Inventory\nof cars", h=56)
belt = d.pipe([(102, y), inv.l()])
hs = d.valve(200, y, "shipments", side="down")
unl = d.dock(belt, "end", "Unloading")
d.note(340, y + 36, "cars in transit ride the belt", size=11.5, italic=True, anchor="middle")
orders = d.aux(120, 410, "orders to\nthe factory", pos="below")
d.link(orders, hs, sag=-10, sign="+", pol_side=-1)
lot = d.aux(470, 410, "space on the lot", pos="below")
d.link(lot, unl, sag=-15, sign="+", pol_side=-1)
d.link(inv.b(0.3), lot, sag=-20, sign="-", pol_side=1)
d.note(745, y - 8, "arrival and intake\nare separate rates:\na full lot backs up\nthe belt", size=11.5, italic=True)

# 3. Opened up
y = 540
d.row_label(24, 484, "3. THE BELT OPENED: CARS IN TRANSIT ARE A STOCK")
d.boundary(190, 498, 345, 128, "THE BELT")
d.cloud(80, y)
pipe_s = d.stock(370, y, "Cars in\nthe pipeline", w=130, h=52)
inv = d.stock(660, y, "Inventory\nof cars", h=56)
d.pipe([(102, y), pipe_s.l()])
d.pipe([pipe_s.r(), inv.l()])
hp = d.valve(245, y, "production", side="down", lpos=(245, y - 18, "middle"))
hd = d.valve(490, y, "deliveries", side="down", lpos=(490, y - 18, "middle"))
orders = d.aux(110, 625, "orders to\nthe factory", pos="below")
d.link(orders, hp, sag=-10, sign="+", pol_side=-1)
d.link(pipe_s.b(0.7), hd, sag=15, sign="+", pol_side=1)
d.note(760, y - 8, "the delay is a stock:\ncars ordered but\nnot yet arrived", size=11.5, italic=True)
save(d, "TransplanterDealership")

# ---------------------------------------------------------------- DIA-321
d = Diagram("DIA-321", "Transplanter test: shifting the burden",
            "The outside intervention from shifting the burden drawn three ways. First, Meadows' notation: the "
            "problem symptom drains through a valve labelled problems resolved, and an auxiliary labelled outside "
            "intervention, driven by the symptom, sets that valve. Second, the valve is replaced by a transplanter "
            "labelled intervenor, driven by the symptom. Third, the intervenor is opened up inside a dashed "
            "outline: problems are referred into a stock of cases with the intervenor and handled out of it, at a "
            "rate set by the intervenor's capacity. The capacity is a different kind of thing from the problems "
            "being moved.",
            "Transplanter test: the intervenor as a number, as a component, and opened into its own stock",
            w=900, h=730)

# 1. Meadows
y = 100
d.row_label(24, 44, "1. MEADOWS: AN AUXILIARY SETTING A VALVE")
sp = d.stock(250, y, "Problem\nsymptom", h=56)
d.pipe([sp.r(), (776, y)])
d.cloud(800, y)
hv = d.valve(540, y, "problems resolved", side="down", lpos=(540, y - 18, "middle"))
iv = d.aux(420, 190, "outside\nintervention", pos="below")
d.link(sp.b(0.8), iv, sag=25, sign="+", pol_side=1)
d.link(iv, hv, sag=15, sign="+", pol_side=-1)

# 2. Transplanter at the symptom's door
y = 320
d.row_label(24, 264, "2. TRANSPLANTER AT THE DOOR: THE INTERVENOR TAKES PROBLEMS OFF THE STOCK")
sp = d.stock(250, y, "Problem\nsymptom", h=56)
belt = d.pipe([sp.r(), (776, y)])
d.cloud(800, y)
ivt = d.dock(belt, "start", "Intervenor")
d.note(560, y - 22, "problems handled", size=13, italic=True, anchor="middle", color=MUTED)
d.link(sp.b(0.8), ivt, sag=-30, sign="+", pol_side=-1)

# 3. Opened up
y = 540
d.row_label(24, 484, "3. THE INTERVENOR OPENED: ITS OWN CASES AND CAPACITY")
d.boundary(360, 498, 360, 170, "INTERVENOR")
sp = d.stock(230, y, "Problem\nsymptom", h=56)
cases = d.stock(545, y, "Cases with\nthe intervenor", w=130, h=52)
d.pipe([sp.r(), cases.l()])
d.pipe([cases.r(), (796, y)])
d.cloud(820, y)
hr = d.valve(410, y, "referred", side="down", lpos=(410, y - 18, "middle"))
hh = d.valve(670, y, "handled", side="down", lpos=(670, y - 18, "middle"))
cap = d.aux(600, 630, "intervenor's capacity", pos="right")
d.link(sp.b(0.8), hr, sag=-30, sign="+", pol_side=-1)
d.link(cases.b(0.8), hh, sag=10, sign="+", pol_side=-1)
d.link(cap, hh, sag=15, sign="+", pol_side=-1)
save(d, "TransplanterIntervenor")
