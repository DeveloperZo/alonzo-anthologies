"""DIA-310 to DIA-317: the system traps (archetypes)."""
import os
from sd import Diagram, RED, GREEN, BLUE, GRAY, MUTED

OUT = os.path.dirname(os.path.abspath(__file__))


def save(d, name):
    with open(d.path(OUT, name), "w", encoding="utf-8", newline="\n") as f:
        f.write(d.svg())


# ---------------------------------------------------------------- DIA-310
d = Diagram("DIA-310", "Policy resistance",
            "One stock, the state of the system, pulled by three actors. Actor A raises it through an inflow, "
            "actor B lowers it through an outflow on the right, and actor C lowers it through a second outflow "
            "below. Each actor compares the stock with their own goal and acts on the gap, so each runs a "
            "balancing loop, B1, B2 and B3. When one actor pushes the stock toward their goal, the others' "
            "gaps widen and they push back harder.",
            "Policy resistance: actors with different goals each run a balancing loop on the same stock",
            w=900, h=500)
y = 200
d.cloud(80, y)
s = d.stock(450, y, "State of\nthe system")
d.pipe([(102, y), s.l()])
d.pipe([s.r(), (796, y)])
d.cloud(820, y)
d.pipe([s.b(), (450, 418)])
d.cloud(450, 440)
ha = d.valve(220, y, "A's action", side="up", lpos=(220, y + 30, "middle"))
hb = d.valve(680, y, "B's action", side="up", lpos=(680, y + 30, "middle"))
hc = d.valve(450, 330, "C's action", axis="v", side="right", lpos=(432, 334, "end"))
ga = d.aux(310, 75, "A's gap", pos="above")
goala = d.aux(130, 75, "A's goal", pos="above")
gb = d.aux(590, 75, "B's gap", pos="above")
goalb = d.aux(770, 75, "B's goal", pos="above")
gc = d.aux(660, 330, "C's gap", pos="below")
goalc = d.aux(810, 330, "C's goal", pos="below")
d.link(goala, ga, sign="+", pol_side=1)
d.link(s.t(0.25), ga, sag=-15, sign="-", pol_side=1)
d.link(ga, ha, sag=15, sign="+", pol_side=1)
d.link(goalb, gb, sign="-", pol_side=-1)
d.link(s.t(0.75), gb, sag=15, sign="+", pol_side=-1)
d.link(gb, hb, sag=-15, sign="+", pol_side=-1)
d.link(goalc, gc, sign="-", pol_side=-1)
d.link(s.b(0.85), gc, sag=-20, sign="+", pol_side=1)
d.link(gc, hc, sag=-10, sign="+", pol_side=-1)
d.loop(330, 150, "B1")
d.loop(570, 150, "B2", color=BLUE)
d.loop(530, 300, "B3", color=GREEN)
save(d, "PolicyResistance")

# ---------------------------------------------------------------- DIA-311
d = Diagram("DIA-311", "The tragedy of the commons",
            "A commons resource regenerates through an inflow and drains through harvest. Two users each "
            "harvest. Each user's gain encourages more use by that user: reinforcing loops R1 and R2. Harvest "
            "depletes the resource, which lowers the gain per unit of use for everyone: balancing loop B. The "
            "balancing signal is shared and delayed, so it arrives after the commons is already damaged.",
            "The tragedy of the commons: private reinforcing loops outrun a shared, delayed balancing loop",
            w=900, h=580)
y = 110
d.cloud(80, y)
s = d.stock(430, y, "Commons\nresource")
d.pipe([(102, y), s.l()])
d.pipe([s.r(), (776, y)])
d.cloud(800, y)
d.valve(220, y, "regeneration", side="down")
hh = d.valve(650, y, "harvest", side="down")
gpu = d.aux(430, 440, "gain per\nunit of use", pos="below")
ua = d.aux(620, 300, "use by A", pos="left")
ub = d.aux(790, 300, "use by B", pos="right")
ga_ = d.aux(620, 440, "A's gain", pos="below")
gb_ = d.aux(790, 440, "B's gain", pos="below")
d.link(s.b(0.5), gpu, sign="+", pol_side=1, delay=True, delay_t=0.45, pol_t=0.7)
d.link(ua, hh, sag=-10, sign="+", pol_side=1)
d.link(ub, hh, sag=15, sign="+", pol_side=-1)
d.link(gpu, ga_, sign="+", pol_side=1)
d.link(gpu, gb_, sag=-100, sign="+", pol_side=-1, pol_t=0.8)
d.link(ua, ga_, sag=40, sign="+", pol_side=1)
d.link(ga_, ua, sag=40, sign="+", pol_side=1)
d.link(ub, gb_, sag=40, sign="+", pol_side=1)
d.link(gb_, ub, sag=40, sign="+", pol_side=1)
d.loop(620, 370, "R1")
d.loop(790, 370, "R2")
d.loop(520, 260, "B", name="depletion")
d.note(250, 290, "each user sees\ntheir own gain now;\nthe depletion is\nshared, and late", size=11.5, italic=True, anchor="middle")
save(d, "TragedyOfTheCommons")

# ---------------------------------------------------------------- DIA-312
d = Diagram("DIA-312", "Drift to low performance",
            "A box labelled actual performance rises through corrective action and falls through erosion. "
            "Performance is perceived, with a pessimism bias. The gap between desired and perceived "
            "performance drives corrective action: balancing loop B. But desired performance is itself set by "
            "what is perceived, so each disappointment lowers the goal, which shrinks the gap and the "
            "correction: reinforcing loop R, the eroding goal.",
            "Drift to low performance: the goal follows perceived performance down, so the correction weakens",
            w=900, h=500)
y = 110
d.cloud(80, y)
s = d.stock(470, y, "Actual\nperformance")
d.pipe([(102, y), s.l()])
d.pipe([s.r(), (776, y)])
d.cloud(800, y)
ha = d.valve(250, y, "corrective action", side="down")
d.valve(680, y, "erosion", side="down")
per = d.aux(700, 270, "perceived\nperformance", pos="right")
bias = d.aux(700, 420, "pessimism\nbias", pos="below")
gap = d.aux(300, 270, "gap", pos="left")
des = d.aux(470, 400, "desired\nperformance", pos="below")
d.link(s.b(0.75), per, sag=-10, sign="+", pol_side=-1)
d.link(bias, per, sag=0, sign="-", pol_side=1)
d.link(per, gap, sag=20, sign="-", pol_side=1)
d.link(gap, ha, sag=-15, sign="+", pol_side=-1)
d.link(des, gap, sag=-15, sign="+", pol_side=-1)
d.link(per, des, sag=-25, sign="+", pol_side=-1, label="goal follows perception", label_off=(20, 44))
d.loop(390, 185, "B", name="correction", name_pos="right")
d.loop(460, 318, "R", name="eroding goal", name_pos="below")
save(d, "DriftToLowPerformance")

# ---------------------------------------------------------------- DIA-313
d = Diagram("DIA-313", "Escalation",
            "Two stocks side by side: A's strength and B's strength, each fed from above by an inflow. Each "
            "side compares its own strength with the other's and builds to close the gap: balancing loops B1 "
            "and B2. Because each side's goal is set by the other side's strength, the two balancing loops "
            "join into one reinforcing loop R: A builds, B's gap grows, B builds, A's gap grows.",
            "Escalation: two balancing loops, each aimed at the other's level, make one reinforcing loop",
            w=900, h=460)
ys = 330
sa = d.stock(250, ys, "A's strength")
sb = d.stock(650, ys, "B's strength")
d.cloud(250, 50)
d.cloud(650, 50)
d.pipe([(250, 72), sa.t()])
d.pipe([(650, 72), sb.t()])
ha = d.valve(250, 170, "A builds", axis="v", side="right", lpos=(232, 174, "end"))
hb = d.valve(650, 170, "B builds", axis="v", side="left", lpos=(668, 174, "start"))
gpa = d.aux(380, 120, "A's gap", pos="above")
gpb = d.aux(520, 120, "B's gap", pos="above")
d.link(gpa, ha, sag=10, sign="+", pol_side=1)
d.link(gpb, hb, sag=-10, sign="+", pol_side=-1)
d.link(sa.t(0.6), gpa, sag=-20, sign="-", pol_side=-1, pol_t=0.6)
d.link(sb.t(0.4), gpb, sag=20, sign="-", pol_side=1, pol_t=0.6)
d.link(sb.t(0.05), gpa, sag=0, sign="+", pol_side=1, pol_t=0.25, color=RED)
d.link(sa.t(0.95), gpb, sag=0, sign="+", pol_side=-1, pol_t=0.25, color=RED)
d.loop(292, 245, "B1")
d.loop(608, 245, "B2")
d.loop(450, 300, "R", name="escalation")
save(d, "Escalation")

# ---------------------------------------------------------------- DIA-314
d = Diagram("DIA-314", "Success to the successful",
            "Two stocks, A's resources above and B's resources below, each fed through an inflow. Between them "
            "an auxiliary, allocation to A rather than B, rises with A's resources and falls with B's. Allocation "
            "raises A's inflow and lowers B's. Both loops through the allocation are reinforcing, R1 and R2: "
            "the more A has, the more it gets, and the less B gets.",
            "Success to the successful: whoever is ahead wins the next allocation, so the gap widens",
            w=900, h=500)
ya, yb = 110, 380
d.cloud(80, ya)
d.cloud(80, yb)
sa = d.stock(640, ya, "A's resources")
sb = d.stock(640, yb, "B's resources")
d.pipe([(102, ya), sa.l()])
d.pipe([(102, yb), sb.l()])
ha = d.valve(260, ya, "resources to A", side="down")
hb = d.valve(260, yb, "resources to B", side="up", lpos=(260, yb + 30, "middle"))
al = d.aux(300, 245, "allocation to A\nrather than B", pos="left")
d.link(sa.b(0.3), al, sag=-15, sign="+", pol_side=-1)
d.link(sb.t(0.3), al, sag=15, sign="-", pol_side=1)
d.link(al, ha, sag=-10, sign="+", pol_side=-1)
d.link(al, hb, sag=10, sign="-", pol_side=1)
d.loop(380, 168, "R1", name="A pulls ahead", name_pos="above")
d.loop(380, 322, "R2", name="B falls behind")
save(d, "SuccessToTheSuccessful")

# ---------------------------------------------------------------- DIA-315
d = Diagram("DIA-315", "Shifting the burden to the intervenor",
            "Two stocks. Above, a problem symptom builds through problems arising and drains through problems "
            "resolved. Below, the system's own capacity to solve problems grows through capacity building and "
            "shrinks through erosion. An outside intervention resolves problems quickly: balancing loop B1. "
            "The system's own capacity also resolves problems, but building it takes time: balancing loop B2, "
            "with a delay. The intervention also erodes the system's own capacity, so the system needs more "
            "intervention: reinforcing loop R, addiction.",
            "Shifting the burden: the quick fix works, and erodes the capacity that would make it unnecessary",
            w=900, h=580)
yt, yb = 110, 440
d.cloud(80, yt)
sp = d.stock(450, yt, "Problem\nsymptom")
d.pipe([(102, yt), sp.l()])
d.pipe([sp.r(), (776, yt)])
d.cloud(800, yt)
d.valve(230, yt, "problems arising", side="up", lpos=(230, yt + 30, "middle"))
hr = d.valve(680, yt, "problems resolved", side="down", lpos=(680, yt - 20, "middle"))
d.cloud(80, yb)
sc = d.stock(450, yb, "System's own\ncapacity")
d.pipe([(102, yb), sc.l()])
d.pipe([sc.r(), (776, yb)])
d.cloud(800, yb)
hbld = d.valve(230, yb, "capacity building", side="up", lpos=(230, yb + 30, "middle"))
her = d.valve(680, yb, "erosion", side="up", lpos=(680, yb + 30, "middle"))
iv = d.aux(780, 270, "outside\nintervention", pos="right")
d.link(sp.b(0.9), iv, sag=-40, sign="+", pol_side=1)
d.link(iv, hr, sag=10, sign="+", pol_side=1)
d.link(iv, her, sag=-10, sign="+", pol_side=-1)
d.link(sc.t(0.75), hr, sag=-15, sign="+", pol_side=1, pol_t=0.35)
d.link(sp.b(0.1), hbld, sag=30, sign="+", pol_side=1, delay=True, delay_t=0.5, pol_t=0.25,
       label="slow", label_off=(-30, 6))
d.loop(735, 185, "B1", name="quick fix", name_pos="right")
d.loop(470, 290, "B2", name="fundamental\nsolution")
d.loop(690, 320, "R", name="addiction")
save(d, "ShiftingTheBurden")

# ---------------------------------------------------------------- DIA-316
d = Diagram("DIA-316", "Rule beating",
            "Two stocks. Above, the real condition the rule exists to improve, fed by genuine improvement. "
            "Below, reported compliance, fed by box-ticking. The gap between the rule's target and reported "
            "compliance drives both flows. Box-ticking is cheap and fast, so balancing loop B1 closes the gap. "
            "Genuine improvement is slow and costly (dashed), and the measure does not see the real condition, "
            "so balancing loop B2 is broken: the link from real condition to reported compliance is cut.",
            "Rule beating: the gap closes through the cheap path, and the real condition never reaches the measure",
            w=900, h=520)
yt, yb = 110, 390
d.cloud(80, yt)
d.cloud(80, yb)
sr = d.stock(560, yt, "Real condition", "what the rule is for")
sm = d.stock(560, yb, "Reported\ncompliance")
d.pipe([(102, yt), sr.l()])
d.pipe([(102, yb), sm.l()])
hg = d.valve(260, yt, "genuine improvement", side="down")
hx = d.valve(260, yb, "box-ticking", side="up", lpos=(260, yb + 30, "middle"))
tgt = d.aux(110, 250, "rule's target", pos="below")
gap = d.aux(320, 250, "gap to target", pos="right")
d.link(tgt, gap, sign="+", pol_side=1)
d.link(gap, hg, sag=10, sign="+", pol_side=-1, dashed=True, label="slow, costly", label_off=(-52, 0))
d.link(gap, hx, sag=-10, sign="+", pol_side=1, label="cheap, fast", label_off=(-50, 0))
d.link(sm.t(0.2), gap, sag=15, sign="-", pol_side=-1, pol_t=0.3)
d.link(sr.b(0.75), sm.t(0.75), sag=0, color=GRAY, broken="the measure doesn't see it", port=True)
d.loop(370, 350, "B1")
d.loop(440, 190, "B2", color=GRAY)
save(d, "RuleBeating")

# ---------------------------------------------------------------- DIA-317
d = Diagram("DIA-317", "Seeking the wrong goal",
            "Two stocks. Above, real welfare, the thing actually wanted, fed by real improvement. Below, an "
            "indicator such as GNP, fed by measured output. The goal is set on the indicator, so the gap "
            "between goal and indicator drives measured output: balancing loop B, which works. Measured output "
            "has side effects that lower real improvement. A dashed grey link shows the loop that should "
            "exist and does not: real welfare never enters the goal.",
            "Seeking the wrong goal: a working balancing loop, aimed at the indicator instead of the outcome",
            w=900, h=520)
yt, yb = 110, 390
d.cloud(80, yt)
d.cloud(80, yb)
sr = d.stock(560, yt, "Real welfare", "what is actually wanted")
sm = d.stock(560, yb, "Indicator", "what is measured, e.g. GNP")
d.pipe([(102, yt), sr.l()])
d.pipe([(102, yb), sm.l()])
hr = d.valve(260, yt, "real improvement", side="down")
hm = d.valve(260, yb, "measured output", side="up", lpos=(260, yb + 30, "middle"))
goal = d.aux(110, 250, "goal set on\nthe indicator", pos="below")
gap = d.aux(320, 250, "gap", pos="right")
d.link(goal, gap, sign="+", pol_side=1)
d.link(gap, hm, sag=-10, sign="+", pol_side=1)
d.link(sm.t(0.2), gap, sag=15, sign="-", pol_side=-1, pol_t=0.3)
d.link(hm, hr, sag=45, sign="-", pol_side=1, pol_t=0.75, color=RED, label="side effects", label_off=(-48, -40))
d.link(sr.b(0.6), gap, sag=-10, color=GRAY, dashed=True, port=True,
       label="missing: welfare never sets the goal", label_off=(120, -22))
d.loop(380, 345, "B", name="hits the number")
save(d, "SeekingTheWrongGoal")
