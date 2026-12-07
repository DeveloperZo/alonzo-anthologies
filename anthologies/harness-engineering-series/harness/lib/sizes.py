#!/usr/bin/env python3
"""Measure how big a task the home model can finish.  hm sizes [--days N] [--min-runs 10] [--pass-rate 80]

Every verify run (hm_run_checks, /verify, hm verify) logs the size of the uncommitted change
(files and changed lines against HEAD) and PASS or FAIL. This groups the runs by size and shows
the pass rate. The caps in AGENTS.md (3 files, about 150 lines) are STARTING VALUES. When a larger
bucket has at least --min-runs runs and a pass rate of at least --pass-rate percent, raise the caps
in ~/.config/opencode/AGENTS.md (and the same numbers in agents/implementer.md) to that bucket.
When the bucket your caps sit in falls under the pass rate, lower them.
A run counts once per verify call, so a task that needed three tries counts one pass and two fails.
"""
import argparse
import json
import os
import time

HOME = os.environ.get("ARBITRAGE_HOME", os.path.expanduser("~/.arbitrage"))
LOG = os.path.join(HOME, "harness", "task_log.jsonl")
BUCKETS = [(50, "up to 50 lines"), (150, "51-150"), (300, "151-300"), (600, "301-600"), (10 ** 9, "over 600")]


def load(days):
    cutoff = time.strftime("%Y-%m-%d", time.localtime(time.time() - 86400 * (days - 1)))
    rows = []
    try:
        with open(LOG, encoding="utf-8") as fh:
            for line in fh:
                try:
                    r = json.loads(line)
                except ValueError:
                    continue
                if r.get("day", "") >= cutoff and r.get("lines", 0) > 0:
                    rows.append(r)
    except OSError:
        pass
    return rows


def summarize(rows):
    out, lo = [], 0
    for hi, label in BUCKETS:
        sel = [r for r in rows if lo < r["lines"] <= hi]
        if sel:
            p = sum(1 for r in sel if r["passed"])
            out.append({"label": label, "max_lines": hi, "runs": len(sel), "passed": p,
                        "pass_pct": round(100.0 * p / len(sel), 1),
                        "avg_files": round(sum(r["files"] for r in sel) / len(sel), 1)})
        lo = hi
    return out


def advice(buckets, min_runs, pass_pct):
    good = [b for b in buckets if b["runs"] >= min_runs and b["pass_pct"] >= pass_pct]
    if not good:
        return "Not enough data yet: need a bucket with %d runs and %d%% passing." % (min_runs, pass_pct)
    best = max(good, key=lambda b: b["max_lines"])
    return "Largest size with enough runs and a pass rate of %d%% or better: %s (about %s files). Caps up to there are measured safe." % (
        pass_pct, best["label"], best["avg_files"])


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--days", type=int, default=30)
    ap.add_argument("--min-runs", type=int, default=10)
    ap.add_argument("--pass-rate", type=int, default=80)
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args()
    b = summarize(load(a.days))
    if a.json:
        print(json.dumps(b, indent=1))
        return
    if not b:
        print("no verify runs with changes logged yet (%s)" % LOG)
        return
    print("%-16s %6s %7s %8s %10s" % ("changed lines", "runs", "passed", "pass %", "avg files"))
    for x in b:
        print("%-16s %6d %7d %8.1f %10.1f" % (x["label"], x["runs"], x["passed"], x["pass_pct"], x["avg_files"]))
    print(advice(b, a.min_runs, a.pass_rate))


if __name__ == "__main__":
    main()
