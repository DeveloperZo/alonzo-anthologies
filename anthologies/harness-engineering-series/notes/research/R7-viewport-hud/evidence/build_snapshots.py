"""Read-only. Builds real-number snapshots for the R7 frames.
Inputs: ~/.studio/history/requests-<day>.jsonl, ~/.claude/projects/**/*.jsonl,
board/status.json (alerts.recent for limesalt up/down), meter 8099 (GET).
Output: snapshots.json next to this file."""
import json, glob, os, datetime as dt, urllib.request, collections
HOME = os.path.expanduser("~")
OUT = os.path.dirname(os.path.abspath(__file__))
DAY = dt.datetime.now().astimezone().date()
BIN = 300  # seconds
def local_midnight():
    return dt.datetime.combine(DAY, dt.time(0, 0)).astimezone().timestamp()
T0 = local_midnight()

# --- habaneropowder requests (meter history recorder)
req = []
for l in open(f"{HOME}/.studio/history/requests-{DAY}.jsonl", encoding="utf-8"):
    try: req.append(json.loads(l))
    except Exception: pass
bins = collections.defaultdict(lambda: collections.defaultdict(lambda: [0, 0, 0]))  # bin -> caller -> [req,prompt,gen]
tot_caller = collections.defaultdict(lambda: [0, 0, 0])
for r in req:
    t = r.get("t1") or r.get("mts")
    if not t: continue
    b = int((t - T0) // BIN)
    c = r.get("caller") or "direct"
    for d in (bins[b][c], tot_caller[c]):
        d[0] += 1; d[1] += r.get("prompt") or 0; d[2] += r.get("gen") or 0

# --- Claude Code messages (usage per message)
cc = collections.defaultdict(lambda: [0, 0, 0, 0])  # bin -> msgs,in+cacheW,out,cacheR
cc_tot = [0, 0, 0, 0]
seen = set()
for f in glob.glob(f"{HOME}/.claude/projects/**/*.jsonl", recursive=True):
    if os.path.getmtime(f) < T0: continue
    for l in open(f, encoding="utf-8", errors="ignore"):
        if '"usage"' not in l: continue
        try: o = json.loads(l)
        except Exception: continue
        u = (o.get("message") or {}).get("usage"); ts = o.get("timestamp")
        if not u or not ts: continue
        t = dt.datetime.fromisoformat(ts.replace("Z", "+00:00")).timestamp()
        if t < T0: continue
        key = (o.get("message", {}).get("id"), o.get("requestId")) 
        if key in seen and key[0]: continue
        seen.add(key)
        b = int((t - T0) // BIN)
        v = [1, (u.get("input_tokens") or 0) + (u.get("cache_creation_input_tokens") or 0), u.get("output_tokens") or 0, u.get("cache_read_input_tokens") or 0]
        for i in range(4): cc[b][i] += v[i]; cc_tot[i] += v[i]

# --- limesalt up/down from alerts.recent (UTC stamps)
st = json.load(open(r"F:\Programming\williams-home-library\board\status.json", encoding="utf-8"))
ev = [e for e in st["alerts"]["recent"] if e["id"] == "svc:laptop"]
def iso(s): return dt.datetime.fromisoformat(s.replace("Z", "+00:00")).timestamp()
down = []  # (raised, cleared|None)
for e in ev:
    if e["event"] == "cleared": down.append((iso(e["raised"]), iso(e["at"])))
for a in st["alerts"]["active"]:
    if a["id"] == "svc:laptop": down.append((iso(a["since"]), None))
def laptop_online(t): return not any(a <= t and (c is None or t < c) for a, c in down)

# --- meter now (GET)
meter = json.load(urllib.request.urlopen("http://127.0.0.1:8099/api", timeout=5))

def bin_summary(b):
    t_mid = T0 + b * BIN + BIN / 2
    hab = bins.get(b, {})
    s = {"bin": b, "start_local": dt.datetime.fromtimestamp(T0 + b * BIN).strftime("%H:%M"),
         "limesalt_online": laptop_online(t_mid),
         "habanero": {c: {"req": v[0], "prompt": v[1], "gen": v[2], "gen_tps": round(v[2] / BIN, 1), "prompt_tps": round(v[1] / BIN, 1)} for c, v in hab.items()},
         "claude_code": {"msgs": cc[b][0], "in_cacheW": cc[b][1], "out": cc[b][2], "cacheR": cc[b][3], "out_tps": round(cc[b][2] / BIN, 2)} if b in cc else None}
    s["habanero_gen_tps"] = round(sum(v["gen"] for v in s["habanero"].values()) / BIN, 1)
    return s
allb = sorted(set(bins) | set(cc))
now_b = int((dt.datetime.now().timestamp() - T0) // BIN)
full = [b for b in allb if b < now_b]
totals_b = {b: sum(v[2] for v in bins.get(b, {}).values()) for b in full}
busy_b = max(totals_b, key=totals_b.get)
# quiet = lowest nonzero total among bins between first and last active bin of the day
lo, hi = min(full), max(full)
quiet_cands = [b for b in range(lo, hi + 1) if b in full or b not in bins]
act = [b for b in range(lo, hi + 1)]
quiet_b = min(act, key=lambda b: (totals_b.get(b, 0) + (cc[b][2] if b in cc else 0)))
on = [b for b in act if laptop_online(T0 + b * BIN + BIN / 2)]
busy_on = max(on, key=lambda b: totals_b.get(b, 0) + (cc[b][2] if b in cc else 0))
quiet_on = min([b for b in on if b in totals_b or b in cc] or on, key=lambda b: totals_b.get(b, 0) + (cc[b][2] if b in cc else 0))
snap = {"generated": dt.datetime.now().isoformat(), "bin_s": BIN, "day": str(DAY),
        "today": {"habanero_by_caller": {c: {"req": v[0], "prompt": v[1], "gen": v[2]} for c, v in tot_caller.items()},
                  "habanero_requests_in_history_file": len(req),
                  "claude_code": {"msgs": cc_tot[0], "in_cacheW": cc_tot[1], "out": cc_tot[2], "cacheR": cc_tot[3]}},
        "meter_now": {k: meter.get(k) for k in ("slots_in_use", "slots_total", "busy_pct_last_5min", "gen_tokens_per_s_last", "prompt_tokens_per_s_last", "today")},
        "busy_online": bin_summary(busy_on), "quiet_online": bin_summary(quiet_on), "busy": bin_summary(busy_b), "quiet": bin_summary(quiet_b), "now": bin_summary(now_b - 1),
        "limesalt_now_online": laptop_online(dt.datetime.now().timestamp()),
        "alerts_active": [{"level": a["level"], "text": a["text"][:90]} for a in st["alerts"]["active"]],
        "machines_status_json": [{"name": m["name"], "online": m["online"]} for m in st["machines"]]}
json.dump(snap, open(os.path.join(OUT, "snapshots.json"), "w"), indent=1)
print(json.dumps({k: snap[k] for k in ("today", "busy", "quiet", "now", "limesalt_now_online")}, indent=1)[:5000])

