"""The transplanter pressure test for DIA-300 to DIA-317.

Zo's model (2026-11-23): belt, inserter, chest. A flow is a belt that carries
material; a transplanter is the inserter at the end of the belt that moves
material from the belt into the stock (inflow), or from the stock onto a belt
(outflow), or from one stock straight into another. Some sinks and sources
connect to flows directly, with no transplanter.

The test for each flow: is the transfer at the stock's door a different thing
from the flow on the belt? It is when the two rates can differ (material
waits on the belt, or the stock is drained faster than the belt clears), or
when the transplanter holds something of its own.

swap: valve label (first line) -> transplanter name, or (name, end, label_side)
where end is "end" (docks at the stock the belt delivers into) or "start"
(docks at the stock the belt leaves). Without end, the end away from a cloud.
grade: "yes", "collapses" (the door and the belt are the same rate), "no"
(every flow is automatic).
Run the generators with SD_TRANSPLANT=1 to draw the versions in transplanted/.
"""

PLAN = {
    "DIA-300": {
        "swap": {"inflow": ("Faucet", "end"), "outflow": ("Stopper", "start")},
        "grade": "yes",
        "verdict": "Zo's version, with an adjustable stopper. The flows are the pipes, each with a capacity. The "
                   "faucet and the stopper are transplanters at the tub, and each sets what actually moves, "
                   "anywhere from zero up to its pipe's capacity. Meadows' valve folds those two limits into one "
                   "number. Split apart, you can see what a closed faucet leaves behind (a full supply pipe) and "
                   "what a wide-open drain runs into (the pipe's own limit).",
    },
    "DIA-301": {
        "swap": {},
        "grade": "no",
        "verdict": "Cooling is physics: heat leaves on its own and nothing sits at the door. No transplanter. This "
                   "is the control case, and the notation passes by leaving it unchanged.",
    },
    "DIA-302": {
        "swap": {"interest added": "Bank"},
        "grade": "collapses",
        "verdict": "The bank docks at the account and credits interest. What the bank sends and what lands in the "
                   "account are the same amount with no waiting, so the door adds nothing. The interesting part, "
                   "the bank's own earnings, is upstream on the belt.",
    },
    "DIA-303": {
        "swap": {},
        "grade": "no",
        "verdict": "Births and deaths come from the population itself. There is no belt and no door, so nothing to "
                   "add. Unchanged, which is correct.",
    },
    "DIA-304": {
        "swap": {"heat from": "Vents"},
        "grade": "collapses",
        "verdict": "Vents at the room's door deliver what the ducts carry, at the same rate, so it collapses. The "
                   "real transplanter is upstream and outside this drawing: a burner taking fuel from a tank (stock "
                   "to belt), where fuel in and heat out are different materials.",
    },
    "DIA-305": {
        "swap": {"deliveries": "Unloading", "sales": "Buyers"},
        "grade": "yes",
        "verdict": "The clearest win. Cars in transit sit on the belt, so the delivery delay is no longer a mark: it "
                   "is what the belt is holding. Unloading at the lot can fall behind deliveries when the lot is "
                   "full, and buyers at the other door take cars at their own rate. Arrival, intake and sale are "
                   "three separate rates.",
    },
    "DIA-306": {
        "swap": {"extraction": "Mines"},
        "grade": "yes",
        "verdict": "The mines dock at the resource and take from it onto a belt to market (stock to belt). What "
                   "the mines can lift is set by capital, not by the ore on the belt, so the door and the belt "
                   "are different rates. It also shows Capital and Mines as one component drawn twice.",
    },
    "DIA-307": {
        "swap": {"harvest": "Fishing fleet"},
        "grade": "yes",
        "verdict": "The fleet docks at the fish stock; regeneration stays automatic. The diagram now says which "
                   "door anyone can work and which flow nobody controls.",
    },
    "DIA-310": {
        "swap": {"A's action": "Actor A", "B's action": "Actor B", "C's action": ("Actor C", None, "right")},
        "grade": "yes",
        "verdict": "Each actor is a transplanter at its own door of the same stock: A puts in, B and C take out. "
                   "Every door responds to its own gap, so none is a free lever, which is Zo's constraint.",
    },
    "DIA-311": {
        "swap": {"harvest": "Harvesters"},
        "grade": "yes",
        "verdict": "Meaningful, and it points at a fix: the commons should have one transplanter per user, several "
                   "doors on one stock, each taking for itself. One shared door, as drawn, hides the trap.",
    },
    "DIA-312": {
        "swap": {"corrective action": "Improvement\nteam"},
        "grade": "yes",
        "verdict": "Improvements arrive on the belt and the team absorbs them at the door. When the team cannot keep "
                   "up, fixes pile up unadopted on the belt: a second way to drift that Meadows' single valve hides.",
    },
    "DIA-313": {
        "swap": {"A builds": ("A's forces", None, "left"), "B builds": ("B's forces", None, "right")},
        "grade": "collapses",
        "verdict": "Arms delivered and arms fielded move at the same rate, so the doors collapse. The escalation "
                   "lives in the information links, each side watching the other, not in how arms arrive.",
    },
    "DIA-314": {
        "swap": {"resources to A": "A's intake", "resources to B": "B's intake"},
        "grade": "yes",
        "verdict": "Points at a redraw. The trap is one belt of resources with two transplanters along it, one per "
                   "stock. Whichever is first on the belt, or faster, takes more, and the one downstream starves. "
                   "That is success to the successful, stated by the layout itself. Drawn here on two belts, "
                   "it does not show yet.",
    },
    "DIA-315": {
        "swap": {"problems resolved": "Intervenor"},
        "grade": "yes",
        "verdict": "The intervenor docks at the symptom and takes problems off it. How fast it takes is set by its "
                   "own capacity, not by the symptom, and that capacity is what the trap grows (see DIA-321).",
    },
    "DIA-316": {
        "swap": {"genuine improvement": "Real fixes", "box-ticking": "Paperwork"},
        "grade": "yes",
        "verdict": "Same shape as DIA-314: the firm's effort is one belt, and two transplanters compete for it, one "
                   "for real fixes and one for paperwork. The cheaper one takes the effort first. Wants the "
                   "one-belt redraw.",
    },
    "DIA-317": {
        "swap": {"real improvement": "Producers", "measured output": "Producers"},
        "grade": "yes",
        "verdict": "Also one belt, two doors: producers' effort goes either to real welfare or to the indicator, "
                   "and the goal decides which door takes it. Weaker than DIA-316, because the side-effect link "
                   "already tells most of the story.",
    },
}
