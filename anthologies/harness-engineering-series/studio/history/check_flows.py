#!/usr/bin/env python3
"""Check /api/viewport/flows against the raw sources, recomputed here without Studio's code.
  - habaneropowder: the recorder's /h/requests (read straight from the Mac recorder), summed by caller over the same range
  - claude: ~/.claude/projects/**/*.jsonl, usage per message id (largest value per id), summed over the same range
  - live speed: two GET /slots on habanero 2 s apart, n_decoded change per busy slot, against the API's live genPerS
Usage: python check_flows.py <studio-login-url-file> <recorder-key-file> <habanero-key-file> <out.json> [from] [to]
"""
import glob, json, os, sys, time, urllib.request
from datetime import datetime
login, rkf, hkf, out = sys.argv[1:5]
key = open(login).read().strip().split("k=")[1]
rk, hk = open(rkf).read().strip(), open(hkf).read().strip()
get = lambda u, h: json.loads(urllib.request.urlopen(urllib.request.Request(u, headers=h), timeout=20).read())
now = time.time()
mid = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0).timestamp()
lo = float(sys.argv[5]) if len(sys.argv) > 5 else mid
hi = float(sys.argv[6]) if len(sys.argv) > 6 else now - 60   # a fixed end in the past, so nothing lands between the two reads
api = get("http://127.0.0.1:4321/api/viewport/flows?from=%s&to=%s" % (lo, hi), {"x-studio-key": key})
res = {"from": lo, "to": hi, "checks": []}
def chk(name, a, b):
    res["checks"].append({"what": name, "api": a, "raw": b, "equal": a == b})
# habaneropowder, every day file in the range
days = sorted({datetime.fromtimestamp(t).strftime("%Y-%m-%d") for t in (lo, hi)})
reqs = []
for d in days:
    reqs += [r for r in get("http://100.99.221.23:4390/h/requests?day=" + d, {"Authorization": "Bearer " + rk})["requests"] if lo <= r["t1"] < hi]
src = {s["id"]: s for s in api["sources"]}
chk("habaneropowder requests", src["habaneropowder"]["requests"], len(reqs))
chk("habaneropowder prompt", src["habaneropowder"]["prompt"], sum(r["prompt"] for r in reqs))
chk("habaneropowder gen", src["habaneropowder"]["gen"], sum(r["gen"] for r in reqs))
by = {}
for r in reqs:
    b = by.setdefault(r["caller"], [0, 0, 0]); b[0] += 1; b[1] += r["prompt"]; b[2] += r["gen"]
name = {"factory": "Factory", "studio": "Studio", "direct": "Unattributed (straight to 8080)"}
for c, v in by.items():
    f = next((x for x in api["flows"] if x["source"] == "habaneropowder" and x["consumer"] == name.get(c, "meter key: " + c)), None)
    chk("flow %s -> habaneropowder [requests, prompt, gen]" % name.get(c, c), f and [f["requests"], f["prompt"], f["gen"]], v)
# claude transcripts
msgs = {}
for p in glob.glob(os.path.join(os.path.expanduser("~"), ".claude", "projects", "**", "*.jsonl"), recursive=True):
    if os.path.getmtime(p) < lo:
        continue
    for l in open(p, encoding="utf-8"):
        if '"usage"' not in l:
            continue
        try:
            j = json.loads(l)
        except ValueError:
            continue
        m = j.get("message") or {}; u = m.get("usage")
        if not u or not j.get("timestamp") or not m.get("model") or m["model"] == "<synthetic>":
            continue
        t = datetime.fromisoformat(j["timestamp"].replace("Z", "+00:00")).timestamp()
        if not (lo <= t < hi):
            continue
        k = (m.get("id") or "") + (j.get("requestId") or "")
        v = [u.get("input_tokens") or 0, u.get("cache_read_input_tokens") or 0, u.get("cache_creation_input_tokens") or 0, u.get("output_tokens") or 0]
        msgs[k] = [max(a, b) for a, b in zip(msgs.get(k, v), v)]
chk("claude messages", src["claude"]["requests"], len(msgs))
chk("claude prompt (input+cache read+cache create)", src["claude"]["prompt"], sum(v[0] + v[1] + v[2] for v in msgs.values()))
chk("claude gen", src["claude"]["gen"], sum(v[3] for v in msgs.values()))
chk("totals.home", api["totals"]["home"], sum(r["prompt"] + r["gen"] for r in reqs))
chk("series sum = source total (habaneropowder)", sum(api["series"]["bySource"]["habaneropowder"]), src["habaneropowder"]["total"])
# live speed against /slots
H = {"Authorization": "Bearer " + hk}
a = get("http://100.99.221.23:8080/slots", H); ta = time.time(); live = get("http://127.0.0.1:4321/api/viewport/flows", {"x-studio-key": key})["live"]
time.sleep(2); b = get("http://100.99.221.23:8080/slots", H); tb = time.time()
dec = lambda s: ((s.get("next_token") or [{}])[0] if isinstance(s.get("next_token"), list) else (s.get("next_token") or {})).get("n_decoded") or 0
per = []
for sa, sb in zip(a, b):
    if sa.get("is_processing") and sb.get("is_processing") and sa.get("id_task") == sb.get("id_task") and dec(sb) >= dec(sa) > 0:
        per.append(round((dec(sb) - dec(sa)) / (tb - ta), 1))
res["live"] = {"api_genPerS": live["habaneropowder"]["genPerS"], "slots_raw_per_slot": per, "slots_raw_sum": round(sum(per), 1),
               "within_15pct": bool(per) and abs(live["habaneropowder"]["genPerS"] - sum(per)) <= 0.15 * sum(per)}
res["all_equal"] = all(c["equal"] for c in res["checks"])
json.dump(res, open(out, "w"), indent=1); print(json.dumps(res, indent=1))
