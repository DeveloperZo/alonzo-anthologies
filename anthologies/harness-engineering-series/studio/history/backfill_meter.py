#!/usr/bin/env python3
"""Backfill a day from the 8081 meter's own per-request log (~/.arbitrage/meter/requests.jsonl on habanero), for the part of
the day before the recorder's first slot record. Each meter row becomes one record, how="meter-log": caller and exact counts,
no slot. Rows the file already holds (same_request) are skipped, so it is safe to run again.
Run on habanero with the recorder stopped:  python3 backfill_meter.py --dir ~/.arbitrage/history/data [--day YYYY-MM-DD]
"""
import argparse, json, os, sys
from datetime import datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from recorder import read_jsonl, same_request

a = argparse.ArgumentParser()
a.add_argument("--dir", required=True)
a.add_argument("--meter-log", default=os.path.expanduser("~/.arbitrage/meter/requests.jsonl"))
a.add_argument("--day", default=datetime.now().strftime("%Y-%m-%d"))
A = a.parse_args()
path = os.path.join(A.dir, "requests-%s.jsonl" % A.day)
have = read_jsonl(path)
first_slot = min((r["t0"] for r in have if r.get("slot") is not None), default=None)
if first_slot is None:
    sys.exit("no slot records in %s: nothing marks where the recorder began" % path)
new = []
for m in read_jsonl(A.meter_log):
    if m.get("day") != A.day or m.get("status") != 200:
        continue
    t1 = datetime.fromisoformat(m["ts"]).timestamp()
    if t1 >= first_slot:
        continue
    r = {"id": "ml-%s-%d-%d-%d" % (A.day, int(t1), m.get("prompt") or 0, m.get("completion") or 0), "day": A.day, "src": "meter-log", "slot": None, "task": None,
         "t0": round(t1 - (m.get("secs") or 0), 2), "tf": None, "t1": round(t1, 2), "mts": round(t1, 2), "prompt": m.get("prompt") or 0, "gen": m.get("completion") or 0,
         "tps": None, "caller": m.get("caller"), "how": "meter-log", "landed": None, "partial": False}
    if any(x.get("id") == r["id"] for x in have) or any(same_request(x, r) and x.get("how") != "backfill" for x in have):
        continue
    new.append(r)
    have.append(r)
with open(path, "a", encoding="utf-8") as fh:
    for r in new:
        fh.write(json.dumps(r, separators=(",", ":")) + "\n")
print(json.dumps({"file": path, "before": datetime.fromtimestamp(first_slot).isoformat(), "added": len(new),
                  "added_tokens": sum(r["prompt"] + r["gen"] for r in new)}))
