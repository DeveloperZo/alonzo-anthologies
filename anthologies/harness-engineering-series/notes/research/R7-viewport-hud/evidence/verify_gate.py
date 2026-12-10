"""Deterministic gate. Recomputes each frame's numbers from raw files with code separate from gen_frames.py,
then checks the numbers appear in the frame HTML. Exit 0 only if every check passes."""
import json, re, os, sys, struct, glob, datetime as dt, subprocess
HOME = os.path.expanduser("~"); EV = os.path.dirname(os.path.abspath(__file__)); FR = os.path.join(EV, "..", "frames")
DAY = dt.datetime.now().astimezone().date(); T0 = dt.datetime.combine(DAY, dt.time(0, 0)).astimezone().timestamp()
def iso(s): return dt.datetime.fromisoformat(s.replace("Z", "+00:00")).timestamp()
def fm(n): return f"{n/1e6:.2f} M" if n >= 1e6 else (f"{n/1e3:.0f} k" if n >= 1e3 else f"{n:.0f}")
res = []
def chk(name, ok, detail=""): res.append({"check": name, "ok": bool(ok), "detail": detail})
meter = json.load(open(os.path.join(EV, "meter-snapshot.json"))); TN = iso(meter["now"])
fac = [json.loads(l) for l in open(r"F:\Programming\williams-home-library\Factory\pipelines\runs\usage.jsonl", encoding="utf-8") if l.strip()]
chk("factory ids unique", len({f["id"] for f in fac}) == len(fac), f"{len(fac)} rows")
def items(T): return sum(1 for f in fac if T0 <= f["t1"] <= T and f["check"] is True)
by = {}
for k, v in meter["by_caller_today"].items():
    if not k.startswith("direct"): by[k] = v["prompt"] + v["completion"]
SINCE = dt.datetime.fromtimestamp(iso(meter["counting_server_since"])).strftime("%H:%M")
home = sum(by.values()); it = items(TN); val = it / (home / 1e6)
cc = 0; seen = set()
for f in glob.glob(f"{HOME}/.claude/projects/**/*.jsonl", recursive=True):
    if os.path.getmtime(f) < T0: continue
    for l in open(f, encoding="utf-8", errors="ignore"):
        if '"usage"' not in l: continue
        try: o = json.loads(l)
        except Exception: continue
        m = o.get("message") or {}; u = m.get("usage")
        if not u or not o.get("timestamp") or not m.get("model") or m["model"].startswith("<"): continue
        k = (m.get("id"), o.get("requestId"))
        if k[0] and k in seen: continue
        seen.add(k)
        if T0 <= iso(o["timestamp"]) <= TN: cc += (u.get("input_tokens") or 0) + (u.get("cache_creation_input_tokens") or 0) + (u.get("output_tokens") or 0)
for fn in ("F1-busy", "F4-cinnamonsugar"):
    h = open(os.path.join(FR, fn + ".html"), encoding="utf-8").read()
    for label, want in (("items", f">{it}<"), ("value", f">{val:.0f}<"), ("home tokens", f">{fm(home)}<"), ("factory chip", f">{fm(by['factory'])} tokens<"),
                        ("studio chip", f">{fm(by['studio'])} tokens<"), ("frontier", f">{fm(cc)}<"),
                        ("headline", f">{it} items done since {SINCE}, {val:.0f} per million home tokens.<")):
        chk(f"{fn} {label}", want in h, want)
    nums = re.findall(r">(\d+)<", h)
    chk(f"{fn} no stray item count", all(n == str(it) or int(n) != it + 0 and abs(int(n) - it) > 30 or n == f"{val:.0f}" for n in nums if 400 < int(n) < 2000), str(nums))
# quiet frame from the history file
T = dt.datetime.combine(DAY, dt.time(16, 45)).astimezone().timestamp(); q = 0
for l in open(f"{HOME}/.studio/history/requests-{DAY}.jsonl", encoding="utf-8"):
    try: r = json.loads(l)
    except Exception: continue
    t = r.get("t1") or r.get("mts")
    if r.get("caller") in (None, "direct"): continue
    if t and t <= T: q += (r.get("prompt") or 0) + (r.get("gen") or 0)
h2 = open(os.path.join(FR, "F2-quiet.html"), encoding="utf-8").read()
chk("F2 tokens", f">{fm(q)}<" in h2, fm(q)); chk("F2 items 0", items(T) == 0 and ">0<" in h2)
for fn in ("F1-busy", "F2-quiet", "F3-limesalt-online", "F4-cinnamonsugar"):
    b = open(os.path.join(FR, fn + ".png"), "rb").read(); chk(fn + " png 1440x900", struct.unpack(">II", b[16:24]) == (1440, 900))
for fn in ("F4-cinnamonsugar",): chk(fn + " marked illustrative", "ILLUSTRATIVE" in open(os.path.join(FR, fn + ".html"), encoding="utf-8").read())
for fn in ("F1-busy", "F4-cinnamonsugar"):
    h = open(os.path.join(FR, fn + ".html"), encoding="utf-8").read(); chk(fn + " no direct chip", "Direct calls" not in h)
    # independent overlap-weighted rate: integrate each request's output over [start, end] clipped to the window
    rr = meter["recent"]; a = min(iso(r["ts"]) for r in rr); tot = 0.0
    for r in rr:
        e = iso(r["ts"]); b = e - r["secs"]; tot += r["completion"] * max(0, min(e, TN) - max(b, a)) / r["secs"]
    rate = tot / (TN - a); chk(fn + " tok/s", f">{rate:.0f} tok/s<" in h, f"{rate:.0f}")
    chk(fn + " tok/s within 4-slot ceiling", rate <= 4 * max(r["completion"] / r["secs"] for r in rr), f"{rate:.0f} <= {4*max(r['completion']/r['secs'] for r in rr):.0f}")
ts = subprocess.run(["tailscale", "status"], capture_output=True, text=True).stdout
chk("limesalt offline per tailscale (F1 state)", re.search(r"limesalt.*offline", ts) is not None)
for fn in ("F1-busy", "F2-quiet", "F4-cinnamonsugar"):
    h = open(os.path.join(FR, fn + ".html"), encoding="utf-8").read(); chk(fn + " limesalt offline label", "offline since" in h and "online since" not in h)
# F3 is a real moment: limesalt online 14:25:41-14:27:20 local per board svc:laptop events
st = json.load(open(r"F:\Programming\williams-home-library\board\status.json", encoding="utf-8"))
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
print(json.dumps(res, indent=1)); sys.exit(0 if all(r["ok"] for r in res) else 1)
