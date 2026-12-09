#!/usr/bin/env python3
"""Backfill one day of history from records that already exist. Safe to run again: it skips rows it already wrote
and rows the live recorder already has (same prompt, written count within 40, ended within 20 s).
  Factory pipelines/runs/usage.jsonl   exact start and end, prompt, written, landing (out\\<kind>), mechanical check
  Studio data/ollama-log.jsonl         end time, duration, prompt, written, thread
Callers are named as the 8081 meter names them ('factory', 'studio'). how='backfill'.
What it cannot recover: the meter's per-request log lives on the Mac and the meter only serves its last 15 rows, so requests that
went through 8081 from other callers, and direct requests, before the recorder started are not in the history (their totals are
in the 'baseline' sample so the gap is visible). Slot numbers were not recorded then, so slot is null.
"""
import argparse
import json
import os
import sys
from datetime import datetime

a = argparse.ArgumentParser()
a.add_argument("--dir", required=True)
a.add_argument("--usage", required=True)
a.add_argument("--studio-log", required=True)
a.add_argument("--day", default=datetime.now().strftime("%Y-%m-%d"))
a.add_argument("--baseline", default="", help="JSON with the meter and server totals at the moment of running (optional)")
A = a.parse_args()
lo = datetime.strptime(A.day, "%Y-%m-%d").timestamp()
hi = lo + 86400
path = os.path.join(A.dir, "requests-%s.jsonl" % A.day)
have = []
if os.path.exists(path):
    for l in open(path, encoding="utf-8"):
        try:
            have.append(json.loads(l))
        except ValueError:
            pass
ids = {r.get("id") for r in have}


sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from recorder import same_request  # one duplicate rule for the recorder, its reader and this backfill


def dup(prompt, gen, t1):
    probe = {"prompt": prompt, "gen": gen, "t1": t1, "slot": None, "task": None}
    return any(same_request(r, probe) for r in have)


new = []
if os.path.exists(A.usage):
    for l in open(A.usage, encoding="utf-8"):
        try:
            u = json.loads(l)
        except ValueError:
            continue
        if not (lo <= u["t1"] < hi):
            continue
        rid = "bf-factory-%s-%d" % (u["id"][:60], int(u["t1"] * 1000))
        if rid in ids or dup(u["prompt"], u["completion"], u["t1"]):
            continue
        new.append({"id": rid, "day": A.day, "src": "factory-usage", "slot": None, "task": None, "t0": round(u["t0"], 2), "tf": None, "t1": round(u["t1"], 2),
                    "prompt": u["prompt"], "gen": u["completion"], "tps": None, "caller": "factory", "how": "backfill",
                    "landed": "out\\" + u.get("kind", "?"), "item": u["id"], "judged": "check passed (mechanical)" if u.get("check") else "check failed: " + str(u.get("why")),
                    "partial": False})
if os.path.exists(A.studio_log):
    for l in open(A.studio_log, encoding="utf-8"):
        try:
            s = json.loads(l)
            t1 = datetime.fromisoformat(s["ts"].replace("Z", "+00:00")).timestamp()
        except Exception:
            continue
        if not (lo <= t1 < hi) or not s.get("eval_count") and not s.get("prompt_eval_count"):
            continue
        rid = "bf-studio-%s-%d" % (s.get("thread"), int(t1 * 1000))
        p, g = s.get("prompt_eval_count") or 0, s.get("eval_count") or 0
        if rid in ids or dup(p, g, t1):
            continue
        new.append({"id": rid, "day": A.day, "src": "studio-log", "slot": None, "task": None, "t0": round(t1 - (s.get("total_duration") or 0) / 1e9, 2), "tf": None,
                    "t1": round(t1, 2), "prompt": p, "gen": g, "tps": None, "caller": "studio", "how": "backfill", "landed": "chat thread %s" % s.get("thread"),
                    "thread": s.get("thread"), "partial": False})
with open(path, "a", encoding="utf-8") as fh:
    for r in new:
        fh.write(json.dumps(r, separators=(",", ":")) + "\n")
if A.baseline:
    with open(os.path.join(A.dir, "baseline-%s.json" % A.day), "w", encoding="utf-8") as fh:
        fh.write(open(A.baseline, encoding="utf-8").read())
print("backfilled %d rows into %s (%d already there)" % (len(new), path, len(have)))
