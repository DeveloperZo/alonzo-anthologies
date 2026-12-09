#!/usr/bin/env python3
"""Compare the recorder's records with two other sources over the same window, read live:
  1. the 8081 meter's own per-caller totals (delta between two readings of its stats, through the meter view on 127.0.0.1:8099)
  2. the Factory's own pipelines/runs/usage.jsonl rows
  3. the model server's token counter (llamacpp:tokens_predicted_total), from the recorder's samples
Usage: python check_overlap.py <recorder-url> <key-file> <usage.jsonl> <seconds> <out.json>
"""
import json, sys, time, urllib.request
from datetime import datetime
url, keyf, usage, secs, out = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), sys.argv[5]
key = open(keyf).read().strip()
get = lambda u, h=None: json.loads(urllib.request.urlopen(urllib.request.Request(u, headers=h or {}), timeout=10).read())
meter = lambda: get("http://127.0.0.1:8099/api")
A = meter(); ta = datetime.fromisoformat(A["now"]).timestamp(); time.sleep(secs); B = meter(); tb = datetime.fromisoformat(B["now"]).timestamp(); time.sleep(50)
H = {"Authorization": "Bearer " + key}
day = datetime.fromtimestamp(tb).strftime("%Y-%m-%d")
reqs = get(url + "/h/requests?day=" + day, H)["requests"]; samples = get(url + "/h/samples?day=%s&step=1" % day, H)["samples"]
res = {"window": [A["now"], B["now"]], "seconds": round(tb - ta, 1), "meter": {}, "factory": {}, "server": {}}
for c in ("factory", "studio"):
    a, b = A["by_caller_today"].get(c, {}), B["by_caller_today"].get(c, {})
    m = {k: (b.get(k) or 0) - (a.get(k) or 0) for k in ("requests", "prompt", "completion")}
    rr = [r for r in reqs if r["caller"] == c and r["how"] in ("meter", "meter-only") and ta < r.get("mts", r["t1"]) <= tb]
    r_ = {"requests": len(rr), "prompt": sum(r["prompt"] for r in rr), "completion": sum(r["gen"] for r in rr)}
    res["meter"][c] = {"meter_delta": m, "recorder": r_, "equal": m == r_}
fu = [json.loads(l) for l in open(usage, encoding="utf-8") if l.strip()]
fu = [u for u in fu if ta < u["t1"] <= tb]
fr = [r for r in reqs if r["caller"] == "factory" and ta < r["t1"] <= tb + 1]
res["factory"] = {"usage_rows": {"requests": len(fu), "prompt": sum(u["prompt"] for u in fu), "completion": sum(u["completion"] for u in fu)},
                  "recorder_factory": {"requests": len(fr), "prompt": sum(r["prompt"] for r in fr), "completion": sum(r["gen"] for r in fr)},
                  "note": "usage.jsonl holds only the Factory pipeline's own jobs; the meter's 'factory' key can carry more (other scripts), so recorder >= usage is expected"}
ss = [s for s in samples if ta <= s[0] <= tb and s[2] is not None]
d = 0
for i in range(1, len(ss)):
    x = ss[i][2] - ss[i - 1][2]; d += ss[i][2] if x < 0 else x
allr = [r for r in reqs if ta < r["t1"] <= tb]
res["server"] = {"counter_gen_delta": d, "recorder_gen_all_callers": sum(r["gen"] for r in allr), "recorder_requests_all": len(allr),
                 "by_how": {h: sum(1 for r in allr if r["how"] == h) for h in sorted(set(r["how"] for r in allr))},
                 "coverage_pct": round(100 * sum(r["gen"] for r in allr) / d, 1) if d else None}
json.dump(res, open(out, "w"), indent=1); print(json.dumps(res, indent=1))
