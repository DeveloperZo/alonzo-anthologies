#!/usr/bin/env python3
"""Daily share of tokens handled by the home model versus frontier models.

  usage_report.py [--days 14] [--json] [--frontier-file FILE] [--claude-dir DIR]

Sources:
  local     ~/.arbitrage/usage.csv, written by the server's usage logger. It counts everything the
            llama-server handled: the harness, the offload tools and the gateway together.
  frontier  (1) ~/.arbitrage/harness/delegate_log.jsonl     calls made through the delegate tool
            (2) optional offload gateway log (HM_OFFLOAD_LOG), rows with backend=frontier
            (3) --claude-dir ~/.claude/projects              Claude Code's own session logs: input + output + cache-write
                                                             tokens per day (message.usage). FORMAT NOT VERIFIED on a Mac: lines it
                                                             cannot read are skipped and counted.
            (4) --frontier-file                              any other app (Codex, Cursor), CSV: date,tokens
Frontier tokens per day come FIRST, because a ratio can look good while the frontier still does the hard
part. Share = frontier / (local + frontier) is shown second. "tasks" = verify runs that passed (task_log.jsonl).
Goal: frontier tokens near 0.
Not comparable to the cent: llama.cpp counts prompt tokens it processed, a vendor counts input tokens it billed,
and CLI delegation is estimated. Use the trend, not the third digit.
"""
import argparse
import csv
import json
import os
import sys
from collections import defaultdict
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import delegate_core as dc  # noqa: E402
import hmcommon as oc  # noqa: E402


def _local_by_day(cutoff):
    out = defaultdict(int)
    path = os.environ.get("USAGE_CSV", os.path.join(oc.HOME, "usage.csv"))
    try:
        with open(path, newline="", encoding="utf-8") as fh:
            for row in csv.DictReader(fh):
                try:
                    t = datetime.strptime(row["timestamp_utc"], "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)
                except (ValueError, KeyError):
                    continue
                day = t.astimezone().strftime("%Y-%m-%d")
                if day >= cutoff:
                    out[day] += int(float(row.get("prompt_tokens") or 0)) + int(float(row.get("completion_tokens") or 0))
    except OSError:
        pass
    return out


def _claude_by_day(cutoff, root):
    """Sum tokens per local day from Claude Code transcripts. Returns (by_day, skipped_lines)."""
    out, skipped, seen = defaultdict(int), 0, set()
    for dirpath, _d, names in os.walk(os.path.expanduser(root)):
        for n in names:
            if not n.endswith(".jsonl"):
                continue
            try:
                fh = open(os.path.join(dirpath, n), encoding="utf-8", errors="replace")
            except OSError:
                continue
            with fh:
                for line in fh:
                    try:
                        r = json.loads(line)
                        m = r["message"]
                        u = m["usage"]
                        key = (m.get("id"), r.get("requestId"))
                        if key != (None, None) and key in seen:
                            continue
                        seen.add(key)
                        t = datetime.strptime(r["timestamp"][:19], "%Y-%m-%dT%H:%M:%S").replace(tzinfo=timezone.utc)
                        day = t.astimezone().strftime("%Y-%m-%d")
                        if day >= cutoff:
                            out[day] += int(u.get("input_tokens", 0)) + int(u.get("output_tokens", 0)) + int(u.get("cache_creation_input_tokens", 0))
                    except (KeyError, ValueError, TypeError, AttributeError):
                        skipped += 1
    return out, skipped


def _tasks_by_day(cutoff):
    out = defaultdict(int)
    try:
        with open(os.path.join(dc.HDIR, "task_log.jsonl"), encoding="utf-8") as fh:
            for line in fh:
                try:
                    r = json.loads(line)
                except ValueError:
                    continue
                if r.get("passed") and r.get("day", "") >= cutoff:
                    out[r["day"]] += 1
    except OSError:
        pass
    return out


def _frontier_by_day(cutoff, manual_file):
    tok, usd, calls = defaultdict(int), defaultdict(float), defaultdict(int)
    for r in dc.read_ledger():
        if r.get("phase") == "done" and r.get("ok") and r.get("day", "") >= cutoff:
            tok[r["day"]] += int(r.get("prompt_tokens", 0)) + int(r.get("completion_tokens", 0))
            usd[r["day"]] += float(r.get("usd") or 0.0)
            calls[r["day"]] += 1
    try:
        with open(oc.log_path(), encoding="utf-8") as fh:
            for line in fh:
                try:
                    r = json.loads(line)
                except ValueError:
                    continue
                if r.get("backend") == "frontier" and r.get("ok", True) and r.get("source") != "harness" and r.get("ts", "")[:10] >= cutoff:
                    tok[r["ts"][:10]] += int(r.get("prompt_tokens", 0)) + int(r.get("completion_tokens", 0))
                    calls[r["ts"][:10]] += 1
    except OSError:
        pass
    if manual_file:
        with open(manual_file, newline="", encoding="utf-8") as fh:
            for row in csv.DictReader(fh):
                if row["date"] >= cutoff:
                    tok[row["date"]] += int(row["tokens"])
    return tok, usd, calls


def summarize(days=14, manual_file="", claude_dir=""):
    cutoff = (datetime.now() - timedelta(days=days - 1)).strftime("%Y-%m-%d")
    local = _local_by_day(cutoff)
    ftok, fusd, fcalls = _frontier_by_day(cutoff, manual_file)
    tasks = _tasks_by_day(cutoff)
    if claude_dir:
        ctok, skipped = _claude_by_day(cutoff, claude_dir)
        for d, v in ctok.items():
            ftok[d] += v
        if skipped:
            print("note: %d line(s) in %s had no usable usage field and were skipped" % (skipped, claude_dir), file=sys.stderr)
    rows = []
    for d in sorted(set(local) | set(ftok) | set(tasks)):
        total = local[d] + ftok[d]
        rows.append({"date": d, "local_tokens": local[d], "frontier_tokens": ftok[d], "tasks_passed": tasks[d],
                     "share_pct": round(100.0 * ftok[d] / total, 1) if total else 0.0,
                     "frontier_usd": round(fusd[d], 4), "frontier_calls": fcalls[d]})
    return rows


def render(rows):
    if not rows:
        return "no usage yet (is the usage logger running? see README)"
    out = ["%-10s %13s %13s %8s %9s %6s %6s  %s" % ("date", "frontier tok", "local tokens", "share %", "frontier$", "calls", "tasks", "frontier share")]
    for r in rows:
        bar = "#" * int(round(r["share_pct"] / 5.0))
        out.append("%-10s %13d %13d %8.1f %9.2f %6d %6d  |%-20s|" % (
            r["date"], r["frontier_tokens"], r["local_tokens"], r["share_pct"], r["frontier_usd"], r["frontier_calls"], r["tasks_passed"], bar))
    tl, tf = sum(r["local_tokens"] for r in rows), sum(r["frontier_tokens"] for r in rows)
    tt = sum(r["tasks_passed"] for r in rows)
    out.append("period: frontier %d tokens, local %d, share %.1f%%, tasks passed %d (frontier tokens per task: %s)" % (
        tf, tl, 100.0 * tf / (tl + tf) if tl + tf else 0.0, tt, "%.0f" % (tf / tt) if tt else "n/a"))
    out.append("delegation: %s" % dc.state_line())
    return "\n".join(out)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--days", type=int, default=14)
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--frontier-file", default="")
    ap.add_argument("--claude-dir", default="")
    a = ap.parse_args()
    res = summarize(a.days, a.frontier_file, a.claude_dir)
    print(json.dumps(res, indent=1) if a.json else render(res))
