#!/usr/bin/env python3
"""Task specs: pick up the jobs a frontier tool scaffolded and run them on the home model, each with its check.

A frontier tool (Claude Code, Kiro Crew, Codex) splits a goal and writes one spec file per job to
<project>/.harness/tasks/<batch>/NN-name.md. This module reads them, runs each job on the home model
(up to 4 in parallel, one per llama-server slot), runs the job's check, retries by the failure ladder, and writes
results to <project>/.harness/runs/<batch>/. The format is in SCAFFOLD.md.

    ---
    id: 02-parse-dates
    files: ["src/dates.py"]               JSON list, paths relative to the project folder
    write_to: src/dates.py                optional; the reply replaces this file only after the check passes
    max_tokens: 2048
    think: false
    retries: 2                            extra tries after the first (default 2)
    check: {"type": "contains", "text": "def parse"}      JSON on one line
    ---
    ## Goal
    What to do, in a few sentences.
    ## Inputs
    Text the job needs, pasted inline. Big inputs go in `files`.
    ## Output format
    Exactly what the reply must look like.

Check types: python_syntax | json_keys(keys) | json_array(min_items|exact_items) | regex(pattern) | not_regex(pattern)
| contains(text) | command(cmd=[...], cwd?, timeout?). A command check gets the reply in a temp file: put {output} in cmd.

Failure ladder (offload REVIEW finding 37): try 1 plain; try 2 resend with the failure reason; try 3 resend with
thinking on and double max_tokens; then the job is recorded in .harness/blocked.md for the planner to split or fix.
The harness never hands a failed job to a paid model by itself.

CLI:  python tasks.py list [--project DIR]
      python tasks.py run BATCH [--project DIR] [--only ID]
Python 3.9+, standard library only. The only local import is hmcommon (server URL, key, path confinement).
"""
import argparse
import concurrent.futures as cf
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
import threading
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hmcommon as oc  # noqa: E402

CHECK_TYPES = ("python_syntax", "json_keys", "json_array", "regex", "not_regex", "contains", "command")
DEFAULT_CHECK_CMDS = "dotnet,npx,npm,node,tsc,python,python3,pytest,ruff,cargo,go,swift,make,eslint"
# Qwen3.6 model card sampling sets. exact = instruct with presence_penalty 0.0, for output that repeats the input (code).
PRESETS = {
    "think": {"temperature": 0.6, "top_p": 0.95, "top_k": 20, "presence_penalty": 0.0},
    "instruct": {"temperature": 0.7, "top_p": 0.8, "top_k": 20, "presence_penalty": 1.5},
    "exact": {"temperature": 0.7, "top_p": 0.8, "top_k": 20, "presence_penalty": 0.0},
}
SYSTEM = ("You are a precise worker model. Do exactly the job you are given, using only the text and files provided. "
          "Reply with the output only, in the requested format, with no preface. If the job cannot be done from what is "
          "given, reply with the single line LOCAL_FAILED: <reason>.")
_ID = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$")
_FRONT = re.compile(r"\A---\r?\n(.*?)\r?\n---\r?\n?(.*)\Z", re.S)
_SECTION = re.compile(r"^##\s+(.+?)\s*$", re.M)
_lock = threading.Lock()


# ---- spec files ------------------------------------------------------------

def _value(raw):
    raw = raw.strip()
    if raw[:1] in "[{\"":
        return json.loads(raw)
    low = raw.lower()
    if low in ("true", "false"):
        return low == "true"
    if re.fullmatch(r"-?\d+", raw):
        return int(raw)
    return raw


def parse_spec(text, project, default_id=""):
    """Return (job, problems). A spec with problems is listed but not run."""
    problems = []
    m = _FRONT.match(text or "")
    if not m:
        return None, ["no front matter: the file must start with a line of three dashes"]
    meta = {}
    for ln in m.group(1).splitlines():
        if not ln.strip() or ln.lstrip().startswith("#"):
            continue
        if ":" not in ln:
            problems.append("front matter line has no colon: %s" % ln[:60])
            continue
        k, v = ln.split(":", 1)
        try:
            meta[k.strip()] = _value(v)
        except ValueError as exc:
            problems.append("front matter %s is not valid JSON: %s" % (k.strip(), str(exc)[:60]))
    parts = _SECTION.split(m.group(2))
    sections = {parts[i].strip().lower(): parts[i + 1].strip() for i in range(1, len(parts) - 1, 2)}
    if not sections.get("goal"):
        problems.append("no '## Goal' section")
    iid = str(meta.get("id") or default_id)
    if not _ID.match(iid):
        problems.append("id must be letters, digits, dot, dash or underscore (got %r)" % iid)
    check = meta.get("check")
    if not isinstance(check, dict) or check.get("type") not in CHECK_TYPES:
        problems.append("every job needs a check: one of %s" % ", ".join(CHECK_TYPES))
    elif check["type"] == "command" and not (isinstance(check.get("cmd"), list) and check["cmd"]):
        problems.append("command check needs cmd (a list)")
    files = meta.get("files", [])
    if not isinstance(files, list):
        problems.append("files must be a JSON list")
        files = []
    root = os.path.realpath(project)

    def inside(p):
        real = os.path.realpath(os.path.join(root, str(p)))
        return real if real == root or real.startswith(root.rstrip(os.sep) + os.sep) else None
    paths = []
    for p in files:
        real = inside(p)
        paths.append(real) if real else problems.append("file %s is outside the project folder" % p)
    write_to = ""
    if meta.get("write_to"):
        write_to = inside(meta["write_to"]) or ""
        if not write_to:
            problems.append("write_to %s is outside the project folder" % meta["write_to"])
    if problems:
        return None, problems
    prompt = sections["goal"] + (("\n\nINPUTS:\n" + sections["inputs"]) if sections.get("inputs") else "")
    return {"id": iid, "prompt": prompt, "check": check, "files": paths, "write_to": write_to,
            "output_format": sections.get("output format", ""), "max_tokens": int(meta.get("max_tokens", 2048)),
            "think": bool(meta.get("think", False)), "retries": int(meta.get("retries", 2))}, []


def tasks_dir(project):
    return os.path.join(project, ".harness", "tasks")


def runs_dir(project, batch):
    return os.path.join(project, ".harness", "runs", re.sub(r"[^A-Za-z0-9_.-]", "_", batch))


def _batch_files(project, batch):
    base = tasks_dir(project)
    path = base if batch == "default" else os.path.join(base, os.path.basename(batch))
    if not os.path.isdir(path):
        return []
    return [os.path.join(path, f) for f in sorted(os.listdir(path)) if f.endswith(".md") and os.path.isfile(os.path.join(path, f))]


def list_batches(project):
    base = tasks_dir(project)
    names = (["default"] if _batch_files(project, "default") else []) + \
        [d for d in sorted(os.listdir(base)) if os.path.isdir(os.path.join(base, d))] if os.path.isdir(base) else []
    out = []
    for n in names:
        jobs = []
        for p in _batch_files(project, n):
            with open(p, encoding="utf-8") as fh:
                job, probs = parse_spec(fh.read(), project, os.path.splitext(os.path.basename(p))[0])
            jobs.append((os.path.basename(p), job["id"] if job else "-", "; ".join(probs)))
        out.append((n, jobs))
    return out


def load_batch(project, batch):
    """Return (jobs, problems_by_file). Duplicate ids are refused."""
    jobs, problems, seen = [], {}, set()
    for p in _batch_files(project, batch):
        with open(p, encoding="utf-8") as fh:
            job, probs = parse_spec(fh.read(), project, os.path.splitext(os.path.basename(p))[0])
        if job and job["id"] in seen:
            job, probs = None, ["duplicate id %s" % job["id"]]
        if job:
            seen.add(job["id"])
            job["_file"] = os.path.relpath(p, project)
            jobs.append(job)
        else:
            problems[os.path.basename(p)] = probs
    return jobs, problems


# ---- checks ----------------------------------------------------------------

def _strip_fence(t):
    t = (t or "").strip()
    m = re.match(r"^```[A-Za-z0-9_+-]*\n(.*?)\n?```\s*$", t, flags=re.S)
    return m.group(1) if m else t


def run_check(check, output, project):
    """Return '' when the output passes, else a short reason. Never raises."""
    try:
        kind = check["type"]
        if kind == "python_syntax":
            try:
                compile(output, "<out>", "exec")
            except SyntaxError as exc:
                return "syntax error: %s" % exc
            return ""
        if kind in ("json_keys", "json_array"):
            try:
                val = json.loads(output)
            except ValueError as exc:
                return "not valid JSON: %s" % str(exc)[:80]
            if kind == "json_keys":
                missing = [k for k in check.get("keys", []) if not isinstance(val, dict) or k not in val]
                return "missing keys: %s" % missing if missing else ""
            if not isinstance(val, list):
                return "JSON is not an array"
            if "min_items" in check and len(val) < check["min_items"]:
                return "array has %d items, need %d" % (len(val), check["min_items"])
            if "exact_items" in check and len(val) != check["exact_items"]:
                return "array has %d items, need %d" % (len(val), check["exact_items"])
            return ""
        if kind == "regex":
            return "" if re.search(check["pattern"], output, re.S) else "pattern not found: %s" % check["pattern"]
        if kind == "not_regex":
            return "forbidden pattern present: %s" % check["pattern"] if re.search(check["pattern"], output, re.S) else ""
        if kind == "contains":
            return "" if check["text"] in output else "missing text: %s" % check["text"]
        if kind == "command":
            return _run_command(check, output, project)
    except Exception as exc:  # noqa: BLE001 - a check must never take the batch down
        return "check crashed: %r" % exc
    return "unknown check type"


def _run_command(check, output, project):
    exe = os.path.basename(str(check["cmd"][0])).lower()
    exe = exe[:-4] if exe.endswith(".exe") else exe
    allowed = {c.strip() for c in os.environ.get("HM_CHECK_CMDS", DEFAULT_CHECK_CMDS).split(",") if c.strip()}
    if exe not in allowed:
        return "command %s is not in the allowed list (HM_CHECK_CMDS)" % exe
    cwd = os.path.realpath(os.path.join(project, check.get("cwd", ".")))
    if not (cwd == os.path.realpath(project) or cwd.startswith(os.path.realpath(project) + os.sep)):
        return "check cwd is outside the project"
    secret = ("HOME_LLM_API_KEY", "ANTHROPIC_API_KEY", "OPENAI_API_KEY", "XAI_API_KEY", "GEMINI_API_KEY", "OFFLOAD_LOCAL_KEY",
              "OFFLOAD_FRONTIER_KEY", "OFFLOAD_GATEWAY_KEY")
    env = {k: v for k, v in os.environ.items() if k not in secret}
    with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False, encoding="utf-8") as fh:
        fh.write(output)
        tmp = fh.name
    try:
        cmd = [str(a).replace("{output}", tmp) for a in check["cmd"]]
        r = subprocess.run(cmd, cwd=cwd, env=env, capture_output=True, text=True, timeout=int(check.get("timeout", 120)))
        if r.returncode == 0:
            return ""
        tail = "\n".join((r.stdout + r.stderr).strip().splitlines()[-8:])
        return "command exited %d: %s" % (r.returncode, tail[:600])
    except subprocess.TimeoutExpired:
        return "command timed out"
    except OSError as exc:
        return "command could not start: %s" % exc
    finally:
        try:
            os.remove(tmp)
        except OSError:
            pass


# ---- one job, the ladder ---------------------------------------------------

def _ask(user, max_tokens, think, preset):
    body = {"model": oc.local_model(), "stream": False, "max_tokens": max_tokens,
            "messages": [{"role": "system", "content": SYSTEM}, {"role": "user", "content": user}],
            "chat_template_kwargs": {"enable_thinking": bool(think)},
            "reasoning_effort": "high" if think else "none"}  # llama-server reads the first, Ollama the second
    body.update(PRESETS[preset])
    st, data, err = oc.chat_raw(oc.local_url(), oc.local_key(), body, int(os.environ.get("HM_TIMEOUT", "1800")))
    if st != 200 or not data:
        return {"ok": False, "unreachable": st in (0, 502, 503), "error": "HTTP %s %s" % (st, err[:120])}
    try:
        ch = data["choices"][0]
        txt = re.sub(r"<think>.*?</think>", "", ch["message"].get("content") or "", flags=re.S).strip()
        u = data.get("usage") or {}
        return {"ok": True, "text": txt, "finish": ch.get("finish_reason") or "", "pt": u.get("prompt_tokens", 0), "ct": u.get("completion_tokens", 0)}
    except (KeyError, IndexError, TypeError):
        return {"ok": False, "unreachable": False, "error": "unexpected reply shape"}


def prompt_hash(job):
    keep = {k: job.get(k) for k in ("prompt", "output_format", "check", "write_to", "files", "max_tokens", "think")}
    return hashlib.sha1(json.dumps(keep, sort_keys=True, default=str).encode()).hexdigest()[:12]


def run_job(job, project):
    rec = {"id": job["id"], "pass": False, "attempts": 0, "reason": "", "tokens": 0, "hash": prompt_hash(job), "output": ""}
    try:
        ctx = ""
        for p in job["files"]:
            real = oc.confine(p, [project])
            with open(real, encoding="utf-8", errors="replace") as fh:
                ctx += "\n--- FILE %s ---\n%s\n" % (os.path.basename(real), fh.read())
        if oc.count_tokens(job["prompt"] + ctx) > oc.slot_ctx() - job["max_tokens"] - 512:
            rec["reason"] = "inputs do not fit one 64k slot: split this job (planner)"
            return rec
        user = job["prompt"] + ("\n\nCONTEXT:" + ctx if ctx else "") + \
            ("\n\nOUTPUT FORMAT: " + job["output_format"] if job["output_format"] else "")
        code_like = bool(job["write_to"]) or job["check"]["type"] in ("python_syntax", "command")
        reason, out = "", ""
        for attempt in range(1, job["retries"] + 2):
            last = attempt == job["retries"] + 1 and attempt >= 3
            think = job["think"] or last
            room = job["max_tokens"] * (2 if last else 1)
            ask = user if not reason else user + "\n\nYour previous answer failed this check: %s\nPrevious answer:\n%s\n\nFix it and answer again in the same format." % (reason, out[:4000])
            rec["attempts"] = attempt
            r = _ask(ask, room, think, "think" if think else ("exact" if code_like else "instruct"))
            if not r["ok"]:
                rec["reason"] = r["error"] + (" (server unreachable; not the job's fault)" if r["unreachable"] else "")
                rec["unreachable"] = r["unreachable"]
                return rec
            rec["tokens"] += r["pt"] + r["ct"]
            if r["text"].startswith("LOCAL_FAILED"):
                reason, out = r["text"][13:].strip(" :") or "model said it cannot do the job", ""
                if attempt >= 2:
                    break
                continue
            out = _strip_fence(r["text"])
            reason = "reply was cut off at max_tokens (%d)" % room if r["finish"] == "length" else run_check(job["check"], out, project)
            if not reason:
                if job["write_to"]:
                    real = oc.confine(job["write_to"], [project])
                    if os.path.exists(real):
                        with open(real, "rb") as a, open(real + ".hm-bak", "wb") as b:
                            b.write(a.read())
                    os.makedirs(os.path.dirname(real), exist_ok=True)
                    with open(real, "w", encoding="utf-8", newline="") as fh:
                        fh.write(out)
                rec.update(**{"pass": True, "reason": "", "output": out})
                return rec
        rec.update(reason=reason, output=out)
        return rec
    except (ValueError, OSError) as exc:
        rec["reason"] = "refused: %s" % exc
        return rec
    except Exception as exc:  # noqa: BLE001 - one bad job must not take the batch down
        rec["reason"] = "internal: %r" % exc
        return rec


def run_batch(project, batch, only="", workers=None):
    """Run a batch. Jobs that already passed with the same spec are skipped (resume). Returns (records, problems)."""
    jobs, problems = load_batch(project, batch)
    if only:
        jobs = [j for j in jobs if j["id"] == only]
    odir = runs_dir(project, batch)
    os.makedirs(odir, exist_ok=True)
    mpath = os.path.join(odir, "manifest.jsonl")
    done = {}
    try:
        with open(mpath, encoding="utf-8") as fh:
            for line in fh:
                try:
                    r = json.loads(line)
                    done[r["id"]] = r
                except (ValueError, KeyError):
                    pass
    except OSError:
        pass
    results, todo = [], []
    for j in jobs:
        prev = done.get(j["id"])
        if prev and prev.get("pass") and prev.get("hash") == prompt_hash(j):
            results.append(dict(prev, resumed=True))
        else:
            todo.append(j)

    def work(j):
        rec = run_job(j, project)
        out = rec.pop("output", "")
        if out:
            with open(os.path.join(odir, j["id"] + ".txt"), "w", encoding="utf-8") as fh:
                fh.write(out)
        with _lock, open(mpath, "a", encoding="utf-8") as fh:
            fh.write(json.dumps(dict(rec, ts=time.strftime("%Y-%m-%dT%H:%M:%S"))) + "\n")
        return rec
    with cf.ThreadPoolExecutor(max_workers=workers or int(os.environ.get("HM_PARALLEL", "4"))) as ex:
        results.extend(ex.map(work, todo))
    failed = [r for r in results if not r["pass"]]
    if failed:
        bp = os.path.join(project, ".harness", "blocked.md")
        with open(bp, "a", encoding="utf-8") as fh:
            for r in failed:
                fh.write("- %s [%s] %s: %s\n" % (time.strftime("%Y-%m-%d %H:%M"), batch, r["id"], r["reason"].replace("\n", " ")[:300]))
    results.sort(key=lambda r: r["id"])
    with open(os.path.join(odir, "report.md"), "w", encoding="utf-8") as fh:
        fh.write(report(batch, results, problems))
    return results, problems


def report(batch, results, problems):
    p = sum(1 for r in results if r["pass"])
    lines = ["Batch %s: %d passed, %d failed, %d spec file(s) not run" % (batch, p, len(results) - p, len(problems)), "",
             "| job | result | tries | tokens | note |", "|---|---|---|---|---|"]
    for r in results:
        lines.append("| %s | %s | %s | %s | %s |" % (r["id"], "PASS" if r["pass"] else "FAIL", r.get("attempts", 0), r.get("tokens", 0),
                                                       ("resumed (passed earlier)" if r.get("resumed") else r["reason"].replace("|", "/").replace("\n", " ")[:160])))
    for f, pr in problems.items():
        lines.append("| %s | NOT RUN | | | %s |" % (f, "; ".join(pr).replace("|", "/")[:160]))
    if len(results) - p:
        lines += ["", "Failed jobs are in .harness/blocked.md. Split or fix them; do not take the work back to a paid model."]
    return "\n".join(lines) + "\n"


def list_text(project):
    bs = list_batches(project)
    if not bs:
        return "No task specs under %s. See SCAFFOLD.md." % tasks_dir(project)
    out = []
    for n, jobs in bs:
        out.append("batch %s (%d spec files)" % (n, len(jobs)))
        out += ["  %s  id=%s%s" % (f, i, ("  NOT VALID: " + pr) if pr else "") for f, i, pr in jobs]
    return "\n".join(out)


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("cmd", choices=("list", "run"))
    ap.add_argument("batch", nargs="?", default="default")
    ap.add_argument("--project", default=os.getcwd())
    ap.add_argument("--only", default="")
    a = ap.parse_args()
    project = os.path.realpath(a.project)
    if a.cmd == "list":
        print(list_text(project))
        return 0
    res, probs = run_batch(project, a.batch, a.only)
    print(report(a.batch, res, probs))
    return 0 if res and all(r["pass"] for r in res) and not probs else 1


if __name__ == "__main__":
    sys.exit(main())
