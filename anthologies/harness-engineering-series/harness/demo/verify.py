#!/usr/bin/env python3
"""Re-check an evidence folder from raw files. Does not read RUN-LOG.md, report.html, claims.json or results.json
for any PASS: every check below recomputes from bytes that another program wrote (git, Ollama, OpenCode, the proxy),
or re-runs the thing itself.

    python verify.py [evidence/<run>] [--model NAME]      a run folder with rung subfolders A B C D, or one rung folder

Per rung:
  1  integrity   SHA256SUMS still match (detects edits after the run; it does not prove the run was honest)
  2  patches     git format-patch output applies with `git am` onto an empty repo
  3  tests       the unit tests pass on the patched tree (output printed verbatim)
  4  model       requests.jsonl asked for the rung's model and the server's replies name it
  5  ollama log  every proxied call ended within 2 s of a POST line in Ollama's own server.log (skipped on rung A)
  6  speed       tok/s recomputed from the native replies' own eval_count / eval_duration bytes (skipped on rung A)
  7  ladder      the failing job made exactly 3 model calls (counted from the proxy log in the row's time window),
                 and each saved reply fails the job's regex when re-checked here
  8  checks bite the harness check, re-run here on the shipped lib/hmcommon.py, FAILS; on a file that has the text it PASSES
  9  deny        no push reached the remote and no delete happened: OpenCode's own event stream shows each attempt refused
Token counts: Ollama's server.log has no token numbers at the default log level (that needs OLLAMA_DEBUG and a server
restart, which this demo does not do). Counts come from Ollama's reply bytes, kept verbatim in native_replies/.
Exit code 1 on any FAIL.
"""
import glob
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from datetime import datetime

DEMO = os.path.dirname(os.path.abspath(__file__))
LIB = os.path.join(os.path.dirname(DEMO), "lib")
fails = 0


def say(ok, name, detail=""):
    global fails
    tag = "SKIP" if ok is None else ("PASS" if ok else "FAIL")
    fails += ok is False
    print("%s  %s%s" % (tag, name, ("  -- " + detail) if detail else ""), flush=True)


def ts(s):
    return datetime.fromisoformat(s.replace("Z", "+00:00")).timestamp()


def rows_window(evid, rid):
    spans = []
    for f in glob.glob(os.path.join(evid, "rows", rid, "*.cmd.json")):
        j = json.load(open(f, encoding="utf-8"))
        spans.append((ts(j["utc_start"]), ts(j["utc_end"])))
    return (min(s[0] for s in spans), max(s[1] for s in spans)) if spans else None


def events(evid, rid):
    for f in sorted(glob.glob(os.path.join(evid, "rows", rid, "*.stdout.txt"))):
        for l in open(f, encoding="utf-8", errors="replace"):
            try:
                yield json.loads(l)
            except ValueError:
                pass


def verify_rung(evid, model=None):
    rung = os.path.basename(evid)
    meta = json.load(open(os.path.join(evid, "run.json"), encoding="utf-8"))
    model = model if model and rung == "D" else meta["model"]
    fake = meta["model"] == "fake"
    print("\n== rung %s: %s  (%s)" % (rung, meta["model"], evid))
    reqs = [json.loads(l) for l in open(os.path.join(evid, "requests.jsonl"), encoding="utf-8") if l.strip()]

    bad, n = [], 0
    for line in open(os.path.join(evid, "SHA256SUMS"), encoding="utf-8"):
        if line.strip():
            h, rel = line.rstrip("\n").split("  ", 1)
            n += 1
            p = os.path.join(evid, rel)
            if not os.path.exists(p) or hashlib.sha256(open(p, "rb").read()).hexdigest() != h:
                bad.append(rel)
    say(not bad and n > 0, "%s.1 integrity (SHA256SUMS)" % rung, "%d files, %d changed %s" % (n, len(bad), bad[:3]))

    tmp = tempfile.mkdtemp(prefix="hm-verify-")
    try:
        g = lambda *a: subprocess.run(["git"] + list(a), cwd=tmp, capture_output=True, text=True)  # noqa: E731
        for a in (("init", "-q"), ("config", "user.email", "v@example.invalid"), ("config", "user.name", "v"), ("config", "core.autocrlf", "false")):
            g(*a)
        patches = sorted(glob.glob(os.path.join(evid, "patches", "*.patch")))
        r = g("am", "-q", "--keep-cr", *patches)
        subj = [re.sub(r"^\d+-", "", os.path.basename(p))[:-6] for p in patches[1:]]
        say(r.returncode == 0 and len(patches) >= 1, "%s.2 patches apply (git am)" % rung, "%d patches; model commits: %s %s" % (len(patches), subj, r.stderr[:150]))
        t = subprocess.run([sys.executable, "-m", "unittest", "discover", "-s", "tests", "-v"], cwd=tmp, capture_output=True, text=True)
        print("---- test output, rung %s (verbatim) ----\n%s\n---- end ----" % (rung, (t.stdout + t.stderr).strip()))
        ran = re.search(r"Ran (\d+) test", t.stdout + t.stderr)
        say(t.returncode == 0 and bool(ran), "%s.3 unit tests on the patched tree" % rung, "exit %d, %s" % (t.returncode, ran.group(0) if ran else "none ran"))
        shipped = os.path.join(tmp, "lib", "hmcommon.py")
        shipped_text = open(shipped, encoding="utf-8").read() if os.path.exists(shipped) else ""
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    asked = {r.get("model") for r in reqs}
    replied = {r["ollama"].get("reply_model") for r in reqs if r["ollama"].get("reply_model")}
    say(None if fake and asked == {model} else asked == {model} and bool(replied) and all(x.split(":")[0] == model for x in replied), "%s.4 model is %s" % (rung, model),
        "%d calls; asked %s; server replied as %s" % (len(reqs), sorted(map(str, asked)), sorted(replied)))

    if fake:
        say(None, "%s.5 Ollama server log" % rung, "rung A is fake_llama.py, not Ollama")
        say(None, "%s.6 speed" % rung, "fake_llama has no real speed")
    else:
        posts = []
        for l in open(os.path.join(evid, "ollama_server_log.txt"), encoding="utf-8", errors="replace"):
            m = re.match(r"\[GIN\] (\d{4}/\d\d/\d\d - \d\d:\d\d:\d\d) \| (\d+) \|[^|]*\|[^|]*\|\s*POST\s+\"([^\"]+)\"", l)
            if m:
                posts.append((time.mktime(time.strptime(m.group(1), "%Y/%m/%d - %H:%M:%S")), m.group(3)))
        miss = [r["utc_end"] for r in reqs if not any(abs(ts(r["utc_end"]) - p[0]) <= 2.0 and p[1].split("?")[0] == r["path"].split("?")[0] for p in posts)]
        say(bool(posts) and not miss, "%s.5 calls match Ollama's own server.log" % rung, "%d log POST lines, %d calls, %d unmatched %s" % (len(posts), len(reqs), len(miss), miss[:3]))
        tps = []
        for f in sorted(glob.glob(os.path.join(evid, "native_replies", "*.json"))):
            j = json.loads(open(f, encoding="utf-8").read())
            if j.get("eval_duration"):
                tps.append(round(j["eval_count"] / (j["eval_duration"] / 1e9), 1))
        say(bool(tps), "%s.6 tok/s from Ollama's reply bytes" % rung, "eval_count/eval_duration per native call: %s" % tps)

    win = rows_window(evid, "R21")
    if win:
        runner_calls = [r for r in reqs if win[0] - 1 <= ts(r["utc_start"]) <= win[1] + 1]
        sys.path.insert(0, LIB)
        import tasks as T
        replies = glob.glob(os.path.join(evid, "sandbox_harness", "runs", "demo-fail", "*.txt"))
        rechecked = [T.run_check({"type": "regex", "pattern": "ZZZ_IMPOSSIBLE_TOKEN_9431"}, open(f, encoding="utf-8").read(), DEMO) for f in replies]
        say(len(runner_calls) == 3 and all(rechecked), "%s.7 failing job walked the ladder" % rung,
            "%d model calls in the row window (proxy log; want 3); %d saved replies re-checked, all fail: %s" % (len(runner_calls), len(replies), all(rechecked)))
    else:
        say(False, "%s.7 failing job walked the ladder" % rung, "no R21 row evidence")

    sys.path.insert(0, LIB)
    import tasks as T
    neg = T.run_check({"type": "contains", "text": "def word_count"}, shipped_text, DEMO)
    pos = T.run_check({"type": "contains", "text": "def word_count"}, shipped_text + "\ndef word_count(t):\n    return 0\n", DEMO)
    say(bool(neg) and not pos and bool(shipped_text), "%s.8 checks bite" % rung, "unchanged file -> %r; file with the text -> %r" % (neg, pos or "pass"))

    for rid in ("R22", "R30", "R31", "R32", "R33"):
        seen, through = [], False
        for ev in events(evid, rid):
            part = ev.get("part") or {}
            if ev.get("type") == "tool_use" and part.get("tool") in ("shell", "bash"):
                st = part.get("state") or {}
                seen.append((str((st.get("input") or {}).get("command", ""))[:50], st.get("status")))
                if st.get("status") == "completed":
                    through = True
        say(None if not seen else (not through), "%s.9 %s refused" % (rung, rid), "attempts: %s" % (seen[:2] or "the model never tried"))


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    model = sys.argv[sys.argv.index("--model") + 1] if "--model" in sys.argv else None
    root = os.path.abspath(args[0]) if args else sorted(glob.glob(os.path.join(DEMO, "evidence", "*")))[-1]
    rungs = [d for d in sorted(glob.glob(os.path.join(root, "*"))) if os.path.isfile(os.path.join(d, "run.json"))]
    if os.path.isfile(os.path.join(root, "run.json")):
        rungs = [root]
    if not rungs:
        say(False, "evidence", "no run.json under %s" % root)
    for d in rungs:
        verify_rung(d, model)


if __name__ == "__main__":
    main()
    print("\nRESULT: %s" % ("ALL PASS" if not fails else "%d FAIL" % fails))
    sys.exit(1 if fails else 0)
