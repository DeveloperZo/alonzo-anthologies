"""DIA-300 to DIA-307: the basic structures (stocks, flows, loops, delays, resources)."""
import os
from sd import Diagram, RED, GREEN, BLUE, MUTED

OUT = os.path.dirname(os.path.abspath(__file__))


def save(d, name):
    with open(d.path(OUT, name), "w", encoding="utf-8", newline="\n") as f:
        f.write(d.svg())


# ---------------------------------------------------------------- DIA-300
d = Diagram("DIA-300", "One stock, one inflow, one outflow",
            "A bathtub. A cloud on the left feeds a pipe through a valve labelled inflow into a box labelled "
            "water in the tub. A second pipe leaves the box through a valve labelled outflow and ends in a cloud "
            "on the right. Notes below say the stock rises while inflow exceeds outflow, falls while outflow "
            "exceeds inflow, and holds steady when the two are equal.",
            "The bathtub: a stock changes only through its flows", w=860, h=330)
y = 120
d.cloud(90, y)
s = d.stock(430, y, "Water in the tub", "stock")
d.pipe([(112, y), s.l()])
d.pipe([s.r(), (746, y)])
d.cloud(770, y)
if d.transplant:
    # Zo's version: the flows are the pipes; the faucet and an adjustable
    # stopper are transplanters at the tub, each between 0 and the pipe's capacity.
    d.valve(250, y, "inflow\n(supply pipe)", side="up", lpos=(250, y + 34, "middle"))
    d.valve(610, y, "outflow\n(drain pipe)", side="up", lpos=(610, y + 34, "middle"))
    d.note(24, 228, "Each pipe has a capacity: the most it can carry.\n"
                    "Each transplanter sets what actually moves:\n"
                    "0 ≤ faucet ≤ supply pipe,  0 ≤ stopper ≤ drain pipe", size=12.5)
    d.note(470, 228, "Fully open, a transplanter is limited by its pipe.\n"
                     "Closed, it stops the flow while the pipe stays full\n"
                     "(supply) or empty (drain).", size=12.5, italic=True)
else:
    d.valve(250, y, "inflow\n(the tap)", side="up", lpos=(250, y + 34, "middle"))
    d.valve(610, y, "outflow\n(the drain)", side="up", lpos=(610, y + 34, "middle"))
    d.note(24 + 0, 228, "inflow > outflow: the stock rises\n"
                        "inflow < outflow: the stock falls\n"
                        "inflow = outflow: dynamic equilibrium, the level holds", size=12.5)
    d.note(470, 228, "Clouds mark where the model stops looking:\n"
                     "the water's source and destination are outside\n"
                     "the system being studied.", size=12.5, italic=True)
save(d, "Bathtub")

# ---------------------------------------------------------------- DIA-301
d = Diagram("DIA-301", "A balancing loop: the cooling cup of coffee",
            "A box labelled coffee temperature drains through a valve labelled cooling into a cloud. Below, "
            "an auxiliary labelled discrepancy is pushed up by coffee temperature and down by room temperature. "
            "The discrepancy raises the cooling rate. A balancing loop badge B sits in the middle: the hotter "
            "the coffee relative to the room, the faster it cools, until it reaches room temperature.",
            "A balancing loop pulls a stock toward a goal: here, the coffee toward room temperature",
            w=860, h=380)
y = 110
s = d.stock(300, y, "Coffee\ntemperature")
d.pipe([s.r(), (686, y)])
d.cloud(710, y)
h = d.valve(540, y, "cooling", side="down")
disc = d.aux(420, 260, "discrepancy\n(coffee minus room)")
room = d.aux(660, 260, "room temperature", pos="below")
d.link(s.b(0.6), disc, sag=40, sign="+", pol_side=-1)
d.link(room, disc, sag=0, sign="-", pol_side=-1)
d.link(disc, h, sag=-30, sign="+", pol_side=-1)
d.loop(440, 175, "B", name="cooling")
save(d, "BalancingLoop")

# ---------------------------------------------------------------- DIA-302
d = Diagram("DIA-302", "A reinforcing loop: interest on savings",
            "A cloud feeds a pipe through a valve labelled interest added into a box labelled money in the "
            "account. A link runs from the stock back to the valve, and another from an auxiliary labelled "
            "interest rate. A reinforcing loop badge R sits inside the loop: the more money, the more interest, "
            "the more money.",
            "A reinforcing loop feeds a stock in proportion to itself, so it grows (or collapses) exponentially",
            w=860, h=380)
y = 110
d.cloud(110, y)
s = d.stock(520, y, "Money in\nthe account")
d.pipe([(132, y), s.l()])
h = d.valve(290, y, "interest added", side="down")
rate = d.aux(170, 270, "interest rate", pos="below")
d.link(s.b(0.4), h, sag=60, sign="+", pol_side=1)
d.link(rate, h, sag=-20, sign="+", pol_side=1)
d.loop(410, 215, "R", name="compounding", name_pos="right")
save(d, "ReinforcingLoop")

# ---------------------------------------------------------------- DIA-303
d = Diagram("DIA-303", "Two loops on one stock: population",
            "A box labelled population with an inflow, births, on the left and an outflow, deaths, on the "
            "right. Births depend on population and on a fertility auxiliary, forming a reinforcing loop R. "
            "Deaths depend on population and on a mortality auxiliary, forming a balancing loop B. Which loop "
            "dominates decides whether the population grows, shrinks or holds.",
            "Competing loops on one stock: whichever loop is stronger sets the behaviour",
            w=900, h=380)
y = 110
d.cloud(90, y)
s = d.stock(450, y, "Population")
d.pipe([(112, y), s.l()])
d.pipe([s.r(), (786, y)])
d.cloud(810, y)
hb = d.valve(250, y, "births", side="down")
hd = d.valve(650, y, "deaths", side="down")
fert = d.aux(150, 260, "fertility", pos="below")
mort = d.aux(750, 260, "mortality", pos="below")
d.link(s.b(0.3), hb, sag=50, sign="+", pol_side=1)
d.link(s.b(0.7), hd, sag=-50, sign="+", pol_side=-1)
d.link(fert, hb, sag=-15, sign="+", pol_side=1)
d.link(mort, hd, sag=15, sign="+", pol_side=-1)
d.loop(330, 230, "R", name="more births")
d.loop(570, 230, "B", name="more deaths")
save(d, "Population")

# ---------------------------------------------------------------- DIA-304
d = Diagram("DIA-304", "Two balancing loops pulling one stock: the thermostat",
            "A box labelled room temperature fills through a valve labelled heat from the furnace and drains "
            "through a valve labelled heat leaking outside. On the left, the thermostat setting and the room "
            "temperature set a discrepancy that drives the furnace: balancing loop B1. On the right, the room "
            "and outside temperatures set a discrepancy that drives the leak: balancing loop B2. The room "
            "settles a little below the setting because the leak never stops.",
            "Two balancing loops with different goals: the room settles where the furnace and the leak meet",
            w=900, h=400)
y = 110
d.cloud(90, y)
s = d.stock(450, y, "Room\ntemperature")
d.pipe([(112, y), s.l()])
d.pipe([s.r(), (786, y)])
d.cloud(810, y)
hf = d.valve(240, y, "heat from\nthe furnace", side="down", lpos=(240, y - 34, "middle"))
hl = d.valve(660, y, "heat leaking\noutside", side="down", lpos=(660, y - 34, "middle"))
d1 = d.aux(320, 270, "discrepancy\n(setting minus room)")
d2 = d.aux(580, 270, "discrepancy\n(room minus outside)")
setp = d.aux(130, 270, "thermostat\nsetting")
out = d.aux(770, 270, "outside\ntemperature")
d.link(setp, d1, sign="+", pol_side=1)
d.link(out, d2, sign="-", pol_side=-1)
d.link(s.b(0.25), d1, sag=20, sign="-", pol_side=-1)
d.link(s.b(0.75), d2, sag=-20, sign="+", pol_side=1)
d.link(d1, hf, sag=-25, sign="+", pol_side=1)
d.link(d2, hl, sag=25, sign="+", pol_side=-1)
d.loop(332, 205, "B1", name="furnace", name_pos="above")
d.loop(568, 205, "B2", name="leak", color=BLUE, name_pos="above")
save(d, "Thermostat")

# ---------------------------------------------------------------- DIA-305
d = Diagram("DIA-305", "Delays in a balancing loop: the car dealership",
            "A box labelled inventory of cars fills through deliveries and drains through sales. Customer "
            "demand drives sales. Sales are perceived after a perception delay; perceived sales set the "
            "desired inventory; the discrepancy between desired and actual inventory drives orders to the "
            "factory after a response delay; orders arrive as deliveries after a delivery delay. Each delay "
            "is drawn as two short bars across its link. The loop is balancing, but with three delays it "
            "overshoots and oscillates.",
            "Delays in a balancing loop: perception, response and delivery delays turn correction into oscillation",
            w=900, h=470)
y = 110
d.cloud(80, y)
s = d.stock(450, y, "Inventory\nof cars")
d.pipe([(102, y), s.l()])
d.pipe([s.r(), (796, y)])
d.cloud(820, y)
hdel = d.valve(220, y, "deliveries", side="down")
hs = d.valve(680, y, "sales", side="down")
dem = d.aux(800, 240, "customer\ndemand")
per = d.aux(640, 300, "perceived sales", pos="below")
des = d.aux(470, 340, "desired inventory", pos="below")
disc = d.aux(340, 270, "discrepancy", pos="below")
orders = d.aux(170, 300, "orders to\nthe factory")
d.link(dem, hs, sag=-20, sign="+", pol_side=1)
d.link(hs, per, sag=15, sign="+", pol_side=-1, delay=True, delay_t=0.55, pol_t=0.3,
       label="perception delay", label_off=(-58, 0))
d.link(per, des, sag=-10, sign="+", pol_side=1)
d.link(des, disc, sag=-15, sign="+", pol_side=1)
d.link(s.b(0.35), disc, sag=15, sign="-", pol_side=1)
d.link(disc, orders, sag=-10, sign="+", pol_side=1, delay=True, delay_t=0.6, pol_t=0.3,
       label="response delay", label_off=(0, 26))
d.link(orders, hdel, sag=15, sign="+", pol_side=-1, delay=True, delay_t=0.55, pol_t=0.25,
       label="delivery delay", label_off=(-52, 0))
d.loop(300, 190, "B", name="restock")
save(d, "DealershipDelays")


# ---------------------------------------------------------------- DIA-306 / DIA-307
def capital_and_resource(d, renewable):
    """Shared layout: capital above, resource below, extraction flowing left."""
    yc, yr = 100, 390
    d.cloud(80, yc)
    cap = d.stock(400, yc, "Capital")
    d.pipe([(102, yc), cap.l()])
    d.pipe([cap.r(), (776, yc)])
    d.cloud(800, yc)
    hi = d.valve(200, yc, "investment", side="down")
    hdep = d.valve(640, yc, "depreciation", side="down")
    d.link(cap.b(0.85), hdep, sag=-25, sign="+", pol_side=-1)
    res = d.stock(600, yr, "Resource" if renewable else "Resource\nin the ground",
                  "renewable, e.g. fish" if renewable else "nonrenewable")
    d.pipe([res.l(), (122, yr)])
    d.cloud(100, yr)
    word = "harvest" if renewable else "extraction"
    hx = d.valve(330, yr, word, side="up", lpos=(330, yr + 30, "middle"), dirn="left")
    profit = d.aux(230, 250, "profit", pos="left")
    price = d.aux(110, 330, "price", pos="below")
    yld = d.aux(470, 265, "yield per unit\nof capital", pos="above")
    d.link(cap.b(0.3), hx, sag=-20, sign="+", pol_side=-1)
    d.link(hx, profit, sag=-15, sign="+", pol_side=1)
    d.link(price, profit, sign="+", pol_side=1)
    d.link(profit, hi, sag=-10, sign="+", pol_side=-1)
    d.link(res.t(0.3), yld, sag=15, sign="+", pol_side=1)
    d.link(yld, hx, sag=20, sign="+", pol_side=1, pol_t=0.3)
    return res


d = Diagram("DIA-306", "Capital against a nonrenewable resource",
            "Two stocks. Above, capital grows through investment and shrinks through depreciation. Below, "
            "a resource in the ground has no inflow and drains through extraction. Capital drives extraction; "
            "extraction drives profit, profit drives investment, investment grows capital: reinforcing loop R. "
            "Extraction depletes the resource, which lowers the yield per unit of capital, which slows "
            "extraction: balancing loop B. Price raises profit.",
            "Capital against a nonrenewable resource: growth in capital speeds the depletion that ends it",
            w=900, h=520)
capital_and_resource(d, renewable=False)
d.loop(300, 190, "R", name="reinvest")
d.loop(430, 340, "B", name="depletion", name_pos="right")
save(d, "Nonrenewable")

d = Diagram("DIA-307", "Capital against a renewable resource",
            "The same capital stock as DIA-306, now harvesting a renewable resource such as a fish population. "
            "The resource has an inflow, regeneration, which grows with the resource itself (reinforcing loop "
            "R2) and is held back by crowding as the resource nears its carrying capacity (balancing loop B2). "
            "Harvest lowers the resource and so the yield per unit of capital (balancing loop B1), and profit "
            "from harvest drives investment (reinforcing loop R1).",
            "A renewable resource: harvest is safe only while it stays below what regeneration can replace",
            w=900, h=680)
res = capital_and_resource(d, renewable=True)
yr = 390
d.pipe([(838, yr), res.r()])
d.cloud(860, yr)
hr = d.valve(790, yr, "regeneration", side="down", lpos=(790, yr - 20, "middle"), dirn="left")
crowd = d.aux(850, 580, "crowding", pos="below")
cc = d.aux(620, 580, "carrying\ncapacity", pos="below")
d.link(res.b(0.8), hr, sag=-90, sign="+", pol_side=1, pol_t=0.8)
d.link(res.b(0.4), crowd, sag=50, sign="+", pol_side=1, pol_t=0.3)
d.link(crowd, hr, sag=-10, sign="-", pol_side=-1, pol_t=0.4)
d.link(cc, crowd, sign="-", pol_side=1)
d.loop(300, 190, "R1", name="reinvest")
d.loop(430, 340, "B1", name="depletion", name_pos="right")
d.loop(727, 442, "R2", name="regrowth", name_pos="left")
d.loop(765, 520, "B2", name="crowding", color=BLUE, name_pos="left")
save(d, "Renewable")
