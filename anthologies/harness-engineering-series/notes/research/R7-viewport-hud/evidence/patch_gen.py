import os
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), "gen_frames.py")
s = open(P, encoding="utf-8").read()
R = [
# overlap-weighted live rate
('''    t_first = min(iso(r["ts"]) for r in meter["recent"]); span = T_NOW - t_first; win = max(30.0, min(W, span))
    for r in meter["recent"]:
        # the earliest request only marks the window start; its output was made before it, so it is left out
        if T_NOW - win <= iso(r["ts"]) and iso(r["ts"]) > t_first: rates[r["caller"]] = rates.get(r["caller"], 0) + (r.get("completion") or 0) / win''',
'''    # window = the span the meter's recent list covers. Each request's output is spread evenly over its own run time
    # (end = ts, start = ts - secs) and only the part inside the window is counted, so long requests that began earlier do not inflate the rate.
    t_first = min(iso(r["ts"]) for r in meter["recent"]); w0, w1 = t_first, T_NOW; win = w1 - w0
    for r in meter["recent"]:
        e = iso(r["ts"]); b = e - max(r.get("secs") or 0, 0.001)
        ov = max(0.0, min(e, w1) - max(b, w0)) / (e - b)
        rates[r["caller"]] = rates.get(r["caller"], 0) + (r.get("completion") or 0) * ov / win'''),
('m["rate_note"] = f"rate = output tokens of the meter\'s last {len(meter[\'recent\'])} requests over their {win:.0f} s span, first request excluded"',
 'm["rate_note"] = f"rate = output of the meter\'s last {len(meter[\'recent\'])} requests, each spread over its run time, counted inside the {win:.0f} s they span"'),
# past: since = first record of the day
('m["source"] = "history file requests-%s.jsonl" % DAY; m["since"] = "00:00"',
 'm["source"] = "history file requests-%s.jsonl" % DAY; m["since"] = hm(min(r["t"] for r in req if r.get("caller") not in (None, "direct")))'),
# dots only for a real flow
('n = 0 if rate <= 0 else int(min(16, max(1, round(rate / 22))))', 'n = 0 if rate < 5 else int(min(16, max(1, round(rate / 22))))'),
# no frontier card before a model is seen
('fm_name, cc_t = (max(m["frontier_by_model"].items(), key=lambda kv: kv[1]) if m["frontier_by_model"] else ("claude-opus-5-5", 0))',
 'fm_name, cc_t = (max(m["frontier_by_model"].items(), key=lambda kv: kv[1]) if m["frontier_by_model"] else (None, 0))'),
('>relay to habanero</text>', '>home model on habanero</text>'),
('"first request seen", tag="x")); s.append(f\'<text x="92" y="{y+76}" font-size="16" fill="{MUT}">its consumers appear here</text>\')',
 '"online", tag="x")); s.append(f\'<text x="92" y="{y+76}" font-size="16" fill="{MUT}">no requests yet: chips appear with its first request</text>\')'),
('hc, fc = 285, 640', 'hc, fc = 285, 600'),
('Ribbon width: one scale for all frames.', 'Ribbon width grows with the square root of tokens, same scale in every frame.'),
]
for a, b in R:
    assert a in s, a[:60]; s = s.replace(a, b)
# frontier card: only when a model is known; move up 40 px
i = s.index("    s.append(f'<rect x=\"1000\" y=\"560\""); j = s.index("not measured yet</text>')", i) + len("not measured yet</text>')")
card = s[i:j].replace('y="560"', 'y="520"').replace('y="604"', 'y="564"').replace('y="628"', 'y="588"').replace('y="670"', 'y="630"').replace('y="704"', 'y="664"')
card = "    if fm_name:\n    " + card.replace("\n", "\n    ")
s = s[:i] + card + s[j:]
s = s.replace('if tk > 0: s.append(ribbon(300, cy, 1000, ty, width(tk), col, rate))', 'if tk > 0 and (col == BLUE or fm_name): s.append(ribbon(300, cy, 1000, ty, width(tk), col, rate))')
s = s.replace('for nm, tk, cy, col, rate, ty in rows: s.append(chip(90, cy, nm, tk, col))', 'for nm, tk, cy, col, rate, ty in rows: s.append(chip(90, cy, nm, tk, col))')
# F3 becomes a real frame: limesalt online 14:25:41-14:27:20 local
s = s.replace('''       "F3_limesalt_online_ILLUSTRATIVE": frame("F3-limesalt-online", dict(live), limesalt="online", note="limesalt shown online. It was online for parts of today, but nothing reports its requests yet."),''',
'''       "F3_limesalt_online": frame("F3-limesalt-online", metrics_past(dt.datetime.combine(DAY, dt.time(14, 26)).astimezone().timestamp()), limesalt="online"),''')
s = s.replace('else: s.append(panel(y, 92, "limesalt", True, "online", tag="x"))', 'else: s.append(panel(y, 92, "limesalt", True, "online"))')
open(P, "w", encoding="utf-8").write(s); print("patched")
