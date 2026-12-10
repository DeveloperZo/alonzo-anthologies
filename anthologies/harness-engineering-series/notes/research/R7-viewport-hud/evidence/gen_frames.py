"""Read-only. Renders the 4 concept frames (SVG in HTML) from real records, then shoots them with headless Edge.
Sources (all read-only):
  live "now" frames: one GET of http://127.0.0.1:8099/api, saved to evidence/meter-snapshot.json (the gate re-reads this file)
  past frames:       ~/.studio/history/requests-<day>.jsonl (only source with per-request times; incomplete after 18:20, see CONCEPT 8)
  items done:        Factory pipelines/runs/usage.jsonl, check == true, t1 <= as-of
  frontier tokens:   ~/.claude/projects/**/*.jsonl message.usage (input + cache writes + output; cache reads excluded)
  machines:          tailscale status + board/status.json svc:laptop alert
Writes frames/*.html, frames/*.png, frames/numbers.json."""
import json, glob, os, math, subprocess, datetime as dt, html, urllib.request, sys
HOME = os.path.expanduser("~"); EV = os.path.dirname(os.path.abspath(__file__)); FR = os.path.join(os.path.dirname(EV), "frames")
os.makedirs(FR, exist_ok=True)
DAY = dt.datetime.now().astimezone().date()
T0 = dt.datetime.combine(DAY, dt.time(0, 0)).astimezone().timestamp()
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
def hm(t): return dt.datetime.fromtimestamp(t).strftime("%H:%M")
def iso(s): return dt.datetime.fromisoformat(s.replace("Z", "+00:00")).timestamp()

snap_path = os.path.join(EV, "meter-snapshot.json")
if "--reuse" not in sys.argv:
    json.dump(json.load(urllib.request.urlopen("http://127.0.0.1:8099/api", timeout=5)), open(snap_path, "w"), indent=1)
meter = json.load(open(snap_path))
T_NOW = iso(meter["now"])

req = []
for l in open(f"{HOME}/.studio/history/requests-{DAY}.jsonl", encoding="utf-8"):
    try: r = json.loads(l); r["t"] = r.get("t1") or r.get("mts"); req.append(r)
    except Exception: pass
req = [r for r in req if r["t"]]
fac = [json.loads(l) for l in open(r"F:\Programming\williams-home-library\Factory\pipelines\runs\usage.jsonl", encoding="utf-8") if l.strip()]
fac = [f for f in fac if T0 <= f["t1"]]
cc = []; seen = set()
for f in glob.glob(f"{HOME}/.claude/projects/**/*.jsonl", recursive=True):
    if os.path.getmtime(f) < T0: continue
    for l in open(f, encoding="utf-8", errors="ignore"):
        if '"usage"' not in l: continue
        try: o = json.loads(l)
        except Exception: continue
        m = o.get("message") or {}; u = m.get("usage"); ts = o.get("timestamp")
        if not u or not ts or not m.get("model") or m["model"].startswith("<"): continue
        k = (m.get("id"), o.get("requestId"))
        if k[0] and k in seen: continue
        seen.add(k); t = iso(ts)
        if t >= T0: cc.append({"t": t, "model": m["model"], "new": (u.get("input_tokens") or 0) + (u.get("cache_creation_input_tokens") or 0) + (u.get("output_tokens") or 0), "cacheR": u.get("cache_read_input_tokens") or 0})
st = json.load(open(r"F:\Programming\williams-home-library\board\status.json", encoding="utf-8"))
lime_since = next(iso(a["since"]) for a in st["alerts"]["active"] if a["id"] == "svc:laptop")
W = 300

def common(T, home_by, rates):
    f = [x for x in fac if x["t1"] <= T]; ok = sum(1 for x in f if x["check"] is True)
    c = [x for x in cc if x["t"] <= T]
    models = {}
    for x in c: models[x["model"]] = models.get(x["model"], 0) + x["new"]
    home = sum(home_by.values())
    return {"asof": hm(T), "home_by_caller": home_by, "home_tokens": home, "caller_tps": rates, "home_tps": round(sum(rates.values()), 1),
            "items_done": ok, "factory_jobs": len(f), "home_value": (ok / (home / 1e6)) if home and ok else None,
            "frontier_by_model": models, "frontier_tps": round(sum(x["new"] for x in c if T - W < x["t"]) / W, 2),
            "frontier_cache_read_not_counted": sum(x["cacheR"] for x in c), "frontier_msgs": len(c)}

def metrics_live():
    by = {"factory": 0, "studio": 0}
    for k, v in meter["by_caller_today"].items():
        if not k.startswith("direct"): by[k] = (v.get("prompt") or 0) + (v.get("completion") or 0)  # "direct (unattributed)" is a residual that can fall, not a caller: left out
    rates = {}
    # window = the span the meter's recent list covers. Each request's output is spread evenly over its own run time
    # (end = ts, start = ts - secs) and only the part inside the window is counted, so long requests that began earlier do not inflate the rate.
    t_first = min(iso(r["ts"]) for r in meter["recent"]); w0, w1 = t_first, T_NOW; win = w1 - w0
    for r in meter["recent"]:
        e = iso(r["ts"]); b = e - max(r.get("secs") or 0, 0.001)
        ov = max(0.0, min(e, w1) - max(b, w0)) / (e - b)
        rates[r["caller"]] = rates.get(r["caller"], 0) + (r.get("completion") or 0) * ov / win
    m = common(T_NOW, by, {k: round(v, 1) for k, v in rates.items()})
    m["rate_note"] = f"rate = output of the meter's last {len(meter['recent'])} requests, each spread over its run time, counted inside the {win:.0f} s they span"
    m["source"] = "live meter snapshot " + meter["now"]; m["since"] = hm(iso(meter["counting_server_since"]))
    return m

def metrics_past(T):
    by = {"factory": 0, "studio": 0}; rates = {}
    for r in req:
        if r.get("caller") in (None, "direct"): continue
        if r["t"] <= T: by[r.get("caller") or "direct"] = by.get(r.get("caller") or "direct", 0) + (r.get("prompt") or 0) + (r.get("gen") or 0)
        if T - W < r["t"] <= T: rates[r.get("caller") or "direct"] = rates.get(r.get("caller") or "direct", 0) + (r.get("gen") or 0) / W
    m = common(T, by, {k: round(v, 1) for k, v in rates.items()}); m["source"] = "history file requests-%s.jsonl" % DAY; ts0 = [r["t"] for r in req if r.get("caller") not in (None, "direct") and r["t"] <= T]; m["since"] = hm(min(ts0)) if ts0 else None
    return m

def fm(n):
    if n >= 1e6: return f"{n/1e6:.2f} M"
    if n >= 1e3: return f"{n/1e3:.0f} k"
    return f"{n:.0f}"

BLUE, ORANGE, INK, MUT, GREEN, GREY = "#2f6fd6", "#e8743b", "#1d3557", "#6b7c93", "#2eb872", "#9aa7b8"
MXF = 2_500_000  # one fixed scale for every frame: width = 54 px * sqrt(tokens / 2.5 M), at least 5 px
def width(tok): return 0 if tok <= 0 else max(5, 54 * math.sqrt(min(tok, 6 * MXF) / MXF))
def ribbon(x1, y1, x2, y2, w, col, rate):
    c = (x2 - x1) * .5
    s = f'<path d="M{x1},{y1} C{x1+c},{y1} {x2-c},{y2} {x2},{y2}" fill="none" stroke="{col}" stroke-width="{w:.1f}" stroke-linecap="round" opacity="0.28"/>'
    n = 0 if rate < 5 else int(min(16, max(1, round(rate / 22))))
    for i in range(n):
        t = (i + .5) / n; a, b, c1, d = (x1, y1), (x1 + c, y1), (x2 - c, y2), (x2, y2)
        px = (1-t)**3*a[0] + 3*(1-t)**2*t*b[0] + 3*(1-t)*t*t*c1[0] + t**3*d[0]
        py = (1-t)**3*a[1] + 3*(1-t)**2*t*b[1] + 3*(1-t)*t*t*c1[1] + t**3*d[1]
        s += f'<circle class="dot" cx="{px:.1f}" cy="{py:.1f}" r="{max(3, min(7, w/4)):.1f}" fill="{col}"/>'
    return s

def chip(x, y, nm, tk, col, dashed=False):
    d = ' stroke-dasharray="6 5"' if dashed or tk <= 0 else ""
    sub = f"{fm(tk)} tokens" if tk > 0 else "no tokens yet"
    return (f'<rect x="{x}" y="{y-28}" width="210" height="56" rx="28" fill="#fff" stroke="{col}" stroke-width="2.5"{d}/>'
            f'<text x="{x+24}" y="{y-4}" font-size="21" font-weight="600" fill="{INK}">{nm}</text><text x="{x+24}" y="{y+18}" font-size="16" fill="{MUT}">{sub}</text>')

def panel(y, h, nm, online, right, tag=""):
    col = GREEN if online else GREY; d = "" if online and not tag else ' stroke-dasharray="8 7"'
    o = (f'<rect x="60" y="{y}" width="480" height="{h}" rx="22" fill="#fff" fill-opacity="{0.92 if online else 0.45}" stroke="{col}" stroke-width="2"{d}/>'
         f'<circle cx="92" cy="{y+34}" r="8" fill="{col}"/><text x="112" y="{y+42}" font-size="24" font-weight="600" fill="{INK if online else MUT}">{nm}</text>'
         f'<text x="520" y="{y+42}" font-size="19" text-anchor="end" fill="{MUT}">{html.escape(right)}</text>')
    if tag: o += f'<text x="520" y="{y+h-16}" font-size="15" font-weight="700" text-anchor="end" fill="{ORANGE}">ILLUSTRATIVE</text>'
    return o

def frame(name, m, limesalt="offline", cinnamon=False, note=""):
    by = m["home_by_caller"]; fac_t, stu_t = by.get("factory", 0), by.get("studio", 0); ct = m["caller_tps"]
    fm_name, cc_t = (max(m["frontier_by_model"].items(), key=lambda kv: kv[1]) if m["frontier_by_model"] else (None, 0))
    if m["home_tokens"] + cc_t == 0: head = "Quiet. No tokens counted yet today."
    elif m["items_done"] == 0: head = f"No items done yet. {fm(m['home_tokens'] + cc_t)} tokens spent so far."
    else: head = f"{m['items_done']} items done since {m['since']}, {m['home_value']:.0f} per million home tokens."
    if m["home_tps"] < 5 and m["frontier_tps"] < 1 and m["home_tokens"] + cc_t > 0: head = "Quiet now. " + head
    s = ['<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="900" viewBox="0 0 1440 900" font-family="Segoe UI, Arial, sans-serif">',
         '<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3eefb"/><stop offset="1" stop-color="#f7fafd"/></linearGradient></defs>',
         '<rect width="1440" height="900" fill="url(#bg)"/>', f'<text x="60" y="78" font-size="36" font-weight="700" fill="{INK}">{html.escape(head)}</text>']
    # ---- origins (left). lemonpepper holds every metered caller: the meter listens on 127.0.0.1 only.
    s.append(panel(130, 290, "lemonpepper", True, "online"))
    y = 420 + 20
    if limesalt == "offline": s.append(panel(y, 92, "limesalt", False, "offline since " + hm(lime_since))); s.append(f'<text x="92" y="{y+76}" font-size="16" fill="{MUT}">no reporter yet: its requests are not counted</text>')
    else: s.append(panel(y, 92, "limesalt", True, "online")); s.append(f'<text x="92" y="{y+76}" font-size="16" fill="{MUT}">no reporter yet: its requests are not counted</text>')
    y += 112
    if cinnamon: s.append(panel(y, 92, "cinnamonsugar", True, "online", tag="x")); s.append(f'<text x="92" y="{y+76}" font-size="16" fill="{MUT}">no requests yet: chips appear with its first request</text>'); y += 112
    # unknown origin: calls that reached habanero without passing the meter
    unk_y = max(y + 40, 700)
    # ---- routes (right)
    hc, fc = 285, 600
    # flows under chips
    rows = [("Factory", fac_t, 222, BLUE, ct.get("factory", 0), hc - 40 + width(fac_t) / 2 - 16), ("Studio", stu_t, 290, BLUE, ct.get("studio", 0), hc - 40 + width(fac_t) + width(stu_t) / 2 - 12), ("Claude Code", cc_t, 358, ORANGE, m["frontier_tps"], fc)]
    for nm, tk, cy, col, rate, ty in rows:
        if tk > 0 and (col == BLUE or fm_name): s.append(ribbon(300, cy, 1000, ty, width(tk), col, rate))
    for nm, tk, cy, col, rate, ty in rows: s.append(chip(90, cy, nm, tk, col))
    # home route card
    s.append(f'<rect x="1000" y="130" width="380" height="300" rx="26" fill="#fff" stroke="{BLUE}" stroke-width="3"/>'
             f'<text x="1030" y="176" font-size="28" font-weight="700" fill="{BLUE}">habaneropowder</text><text x="1030" y="202" font-size="17" fill="{MUT}">home model on habanero</text>'
             + (f'<text x="1350" y="176" font-size="20" font-weight="600" text-anchor="end" fill="{BLUE}">{m["home_tps"]:.0f} tok/s</text>' if m["home_tps"] >= 1 else "") +
             f'<text x="1030" y="246" font-size="19" fill="{MUT}">tokens spent</text><text x="1350" y="246" font-size="24" font-weight="600" text-anchor="end" fill="{INK}">{fm(m["home_tokens"])}</text>'
             f'<text x="1030" y="278" font-size="19" fill="{MUT}">items done</text><text x="1350" y="278" font-size="24" font-weight="600" text-anchor="end" fill="{INK}">{m["items_done"]}</text>'
             f'<line x1="1030" y1="296" x2="1350" y2="296" stroke="#e3eaf3"/>')
    if m["home_value"]: s.append(f'<text x="1030" y="370" font-size="68" font-weight="700" fill="{BLUE}">{m["home_value"]:.0f}</text><text x="1030" y="402" font-size="18" fill="{MUT}">items per million tokens, since {m["since"]}</text>')
    else: s.append(f'<text x="1030" y="362" font-size="34" font-weight="700" fill="#b4bfce">no items yet</text><text x="1030" y="396" font-size="18" fill="{MUT}">value appears with the first item</text>')
    # frontier route card (one per model in the logs)
    if fm_name:
        s.append(f'<rect x="1000" y="520" width="380" height="170" rx="26" fill="#fff" stroke="{ORANGE}" stroke-width="3"/>'
                 f'<text x="1030" y="564" font-size="26" font-weight="700" fill="{ORANGE}">{fm_name}</text><text x="1030" y="588" font-size="17" fill="{MUT}">frontier model</text>'
                 f'<text x="1030" y="630" font-size="19" fill="{MUT}">tokens spent</text><text x="1350" y="630" font-size="24" font-weight="600" text-anchor="end" fill="{INK}">{fm(cc_t)}</text>'
                 f'<text x="1030" y="664" font-size="19" fill="{MUT}">items done</text><text x="1350" y="664" font-size="20" text-anchor="end" fill="{MUT}">not measured yet</text>')
    s.append(f'<text x="60" y="850" font-size="15" fill="{MUT}">As of {m["asof"]}; {("tokens counted since " + m["since"]) if m["since"] else "no tokens recorded yet today"}. Item = a Factory job whose check passed.</text><text x="60" y="872" font-size="15" fill="#6b7c93">Tokens = prompt + output (frontier: + cache writes; cache reads not counted). Ribbon width grows with the square root of tokens, same scale in every frame.</text>')
    if note: s.append(f'<text x="60" y="894" font-size="15" font-weight="700" fill="{ORANGE}">ILLUSTRATIVE: {html.escape(note)}</text>')
    s.append("</svg>")
    p = os.path.join(FR, name + ".html"); open(p, "w", encoding="utf-8").write("<!doctype html><meta charset=utf-8><style>html,body{margin:0}</style>" + "".join(s))
    subprocess.run([EDGE, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--window-size=1440,900", f"--screenshot={os.path.join(FR, name + '.png')}", "file:///" + p.replace("\\", "/")], capture_output=True, timeout=60)
    m["headline"] = head; m["frontier_model_shown"] = fm_name
    return m

live = metrics_live()
quiet = metrics_past(dt.datetime.combine(DAY, dt.time(16, 45)).astimezone().timestamp())
res = {"F1_busy": frame("F1-busy", dict(live)), "F2_quiet": frame("F2-quiet", quiet),
       "F3_limesalt_online": frame("F3-limesalt-online", metrics_past(dt.datetime.combine(DAY, dt.time(14, 26)).astimezone().timestamp()), limesalt="online"),
       "F4_cinnamonsugar_ILLUSTRATIVE": frame("F4-cinnamonsugar", dict(live), cinnamon=True, note="cinnamonsugar does not exist yet. The panel shows where a 4th machine lands.")}
json.dump(res, open(os.path.join(FR, "numbers.json"), "w"), indent=1)
print(json.dumps({k: {x: v[x] for x in ("asof", "headline", "home_tokens", "home_by_caller", "items_done", "home_value", "home_tps", "frontier_by_model")} for k, v in res.items()}, indent=1))
