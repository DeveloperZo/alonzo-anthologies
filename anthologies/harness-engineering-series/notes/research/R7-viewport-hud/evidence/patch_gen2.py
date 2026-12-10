import os
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), "gen_frames.py")
s = open(P, encoding="utf-8").read()
R = [
('m["since"] = hm(min(r["t"] for r in req if r.get("caller") not in (None, "direct")))',
 'ts0 = [r["t"] for r in req if r.get("caller") not in (None, "direct") and r["t"] <= T]; m["since"] = hm(min(ts0)) if ts0 else None'),
('if m["home_tokens"] + cc_t == 0: head = "Quiet. Nothing has run yet today."', 'if m["home_tokens"] + cc_t == 0: head = "Quiet. No tokens counted yet today."'),
('As of {m["asof"]}; tokens counted since {m["since"]}.', 'As of {m["asof"]}; {("tokens counted since " + m["since"]) if m["since"] else "no tokens recorded yet today"}.'),
]
for a, b in R:
    assert a in s, a[:60]; s = s.replace(a, b)
open(P, "w", encoding="utf-8").write(s); print("patched")
