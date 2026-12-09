#!/usr/bin/env python3
"""Rewrite one day's requests file with one record per request, using the recorder's own rule (recorder.dedupe).
  python3 dedupe_file.py <requests-YYYY-MM-DD.jsonl>            dry run: prints what would be dropped
  python3 dedupe_file.py <requests-YYYY-MM-DD.jsonl> --apply    keeps <file>.bak-<time>, then rewrites the file
Run --apply only with the recorder stopped (launchctl bootout gui/$(id -u)/com.local.arbitrage.history), then start it again.
Undo: copy the .bak file back over the requests file.
"""
import json, os, shutil, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from recorder import dedupe, read_jsonl

path, apply = sys.argv[1], "--apply" in sys.argv
raw = read_jsonl(path)
one = dedupe(raw)
summ = {"file": path, "records": len(raw), "after": len(one), "dropped": len(raw) - len(one),
        "tokens_before": sum(r["prompt"] + r["gen"] for r in raw), "tokens_after": sum(r["prompt"] + r["gen"] for r in one)}
print(json.dumps(summ))
if apply:
    bak = "%s.bak-%d" % (path, int(time.time()))
    shutil.copy2(path, bak)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        for r in one:
            fh.write(json.dumps(r, separators=(",", ":")) + "\n")
    os.replace(tmp, path)
    print("rewrote %s; backup %s" % (path, bak))
