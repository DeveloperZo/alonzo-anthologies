import os
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), "verify_gate.py")
s = open(P, encoding="utf-8").read()
R = [
('for fn in ("F1-busy", "F3-limesalt-online", "F4-cinnamonsugar"):\n    h = open', 'for fn in ("F1-busy", "F4-cinnamonsugar"):\n    h = open'),
('for fn in ("F3-limesalt-online", "F4-cinnamonsugar"): chk(fn + " marked illustrative"', 'for fn in ("F4-cinnamonsugar",): chk(fn + " marked illustrative"'),
('''for fn in ("F1-busy", "F3-limesalt-online", "F4-cinnamonsugar"):
    h = open(os.path.join(FR, fn + ".html"), encoding="utf-8").read(); chk(fn + " no direct chip", "Direct calls" not in h)
    rr = sorted(meter["recent"], key=lambda r: iso(r["ts"])); t1 = iso(rr[0]["ts"]); win = max(30, min(300, TN - t1))
    rate = sum(r["completion"] for r in rr if iso(r["ts"]) > t1 and TN - win <= iso(r["ts"])) / win; chk(fn + " tok/s", f">{rate:.0f} tok/s<" in h, f"{rate:.0f}")''',
'''for fn in ("F1-busy", "F4-cinnamonsugar"):
    h = open(os.path.join(FR, fn + ".html"), encoding="utf-8").read(); chk(fn + " no direct chip", "Direct calls" not in h)
    # independent overlap-weighted rate: integrate each request's output over [start, end] clipped to the window
    rr = meter["recent"]; a = min(iso(r["ts"]) for r in rr); tot = 0.0
    for r in rr:
        e = iso(r["ts"]); b = e - r["secs"]; tot += r["completion"] * max(0, min(e, TN) - max(b, a)) / r["secs"]
    rate = tot / (TN - a); chk(fn + " tok/s", f">{rate:.0f} tok/s<" in h, f"{rate:.0f}")
    chk(fn + " tok/s within 4-slot ceiling", rate <= 4 * max(r["completion"] / r["secs"] for r in rr), f"{rate:.0f} <= {4*max(r['completion']/r['secs'] for r in rr):.0f}")'''),
('print(json.dumps(res', '''# F3 is a real moment: limesalt online 14:25:41-14:27:20 local per board svc:laptop events
st = json.load(open(r"F:\\Programming\\williams-home-library\\board\\status.json", encoding="utf-8"))
t326 = dt.datetime.combine(DAY, dt.time(14, 26)).astimezone().timestamp()
ev = [e for e in st["alerts"]["recent"] if e["id"] == "svc:laptop" and e["event"] == "cleared"]
online = any(iso(e["at"]) <= t326 and not any(iso(x["at"]) > iso(e["at"]) and iso(x["at"]) <= t326 for x in st["alerts"]["recent"] if x["id"] == "svc:laptop" and x["event"] == "raised") for e in ev)
h3 = open(os.path.join(FR, "F3-limesalt-online.html"), encoding="utf-8").read()
chk("F3 limesalt online at 14:26 per board", online and "offline since" not in h3 and "ILLUSTRATIVE" not in h3)
first_cc = None
for f in glob.glob(f"{HOME}/.claude/projects/**/*.jsonl", recursive=True):
    if os.path.getmtime(f) < T0: continue
    for l in open(f, encoding="utf-8", errors="ignore"):
        if '"usage"' in l and '"timestamp"' in l:
            try: o = json.loads(l)
            except Exception: continue
            m = o.get("message") or {}
            if m.get("usage") and m.get("model") and not m["model"].startswith("<") and iso(o["timestamp"]) >= T0:
                first_cc = min(first_cc or 9e12, iso(o["timestamp"]))
for fn, T in (("F2-quiet", dt.datetime.combine(DAY, dt.time(16, 45)).astimezone().timestamp()), ("F3-limesalt-online", t326)):
    h = open(os.path.join(FR, fn + ".html"), encoding="utf-8").read()
    chk(fn + " no frontier card before first model seen", (first_cc is None or first_cc > T) == ("frontier model" not in h))
    chk(fn + " no moving dots when quiet", 'class="dot"' not in h)
print(json.dumps(res'''),
]
R = [R[2], R[0], R[1], R[3]]
for a, b in R:
    assert a in s, a[:60]; s = s.replace(a, b)
open(P, "w", encoding="utf-8").write(s); print("patched")
