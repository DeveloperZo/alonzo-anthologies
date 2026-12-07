#!/usr/bin/env python3
"""MCP server "hm": three small tools that keep work inside the 64k window.

  budget_check(paths)        how many tokens each file costs, and how to read it
  split_file(path, ...)      line ranges that each fit a token budget (no file text returned)
  run_checks(only, tail)     run lint/tests and return a short PASS/FAIL report

The token estimate and the 64k slot size come from hmcommon.py,
a self-contained copy of the helpers the harness needs.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import checks  # noqa: E402
import tasks  # noqa: E402
import mcp_lite  # noqa: E402
import hmcommon as oc  # noqa: E402
from hmcommon import confine, count_tokens  # noqa: E402

READ_WHOLE_FRACTION = 0.12   # a file under 12% of the slot (about 7.8k tokens) may be read whole
READ_RANGE_FRACTION = 0.30   # up to 30% (about 19k): read in ranges. Above: split first.


def _read(path):
    real = confine(path)
    with open(real, encoding="utf-8", errors="replace") as fh:
        return real, fh.read()


def budget_check(paths):
    out, slot = [], oc.slot_ctx()
    for p in paths or []:
        try:
            real, text = _read(p)
        except (ValueError, OSError) as exc:
            out.append("%s: ERROR %s" % (p, exc))
            continue
        tok, lines = count_tokens(text), text.count("\n") + 1
        if tok <= slot * READ_WHOLE_FRACTION:
            advice = "read whole"
        elif tok <= slot * READ_RANGE_FRACTION:
            advice = "read in ranges of about 150 lines, grep first"
        else:
            advice = "TOO BIG: call split_file, then work on one range per task"
        out.append("%s: ~%d tokens, %d lines, %.0f%% of a %d-token slot. %s" % (p, tok, lines, 100.0 * tok / slot, slot, advice))
    return "\n".join(out) or "no paths given"


def split_file(path, max_tokens=5000):
    real, text = _read(path)
    max_tokens = max(500, int(max_tokens))
    ranges, start, used = [], 1, 0
    lines = text.splitlines()
    for i, ln in enumerate(lines, 1):
        t = oc.est_tokens(ln) + 1
        if used + t > max_tokens and i > start:
            ranges.append((start, i - 1, used))
            start, used = i, 0
        used += t
    if lines:
        ranges.append((start, len(lines), used))
    return "%s: %d lines in %d range(s) of at most ~%d tokens\n%s" % (
        path, len(lines), len(ranges), max_tokens,
        "\n".join("  lines %d-%d (~%d tokens)" % r for r in ranges))


def run_checks(only="", tail_lines=40):
    _code, text = checks.run(os.getcwd(), only, int(tail_lines))
    return text


def list_tasks():
    return tasks.list_text(os.getcwd())


def run_tasks(batch="default", only=""):
    res, probs = tasks.run_batch(os.getcwd(), batch, only)
    return tasks.report(batch, res, probs)


TOOLS = {
    "list_tasks": ("List the task spec files in .harness/tasks (written by a frontier tool, see SCAFFOLD.md) and whether each is valid.",
                   mcp_lite.schema({}), list_tasks),
    "run_tasks": ("Run a batch of task specs on the home model, up to 4 in parallel. Each job runs its own check and retries by the "
                  "failure ladder. Returns a PASS/FAIL table. Failed jobs are written to .harness/blocked.md. Jobs that already passed are skipped.",
                  mcp_lite.schema({"batch": {"type": "string", "default": "default"}, "only": {"type": "string", "default": ""}}), run_tasks),
    "budget_check": ("Estimate the token cost of files before you read them, and get a reading plan.",
                     mcp_lite.schema({"paths": {"type": "array", "items": {"type": "string"}}}, ["paths"]), budget_check),
    "split_file": ("Split one big file into line ranges that each fit a token budget. Returns ranges, not text.",
                   mcp_lite.schema({"path": {"type": "string"}, "max_tokens": {"type": "integer", "default": 5000}}, ["path"]), split_file),
    "run_checks": ("Run the project's lint and tests. Returns PASS or FAIL with only the last lines of each failure.",
                   mcp_lite.schema({"only": {"type": "string", "default": ""}, "tail_lines": {"type": "integer", "default": 40}}), run_checks),
}

if __name__ == "__main__":
    mcp_lite.Server("hm", TOOLS, "Context budget helpers and the verify step. Use them before reading big files and after every task.").run()
