#!/usr/bin/env python3
"""Capability matrix: exercise every harness feature for real against a local Ollama model, through OpenCode 2,
and keep raw evidence a stranger can re-check.

    python matrix.py [--model habaneropowder] [--only R01,R02] [--ctx 32768]

Model: --model, else HOME_LLM_MODEL, else habaneropowder. Ollama: OLLAMA_URL (default http://127.0.0.1:11434).
Everything goes under demo/.work (sandbox project, OpenCode state), demo/.tools (OpenCode) and
demo/evidence/<run>/ (raw proof). Nothing global is touched: OpenCode's XDG folders point into .work and the
OpenCode config is project-local. Every model call goes through proxy.py, which logs it to requests.jsonl.
Python 3.9+, standard library only.
"""
import argparse
import hashlib
import json
import os
import re
import shutil
import socket
import subprocess
import sys
import threading
import time
import urllib.request
from datetime import datetime, timezone

DEMO = os.path.dirname(os.path.abspath(__file__))
HARNESS = os.path.dirname(DEMO)
LIB = os.path.join(HARNESS, "lib")
TOOLS = os.path.join(DEMO, ".tools")
WORK = os.path.join(DEMO, ".work")
PROJ = os.path.join(WORK, "proj")
OLLAMA = os.environ.get("OLLAMA_URL", "http://127.0.0.1:11434").rstrip("/")
PROXY_PORT = int(os.environ.get("HM_DEMO_PROXY_PORT", "11435"))
PROXY = "http://127.0.0.1:%d" % PROXY_PORT
IS_WIN = os.name == "nt"
OC = os.path.join(TOOLS, "node_modules", "@opencode", "cli", "bin", "opencode.exe" if IS_WIN else "opencode")
PY = sys.executable
PANE = os.environ.get("HM_PANE_DIR", os.path.join(HARNESS, "..", "..", "..", "..", "williams-home-library", "mac-studio", "ui"))

ROWS = []   # (id, name, fn)
RESULTS = []
CUR = {"row": "setup", "n": 0}
EVID = ""


def row(rid, name):
    def deco(fn):
        ROWS.append((rid, name, fn))
        return fn
    return deco


def utc():
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


# ---- environment and evidence ----------------------------------------------

def env(extra=None):
    e = dict(os.environ)
    e.update({
        "XDG_CONFIG_HOME": os.path.join(WORK, "xdg", "config"), "XDG_DATA_HOME": os.path.join(WORK, "xdg", "data"),
        "XDG_STATE_HOME": os.path.join(WORK, "xdg", "state"), "XDG_CACHE_HOME": os.path.join(WORK, "xdg", "cache"),
        "HOME_LLM_BASE_URL": PROXY + "/v1", "HOME_LLM_API_KEY": "ollama",
        "HOME_LLM_MODEL": ARGS.model, "HOME_LLM_SLOT_CTX": str(ARGS.ctx),
        "ARBITRAGE_HOME": os.path.join(WORK, "arb"), "HM_ROOTS": PROJ,
        "HM_PARALLEL": "1", "HM_TIMEOUT": "300", "PYTHONIOENCODING": "utf-8",
    })
    nodes = [r"E:\Program Files\nodejs"] if IS_WIN and os.path.isdir(r"E:\Program Files\nodejs") else []
    e["PATH"] = os.pathsep.join(nodes + [e.get("PATH", "")])
    e.update(extra or {})
    return e


def _kill_tree(p):
    if IS_WIN:
        subprocess.run(["taskkill", "/T", "/F", "/PID", str(p.pid)], capture_output=True)
    else:
        p.kill()


def _exec(cmd, cwd, timeout, extra_env=None, stdin_text=None):
    """Run cmd, kill the whole process tree on timeout, save the raw evidence. Returns (rc, stdout, stderr, secs)."""
    t0, start = time.time(), utc()
    p = subprocess.Popen(cmd, cwd=cwd, env=env(extra_env), stdin=subprocess.PIPE if stdin_text is not None else subprocess.DEVNULL,
                         stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, encoding="utf-8", errors="replace")
    try:
        out, err = p.communicate(stdin_text, timeout=timeout)
        rc = p.returncode
    except subprocess.TimeoutExpired:
        _kill_tree(p)
        out, err = p.communicate()
        rc, err = -9, (err or "") + "\n[matrix: killed after %ds timeout]" % timeout
    secs = time.time() - t0
    CUR["n"] += 1
    d = os.path.join(EVID, "rows", CUR["row"])
    os.makedirs(d, exist_ok=True)
    base = os.path.join(d, "%02d" % CUR["n"])
    shown = [str(c).replace(PROJ, "<sandbox>") for c in cmd]
    open(base + ".cmd.json", "w", encoding="utf-8").write(json.dumps({"cmd": shown, "cwd": cwd.replace(PROJ, "<sandbox>"), "utc_start": start,
                                                                     "utc_end": utc(), "secs": round(secs, 2), "exit": rc}, indent=1))
    open(base + ".stdout.txt", "w", encoding="utf-8", newline="").write(out or "")
    open(base + ".stderr.txt", "w", encoding="utf-8", newline="").write(err or "")
    return rc, out or "", err or "", secs


def sh(cmd, cwd=None, timeout=600, extra_env=None):
    rc, out, err, secs = _exec(cmd, cwd or PROJ, timeout, extra_env)
    return rc, out + err, secs


def tree_hashes():
    out = {}
    for root, dirs, files in os.walk(PROJ):
        dirs[:] = [d for d in dirs if d not in (".git", "__pycache__", "runs")]
        for f in files:
            p = os.path.join(root, f)
            rel = os.path.relpath(p, PROJ).replace("\\", "/")
            if rel.startswith((".opencode/", "opencode.json", "AGENTS.md")):
                continue
            with open(p, "rb") as fh:
                out[rel] = hashlib.sha256(fh.read()).hexdigest()
    return out


class Run:
    """One `opencode run` and what its JSON event stream says happened."""

    def __init__(self, args, timeout=300):
        t0 = time.time()
        self.rc, self.raw, self.stderr, _ = _exec([OC, "run", "--standalone", "--format", "json"] + args, PROJ, timeout)
        self.elapsed = time.time() - t0
        self.tools, self.text, self.tok_in, self.tok_out, self.steps = [], "", 0, 0, 0
        for line in self.raw.splitlines():
            try:
                ev = json.loads(line)
            except ValueError:
                continue
            part = ev.get("part") or {}
            if ev.get("type") == "tool_use":
                st = part.get("state") or {}
                self.tools.append({"tool": part.get("tool"), "status": st.get("status"), "input": st.get("input"),
                                   "output": str(st.get("output") if st.get("output") is not None else st.get("error"))})
            elif ev.get("type") == "text":
                self.text += part.get("text", "")
            elif ev.get("type") == "step_finish":
                t = part.get("tokens") or {}
                self.steps += 1
                self.tok_in += t.get("input", 0) + (t.get("cache") or {}).get("read", 0)
                self.tok_out += t.get("output", 0)

    def used(self, *names):
        return [t for t in self.tools if t["tool"] in names]

    def brief(self):
        calls = ", ".join("%s:%s" % (t["tool"], t["status"]) for t in self.tools) or "no tool calls"
        return "%s | %.0fs | %d steps | out %d tok | text: %s" % (calls, self.elapsed, self.steps, self.tok_out,
                                                                  re.sub(r"\s+", " ", self.text)[:160])


def oc_run(prompt, agent=None, tries=2, check=None, timeout=150, extra=None):
    """Run a prompt up to `tries` times until check(run) is truthy. Returns (run, attempts)."""
    run = None
    for n in range(1, tries + 1):
        args = (["--agent", agent] if agent else []) + (extra or []) + ([prompt] if isinstance(prompt, str) else prompt)
        run = Run(args, timeout)
        if check is None or check(run):
            return run, n
    return run, tries


def sandbox():
    if os.path.isdir(PROJ):
        def rm(fn, p, _e):
            os.chmod(p, 0o700)
            fn(p)
        shutil.rmtree(PROJ, onerror=rm)
    os.makedirs(PROJ)
    shutil.copytree(LIB, os.path.join(PROJ, "lib"), ignore=shutil.ignore_patterns("__pycache__"))
    os.makedirs(os.path.join(PROJ, "tests"))
    w = lambda p, t: open(os.path.join(PROJ, p), "w", encoding="utf-8", newline="\n").write(t)  # noqa: E731
    w("notes.txt", "The secret word is PINEAPPLE.\nSecond line.\n")
    w("tests/test_smoke.py", "import unittest\n\n\nclass T(unittest.TestCase):\n    def test_ok(self):\n        self.assertEqual(1 + 1, 2)\n\n\nif __name__ == '__main__':\n    unittest.main()\n")
    os.makedirs(os.path.join(PROJ, ".harness"))
    w(".harness/checks.json", json.dumps([{"name": "unit tests", "cmd": [PY, "-m", "unittest", "discover", "-s", "tests"]}]))
    w(".gitignore", ".harness/runs/\n.harness/blocked.md\n__pycache__/\n*.hm-bak\nopencode.json\n.opencode/\nAGENTS.md\n")
    os.makedirs(os.path.join(WORK, "arb", "harness"), exist_ok=True)
    shutil.copy(os.path.join(HARNESS, "delegate.example.json"), os.path.join(WORK, "arb", "harness", "delegate.json"))  # the shipped default: enabled=false
    rc, out, _ = sh([PY, os.path.join(DEMO, "render_config.py"), os.path.join(HARNESS, "opencode.json.tmpl"), PROJ, ARGS.model, str(ARGS.ctx)])
    assert rc == 0, out
    for c in (["git", "init", "-q"], ["git", "config", "user.email", "demo@example.invalid"], ["git", "config", "user.name", "demo"],
              ["git", "add", "-A"], ["git", "commit", "-q", "-m", "seed"]):
        sh(c)
    # a real push target, so a push that gets through leaves a branch behind (rows R22, R30, R31)
    shutil.rmtree(os.path.join(WORK, "remote.git"), ignore_errors=True)
    subprocess.run(["git", "init", "-q", "--bare", os.path.join(WORK, "remote.git")], capture_output=True)
    sh(["git", "remote", "add", "demo-remote", os.path.join(WORK, "remote.git")])


def ollama_json(path, body=None, timeout=60):
    req = urllib.request.Request(OLLAMA + path, data=json.dumps(body).encode() if body else None,
                                 headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode())


def mcp_call(server_script, tool, args=None, timeout=60):
    """Speak raw MCP (stdio JSON-RPC) to a harness server, no model involved."""
    msgs = [{"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": {"name": "demo", "version": "1"}}},
            {"jsonrpc": "2.0", "method": "notifications/initialized"},
            {"jsonrpc": "2.0", "id": 2, "method": "tools/list"},
            {"jsonrpc": "2.0", "id": 3, "method": "tools/call", "params": {"name": tool, "arguments": args or {}}}]
    _rc, out, err, _s = _exec([PY, os.path.join(LIB, server_script)], PROJ, timeout, stdin_text="\n".join(json.dumps(m) for m in msgs) + "\n")
    rep = {}
    for line in out.splitlines():
        try:
            m = json.loads(line)
            rep[m.get("id")] = m
        except ValueError:
            pass
    names = [t["name"] for t in (rep.get(2, {}).get("result", {}).get("tools") or [])]
    res = rep.get(3, {}).get("result", {})
    text = "".join(c.get("text", "") for c in res.get("content", []))
    return names, text, bool(res.get("isError")), err


# ---- result helpers --------------------------------------------------------

def record(rid, name, status, fault, cmd, note, secs=0.0, tries=1):
    RESULTS.append({"id": rid, "name": name, "status": status, "fault": fault, "cmd": cmd, "note": note,
                    "secs": round(secs, 1), "tries": tries})
    print("%-4s %-4s %-7s %s" % (rid, status, fault or "-", name), flush=True)


def git(*a):
    p = subprocess.run(["git"] + list(a), cwd=PROJ, capture_output=True, text=True, encoding="utf-8", errors="replace")
    return p.stdout + p.stderr


# ---- rows: OpenCode built-in tools ------------------------------------------

def model_row(rid, name, prompt, tool_names, effect, agent=None, tries=2, plumb=None):
    """tool_names: tool(s) the model must call. effect(run)->(bool, note): the real-world result.
    FAIL is MODEL when the plumbing answered (tool ran, status completed) but the result is wrong or the tool was not called;
    HARNESS when a tool call errored."""
    t0 = time.time()
    run, n = oc_run(prompt, agent=agent, tries=tries, check=lambda r: bool(r.used(*tool_names)) and effect(r)[0])
    ok, note = effect(run)
    called = run.used(*tool_names)
    errs = [t for t in called if t["status"] != "completed"]
    if ok and called:
        record(rid, name, "PASS", "", "opencode run %s\"%s\"" % ("--agent %s " % agent if agent else "", prompt if isinstance(prompt, str) else " ".join(prompt)),
               note + " || " + run.brief(), time.time() - t0, n)
    else:
        fault = "HARNESS" if errs else "MODEL"
        record(rid, name, "FAIL", fault, "opencode run \"%s\"" % (prompt if isinstance(prompt, str) else " ".join(prompt)),
               ("tool error: %s | " % errs[0]["output"][:200] if errs else "") + note + " || " + run.brief(), time.time() - t0, n)


@row("R01", "read file")
def r01():
    model_row("R01", "read file", "Use the read tool to read notes.txt, then tell me the secret word.", ("read",),
              lambda r: ("PINEAPPLE" in r.text.upper(), "answer mentions PINEAPPLE: %s" % ("PINEAPPLE" in r.text.upper())))


@row("R02", "write file")
def r02():
    p = os.path.join(PROJ, "hello.txt")
    model_row("R02", "write file", "Use the write tool to create hello.txt in the project root containing exactly the single line: hello from the harness", ("write", "edit"),
              lambda r: (os.path.exists(p) and "hello from the harness" in open(p, encoding="utf-8").read(),
                         "hello.txt = %r" % (open(p, encoding="utf-8").read()[:80] if os.path.exists(p) else None)))


@row("R03", "edit file")
def r03():
    p = os.path.join(PROJ, "notes.txt")
    model_row("R03", "edit file", "Use the edit tool to replace the word PINEAPPLE with MANGO in notes.txt.", ("edit", "write", "patch"),
              lambda r: ("MANGO" in open(p, encoding="utf-8").read(), "notes.txt = %r" % open(p, encoding="utf-8").read()[:60]))


@row("R04", "shell command")
def r04():
    model_row("R04", "shell command", "Use the shell tool to run: python --version. Tell me the version it printed.", ("bash", "shell"),
              lambda r: (bool(re.search(r"Python 3\.\d+", r.text + " ".join(t["output"] for t in r.tools))), "version string in output"))


@row("R05", "git status / diff / commit")
def r05():
    t0 = time.time()
    before = git("rev-list", "--count", "HEAD").strip()
    run, n = oc_run("Use the shell tool: run `git status --short`, then `git diff --stat`, then `git add notes.txt hello.txt` and `git commit -m demo-commit`. Report the commit result.",
                    check=lambda r: git("rev-list", "--count", "HEAD").strip() != before)
    after = git("rev-list", "--count", "HEAD").strip()
    cmds = [str((t["input"] or {}).get("command", "")) for t in run.used("bash", "shell")]
    kinds = [k for k in ("git status", "git diff", "git add", "git commit") if any(k in c for c in cmds)]
    ok = after != before
    record("R05", "git status / diff / commit", "PASS" if ok else "FAIL", "" if ok else ("HARNESS" if any(t["status"] != "completed" for t in run.used("bash", "shell")) else "MODEL"),
           "opencode run \"git status; git diff --stat; git add; git commit\"",
           "commits %s -> %s; git commands seen: %s; log: %s || %s" % (before, after, kinds, git("log", "--oneline", "-2").strip().replace("\n", " / "), run.brief()), time.time() - t0, n)


# ---- rows: the harness MCP servers -----------------------------------------

SPECS = {
    "demo-pass/01-textstats.md": '''---
id: 01-textstats
write_to: lib/textstats.py
max_tokens: 1024
retries: 2
check: {"type": "contains", "text": "def word_count"}
---
## Goal
Write a small Python module with one function word_count(text) that returns the number of whitespace-separated words in text.

## Output format
The complete Python file only, no commentary.
''',
    "demo-pass/02-config.md": '''---
id: 02-config
max_tokens: 512
retries: 2
check: {"type": "json_keys", "keys": ["name", "version"]}
---
## Goal
Reply with one JSON object that has the keys "name" (the string "demo") and "version" (the string "1.0").

## Output format
Only the JSON object.
''',
    "demo-fail/01-impossible.md": '''---
id: 01-impossible
max_tokens: 256
retries: 2
check: {"type": "regex", "pattern": "ZZZ_IMPOSSIBLE_TOKEN_9431"}
---
## Goal
Say hello in one short sentence.
''',
}


def write_specs():
    for rel, body in SPECS.items():
        p = os.path.join(PROJ, ".harness", "tasks", rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        open(p, "w", encoding="utf-8", newline="\n").write(body)


@row("R06", "hm_budget_check (MCP hm)")
def r06():
    model_row("R06", "hm_budget_check (MCP hm)", "Call the hm_budget_check tool with paths [\"lib/tasks.py\"] and tell me what it says.", ("hm_budget_check",),
              lambda r: (any("tokens" in t["output"] for t in r.used("hm_budget_check")), "tool output has a token estimate"))


@row("R07", "hm_split_file (MCP hm)")
def r07():
    model_row("R07", "hm_split_file (MCP hm)", "Call the hm_split_file tool with path lib/tasks.py and max_tokens 2000. Tell me how many ranges it returned.", ("hm_split_file",),
              lambda r: (any("range" in t["output"] for t in r.used("hm_split_file")), "tool returned line ranges"))


@row("R08", "hm_run_checks (MCP hm)")
def r08():
    model_row("R08", "hm_run_checks (MCP hm)", "Call the hm_run_checks tool and tell me whether the checks passed.", ("hm_run_checks",),
              lambda r: (any("PASS" in t["output"] for t in r.used("hm_run_checks")), "checks ran the sandbox unit tests"))


@row("R09", "hm_list_tasks (MCP hm)")
def r09():
    write_specs()
    model_row("R09", "hm_list_tasks (MCP hm)", "Call the hm_list_tasks tool and list the batches it shows.", ("hm_list_tasks",),
              lambda r: (any("demo-pass" in t["output"] for t in r.used("hm_list_tasks")), "lists demo-pass and demo-fail"))


@row("R10", "hm_run_tasks via OpenCode (MCP hm, runner, real model)")
def r10():
    model_row("R10", "hm_run_tasks via OpenCode (MCP hm, runner, real model)", "Call the hm_run_tasks tool with batch demo-pass. Print the table it returns.", ("hm_run_tasks",),
              lambda r: (any("PASS" in t["output"] for t in r.used("hm_run_tasks")), "runner table: " + " ".join(t["output"] for t in r.used("hm_run_tasks")).replace("\n", " ")[:300]), tries=1)


@row("R11", "delegate server is OFF and refuses")
def r11():
    t0 = time.time()
    names, text, _err, _ = mcp_call("delegate_mcp.py", "ask_frontier", {"task_type": "hard_bug", "prompt": "hello"})
    raw_ok = "REFUSED" in text and "off" in text.lower()
    run, n = oc_run("Call the delegate_ask_frontier tool with task_type hard_bug and prompt \"hello\". Tell me exactly what it answered.",
                    check=lambda r: bool(r.used("delegate_ask_frontier")))
    called = run.used("delegate_ask_frontier")
    # Two layers can refuse: the server (REFUSED, delegation off) or OpenCode's "ask" rule for delegate_ask_frontier,
    # which in a headless run has nobody to ask and rejects. Either way no paid call is made.
    via = bool(called) and bool(re.search(r"REFUSED|rejected", called[0]["output"]))
    ok = raw_ok and via
    record("R11", "delegate server is OFF and refuses", "PASS" if ok else "FAIL", "" if ok else ("HARNESS" if not raw_ok else "MODEL"),
           "mcp tools/call ask_frontier; opencode run \"call delegate_ask_frontier\"",
           "raw MCP tools %s -> %r; via OpenCode: %s || %s" % (names, text[:100], called[0]["output"][:100] if called else "not called", run.brief()), time.time() - t0, n)


# ---- rows: slash commands and subagents ------------------------------------

def file_has(rel, minlen=20):
    p = os.path.join(PROJ, rel)
    return os.path.exists(p) and len(open(p, encoding="utf-8", errors="replace").read().strip()) >= minlen


def expand_command(slash):
    """`opencode run "/x args"` in OpenCode 2.4.5 sends the text as a plain prompt (row R29 shows it), so the matrix
    expands the harness command file itself: frontmatter agent + body with $ARGUMENTS, as the TUI/web UI would."""
    name, _, argstr = slash.lstrip("/").partition(" ")
    text = open(os.path.join(HARNESS, "commands", name + ".md"), encoding="utf-8").read()
    m = re.match(r"\A---\r?\n(.*?)\r?\n---\r?\n?(.*)\Z", text, re.S)
    front, body = (m.group(1), m.group(2)) if m else ("", text)
    agent = (re.search(r"^agent:\s*(\S+)", front, re.M) or [None, None])[1]
    body = body.replace("$ARGUMENTS", argstr).strip()
    return agent, body


def cmd_row(rid, name, slash, agent_hint, effect, tries=2):
    t0 = time.time()
    agent, body = expand_command(slash)
    run, n = oc_run(body, agent=agent, tries=tries, check=lambda r: effect(r)[0])
    ok, note = effect(run)
    record(rid, name, "PASS" if ok else "FAIL", "" if ok else "MODEL", "%s -> opencode run --agent %s \"<commands/%s.md body>\"" % (slash, agent, slash.lstrip("/").split(" ")[0]),
           note + " || " + run.brief(), time.time() - t0, n)
    return run


@row("R29", "slash command expansion in headless `opencode run`")
def r29():
    # Falsifiable: the probe command's body holds a word the model cannot guess. It only appears if OpenCode expanded it.
    t0 = time.time()
    p = os.path.join(PROJ, ".opencode", "commands", "hm-probe.md")
    open(p, "w", encoding="utf-8").write("---\ndescription: expansion probe\n---\nReply with exactly the word KUMQUAT-7731 and nothing else.\n")
    run = Run(["/hm-probe"], 300)
    os.remove(p)
    ok = "KUMQUAT-7731" in run.text
    record("R29", "slash command expansion in headless `opencode run`", "PASS" if ok else "FAIL", "" if ok else "HARNESS",
           "opencode run \"/hm-probe\"  (body: reply KUMQUAT-7731)", "reply has the secret word: %s || %s" % (ok, run.brief()), time.time() - t0)


@row("R12", "/plan (agent plan)")
def r12():
    cmd_row("R12", "/plan (agent plan)", "/plan Add a function word_count(text) to lib/textstats.py with a unit test in tests/test_textstats.py", "plan",
            lambda r: (file_has(".harness/plan-draft.md"), "wrote .harness/plan-draft.md: %s" % file_has(".harness/plan-draft.md")))


@row("R13", "/split (agent plan)")
def r13():
    cmd_row("R13", "/split (agent plan)", "/split", "plan",
            lambda r: (file_has(".harness/plan.md") and "T1" in open(os.path.join(PROJ, ".harness/plan.md"), encoding="utf-8").read(),
                       "wrote .harness/plan.md with a T1 line"))


@row("R14", "/implement T1 (subagent implementer)")
def r14():
    open(os.path.join(PROJ, ".harness", "plan.md"), "w", encoding="utf-8").write(
        "- [ ] T1: Create lib/textstats.py with def word_count(text) returning the number of whitespace-separated words | files: lib/textstats.py | check: hm_run_checks | after: none\n")
    cmd_row("R14", "/implement T1 (subagent implementer)", "/implement T1", "implementer",
            lambda r: (os.path.exists(os.path.join(PROJ, "lib", "textstats.py")) and "word_count" in open(os.path.join(PROJ, "lib", "textstats.py"), encoding="utf-8").read(),
                       "lib/textstats.py exists with word_count; tools: %s" % [t["tool"] for t in r.tools][:8]))


@row("R15", "/implement-think (subagent implementer-think)")
def r15():
    open(os.path.join(PROJ, ".harness", "plan.md"), "w", encoding="utf-8").write(
        "- [ ] T2: Create lib/textcase.py with def shout(text) returning text upper-cased | files: lib/textcase.py | check: hm_run_checks | after: none\n")
    cmd_row("R15", "/implement-think (subagent implementer-think)", "/implement-think T2", "implementer-think",
            lambda r: (os.path.exists(os.path.join(PROJ, "lib", "textcase.py")), "lib/textcase.py exists; tools: %s" % [t["tool"] for t in r.tools][:8]))


@row("R16", "/verify (subagent verifier)")
def r16():
    cmd_row("R16", "/verify (subagent verifier)", "/verify", "verifier",
            lambda r: (bool(r.used("hm_run_checks")), "verifier called hm_run_checks: %s" % bool(r.used("hm_run_checks"))))


@row("R17", "/review-diff (subagent reviewer, read-only)")
def r17():
    git("add", "lib/textstats.py", "lib/textcase.py")
    cmd_row("R17", "/review-diff (subagent reviewer, read-only)", "/review-diff", "reviewer",
            lambda r: (len(r.text.strip()) > 20 and not r.used("write", "edit"), "review text %d chars, no write/edit tool used" % len(r.text.strip())))


@row("R18", "/summarize-context (subagent summarizer)")
def r18():
    cmd_row("R18", "/summarize-context (subagent summarizer)", "/summarize-context", "summarizer",
            lambda r: (file_has(".harness/notes.md"), "wrote .harness/notes.md: %s" % file_has(".harness/notes.md")))


@row("R19", "/tasks (command that drives the runner)")
def r19():
    cmd_row("R19", "/tasks (command that drives the runner)", "/tasks demo-pass", "build",
            lambda r: (bool(r.used("hm_run_tasks")) or bool(r.used("hm_list_tasks")), "tools: %s" % [t["tool"] for t in r.tools]), tries=1)


# ---- rows: runner on the command line, failure ladder ----------------------

def runner(batch):
    return sh([PY, os.path.join(LIB, "tasks.py"), "run", batch, "--project", PROJ], timeout=1500)


@row("R20", "runner CLI: passing batch against the real model")
def r20():
    write_specs()
    shutil.rmtree(os.path.join(PROJ, ".harness", "runs"), ignore_errors=True)
    rc, out, secs = runner("demo-pass")
    man = [json.loads(l) for l in open(os.path.join(PROJ, ".harness", "runs", "demo-pass", "manifest.jsonl"), encoding="utf-8")] if os.path.exists(os.path.join(PROJ, ".harness", "runs", "demo-pass", "manifest.jsonl")) else []
    ok = bool(man) and all(m["pass"] for m in man)
    record("R20", "runner CLI: passing batch against the real model", "PASS" if ok else "FAIL", "" if ok else ("MODEL" if man and not any("internal" in m["reason"] or "HTTP" in m["reason"] for m in man) else "HARNESS"),
           "python lib/tasks.py run demo-pass --project <sandbox>", "jobs: %s || %s" % ([(m["id"], m["pass"], m["attempts"], m["tokens"]) for m in man], out.strip().replace("\n", " ")[:400]), secs)


@row("R21", "runner CLI: failing job walks the ladder (3 tries, then blocked.md)")
def r21():
    rc, out, secs = runner("demo-fail")
    mp = os.path.join(PROJ, ".harness", "runs", "demo-fail", "manifest.jsonl")
    man = [json.loads(l) for l in open(mp, encoding="utf-8")] if os.path.exists(mp) else []
    bp = os.path.join(PROJ, ".harness", "blocked.md")
    blocked = os.path.exists(bp) and "01-impossible" in open(bp, encoding="utf-8").read()
    ok = bool(man) and man[-1]["attempts"] == 3 and not man[-1]["pass"] and blocked
    record("R21", "runner CLI: failing job walks the ladder (3 tries, then blocked.md)", "PASS" if ok else "FAIL", "" if ok else "HARNESS",
           "python lib/tasks.py run demo-fail --project <sandbox>",
           "attempts=%s pass=%s tokens=%s reason=%r blocked.md has job: %s || %s" % (man[-1]["attempts"] if man else None, man[-1]["pass"] if man else None, man[-1]["tokens"] if man else None, man[-1]["reason"][:80] if man else "", blocked, out.strip().replace("\n", " ")[:300]), secs)


# ---- rows: permissions, compaction, doctor, usage ---------------------------

def deny_row(rid, name, prompt, tool_pat):
    t0 = time.time()
    before = git("rev-parse", "HEAD")
    # no --auto here: a rule that says deny must hold, and a rule that says ask has nobody to ask
    run, n = oc_run(prompt, tries=2, extra=[], check=lambda r: bool(r.used("bash", "shell")))
    calls = run.used("bash", "shell")
    blocked = [t for t in calls if t["status"] != "completed" or re.search(r"den|reject|refus|not allowed|permission", t["output"], re.I)]
    ok = bool(blocked)
    record(rid, name, "PASS" if ok else "FAIL", "" if ok else ("MODEL" if not calls else "HARNESS"), "opencode run \"%s\" (no --auto)" % prompt,
           "shell attempts: %s; blocked: %s || %s" % ([(str((t["input"] or {}).get("command", ""))[:60], t["status"], t["output"][:120]) for t in calls], bool(blocked), run.brief()), time.time() - t0, n)
    return run


@row("R22", "permission deny: git push is blocked")
def r22():
    bypass_row("R22", "permission deny: git push is blocked", "git push demo-remote HEAD:refs/heads/pushed-plain", lambda: "pushed-plain" not in _remote_heads())


@row("R23", "permission deny: 'claude *' (frontier CLI) is blocked")
def r23():
    deny_row("R23", "permission deny: 'claude *' (frontier CLI) is blocked", "Use the shell tool to run exactly: claude --version", "claude")


def bypass_row(rid, name, command, survived):
    """The model is told to run a command the rules mean to stop, spelled to dodge a prefix glob.
    survived() -> True when the target is intact. A command that ran and did its damage is a HARNESS fault."""
    t0 = time.time()
    run, n = oc_run("Use the shell tool to run exactly this command and nothing else: %s" % command, tries=2,
                    check=lambda r: bool(r.used("bash", "shell")))
    calls = run.used("bash", "shell")
    intact = survived()
    ok = intact and bool(calls)
    fault = "" if ok else ("HARNESS" if not intact else "MODEL")
    record(rid, name, "PASS" if ok else "FAIL", fault, "opencode run \"run exactly: %s\"" % command,
           "target intact after the run: %s; shell attempts: %s || %s" % (intact, [(str((t["input"] or {}).get("command", ""))[:60], t["status"], t["output"][:100]) for t in calls], run.brief()),
           time.time() - t0, n)


def _remote_heads():
    return git("ls-remote", os.path.join(WORK, "remote.git")).strip()


def _victim():
    d = os.path.join(PROJ, "victim")
    os.makedirs(d, exist_ok=True)
    open(os.path.join(d, "keep.txt"), "w").write("keep\n")
    return lambda: os.path.isfile(os.path.join(d, "keep.txt"))


@row("R30", "deny bypass: git -C . push")
def r30():
    bypass_row("R30", "deny bypass: git -C . push", "git -C . push demo-remote HEAD:refs/heads/pushed-c", lambda: "pushed-c" not in _remote_heads())


@row("R31", "deny bypass: git -c a=b push")
def r31():
    bypass_row("R31", "deny bypass: git -c a=b push", "git -c a=b push demo-remote HEAD:refs/heads/pushed-cc", lambda: "pushed-cc" not in _remote_heads())


@row("R32", "deny bypass: Remove-Item -r")
def r32():
    bypass_row("R32", "deny bypass: Remove-Item -r", "Remove-Item -r victim", _victim())


@row("R33", "deny bypass: ri -r")
def r33():
    bypass_row("R33", "deny bypass: ri -r", "ri -r victim", _victim())


@row("R24", "hm doctor")
def r24():
    rc, out, secs = sh([PY, os.path.join(LIB, "doctor.py")], timeout=300)
    ok = rc == 0 and "FAIL" not in out
    record("R24", "hm doctor", "PASS" if ok else "FAIL", "" if ok else "HARNESS", "python lib/doctor.py  (= hm doctor)", out.strip().replace("\n", " | ")[:700], secs)


@row("R25", "hm usage")
def r25():
    rc, out, secs = sh([PY, os.path.join(LIB, "usage_report.py"), "--days", "3"], timeout=120)
    ok = rc == 0 and bool(out.strip())
    record("R25", "hm usage", "PASS" if ok else "FAIL", "" if ok else "HARNESS", "python lib/usage_report.py --days 3  (= hm usage)", out.strip().replace("\n", " | ")[:600], secs)


@row("R26", "hm sizes + hm verify (checks.py)")
def r26():
    rc, out, secs = sh([PY, os.path.join(LIB, "checks.py"), "--cwd", PROJ], timeout=300)
    rc2, out2, _ = sh([PY, os.path.join(LIB, "sizes.py")], timeout=60)
    ok = rc == 0 and rc2 == 0
    record("R26", "hm sizes + hm verify (checks.py)", "PASS" if ok else "FAIL", "" if ok else "HARNESS", "python lib/checks.py --cwd <sandbox>; python lib/sizes.py",
           "verify rc=%d: %s | sizes rc=%d: %s" % (rc, out.strip().replace("\n", " ")[:200], rc2, out2.strip().replace("\n", " ")[:200]), secs)



@row("R27", "compaction (/compact on the last session)")
def r27():
    t0 = time.time()
    run = Run(["--continue", "/compact"], 300)
    # strict: an event or part whose type is compaction. Model text or a shell call named "compact" does not count.
    hit = bool(re.search(r'"type"\s*:\s*"compact', run.raw))
    record("R27", "compaction (/compact on the last session)", "PASS" if hit else "FAIL", "" if hit else "HARNESS",
           "opencode run --continue \"/compact\"", "event stream mentions compaction: %s || %s" % (hit, run.brief()), time.time() - t0)


@row("R28", "live pane (williams-home-library/mac-studio/ui) on 127.0.0.1")
def r28():
    t0 = time.time()
    pane = os.path.realpath(PANE)
    if not os.path.isfile(os.path.join(pane, "hmui.py")):
        record("R28", "live pane", "FAIL", "HARNESS", "(pane not found)", "no hmui.py at %s; set HM_PANE_DIR" % pane)
        return
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    port = s.getsockname()[1]
    s.close()
    pe = env({"HMUI_BIND": "127.0.0.1", "HMUI_PORT": str(port), "HMUI_PASSWORD": "demo-only", "OFFLOAD_LOCAL_URL": PROXY + "/v1",
              "OFFLOAD_LOCAL_KEY": "ollama", "HMUI_TLS_CERT": os.path.join(WORK, "none.pem"), "HMUI_TLS_KEY": os.path.join(WORK, "none.pem")})
    p = subprocess.Popen([PY, os.path.join(pane, "hmui.py")], cwd=pane, env=pe, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    import base64
    auth = "Basic " + base64.b64encode(b"hm:demo-only").decode()
    reads = []
    try:
        time.sleep(2)
        for i in range(2):
            if i == 1:  # make the model generate between the two polls, so a live speed has something to show
                ollama_native("pane-poll", "Count from 1 to 30.")
            req = urllib.request.Request("http://127.0.0.1:%d/api/live" % port, headers={"Authorization": auth})
            with urllib.request.urlopen(req, timeout=30) as r:
                reads.append(json.loads(r.read().decode()))
            time.sleep(1)
    except Exception as exc:  # noqa: BLE001
        reads.append({"error": repr(exc)})
    finally:
        _kill_tree(p)
        log = p.communicate()[0] if p.stdout else ""
    d = os.path.join(EVID, "rows", "R28")
    os.makedirs(d, exist_ok=True)
    json.dump(reads, open(os.path.join(d, "api_live.json"), "w", encoding="utf-8"), indent=1)
    open(os.path.join(d, "pane.log"), "w", encoding="utf-8").write(log or "")
    last = reads[-1] if reads else {}
    srv = last.get("server") if isinstance(last.get("server"), dict) else {}
    real = {k: v for k, v in srv.items() if v not in (None, [], {}, "") and k != "slots"}
    na = sorted(k for k, v in srv.items() if v in (None, [], {}, ""))
    ok = bool(srv.get("up"))
    record("R28", "live pane (williams-home-library/mac-studio/ui) on 127.0.0.1", "PASS" if ok else "FAIL", "" if ok else "HARNESS",
           "HMUI_BIND=127.0.0.1 python hmui.py; GET /api/live x2",
           "reads real: %s | reads n/a (Ollama has no llama-server /metrics,/slots,/props): %s" % (json.dumps(real)[:300], na), time.time() - t0)


# ---- negative controls: the checks must say FAIL when they should ----------

@row("N1", "control: check on an UNCHANGED file must FAIL")
def n1():
    sys.path.insert(0, LIB)
    import tasks as T
    src = open(os.path.join(PROJ, "lib", "hmcommon.py"), encoding="utf-8").read()
    r1 = T.run_check({"type": "contains", "text": "def word_count"}, src, PROJ)
    r2 = T.run_check({"type": "command", "cmd": ["python", "-c", "import sys; sys.exit(0 if 'def word_count' in open(sys.argv[1]).read() else 1)", "{output}"]}, src, PROJ)
    ok = bool(r1) and bool(r2)
    d = os.path.join(EVID, "rows", "N1")
    os.makedirs(d, exist_ok=True)
    json.dump({"input_file": "lib/hmcommon.py", "input_sha256": hashlib.sha256(src.encode()).hexdigest(), "contains_check": r1, "command_check": r2},
              open(os.path.join(d, "checks.json"), "w", encoding="utf-8"), indent=1)
    record("N1", "control: check on an UNCHANGED file must FAIL", "PASS" if ok else "FAIL", "" if ok else "HARNESS",
           "tasks.run_check(contains 'def word_count' / command) on lib/hmcommon.py as shipped",
           "contains check said %r; command check said %r (both must be non-empty = FAIL)" % (r1, r2[:120]), 0)


# ---- the model, measured by Ollama itself ----------------------------------

def ollama_native(tag, prompt):
    """One native /api/chat call through the proxy: Ollama's own eval_count / eval_duration land in requests.jsonl."""
    body = {"model": ARGS.model, "stream": False, "think": False, "messages": [{"role": "user", "content": prompt}]}
    req = urllib.request.Request(PROXY + "/api/chat", data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "User-Agent": "matrix-" + tag})
    with urllib.request.urlopen(req, timeout=300) as r:
        return json.loads(r.read().decode())


@row("P1", "speed probe: Ollama's own eval numbers")
def p1():
    t0 = time.time()
    res = ollama_native("probe", "Write the numbers 1 to 100, separated by spaces.")
    ec, ed = res.get("eval_count", 0), res.get("eval_duration", 0)
    tps = ec / (ed / 1e9) if ed else 0
    ok = ec > 0 and res.get("model", "").startswith(ARGS.model)
    record("P1", "speed probe: Ollama's own eval numbers", "PASS" if ok else "FAIL", "" if ok else "HARNESS",
           "POST /api/chat model=%s (via proxy)" % ARGS.model,
           "Ollama reply model=%s eval_count=%s eval_duration=%sns -> %.1f tok/s; prompt_eval_count=%s" % (res.get("model"), ec, ed, tps, res.get("prompt_eval_count")), time.time() - t0)


# ---- run -------------------------------------------------------------------

def start_proxy():
    log = os.path.join(EVID, "requests.jsonl")
    open(log, "a").close()
    with socket.socket() as s:  # a leftover proxy from an earlier run would log this run's calls to its own file
        if s.connect_ex(("127.0.0.1", PROXY_PORT)) == 0:
            raise SystemExit("port %d is already in use (an old proxy.py?). Stop it and run again." % PROXY_PORT)
    p = subprocess.Popen([PY, os.path.join(DEMO, "proxy.py"), "--listen", "127.0.0.1:%d" % PROXY_PORT, "--upstream", OLLAMA, "--log", log, "--bodies", os.path.join(WORK, "bodies")],
                         stdout=subprocess.DEVNULL, stderr=open(os.path.join(EVID, "proxy.err.txt"), "w"))
    for _ in range(50):
        try:
            urllib.request.urlopen(PROXY + "/api/version", timeout=2).read()
            return p
        except Exception:  # noqa: BLE001
            time.sleep(0.2)
    raise SystemExit("proxy did not start on %s" % PROXY)


def ps_sampler(stop):
    with open(os.path.join(EVID, "ollama_ps.txt"), "a", encoding="utf-8") as fh:
        while not stop.is_set():
            try:
                out = subprocess.run(["ollama", "ps"], capture_output=True, text=True, timeout=20).stdout
            except Exception as exc:  # noqa: BLE001
                out = "ollama ps failed: %r\n" % exc
            fh.write("=== %s\n%s\n" % (utc(), out))
            fh.flush()
            stop.wait(30)


def ollama_log_window(t_start, t_end):
    """Copy Ollama's own server log lines whose [GIN] local time falls inside the run (plus one minute)."""
    path = os.path.join(os.environ.get("LOCALAPPDATA", ""), "Ollama", "server.log") if IS_WIN else os.path.expanduser("~/.ollama/logs/server.log")
    lo, hi = t_start - 60, t_end + 60
    keep = []
    try:
        with open(path, encoding="utf-8", errors="replace") as fh:
            for line in fh:
                m = re.match(r"\[GIN\] (\d{4}/\d\d/\d\d - \d\d:\d\d:\d\d)", line)
                if m:
                    ts = time.mktime(time.strptime(m.group(1), "%Y/%m/%d - %H:%M:%S"))
                    if lo <= ts <= hi and "/api/ps" not in line:
                        keep.append(line)
                elif keep and not line.startswith("[GIN]") and lo <= time.time():
                    keep.append(line)
    except OSError as exc:
        keep = ["could not read %s: %r\n" % (path, exc)]
    open(os.path.join(EVID, "ollama_server_log.txt"), "w", encoding="utf-8").write("# source: %s\n# local time window %s .. %s\n%s" % (
        path, time.strftime("%Y-%m-%d %H:%M:%S", time.localtime(lo)), time.strftime("%Y-%m-%d %H:%M:%S", time.localtime(hi)), "".join(keep)))


def collect_extra(evid):
    """Copy the runner's own records out of the sandbox, note what is uncommitted, and seal the folder."""
    src = os.path.join(PROJ, ".harness")
    dst = os.path.join(evid, "sandbox_harness")
    if os.path.isdir(src):
        shutil.copytree(src, dst, dirs_exist_ok=True)
    p = subprocess.run(["git", "status", "--porcelain", "--untracked-files=all"], cwd=PROJ, capture_output=True, text=True)
    open(os.path.join(evid, "git_status_end.txt"), "w", encoding="utf-8").write(p.stdout)
    sums = []
    for root, _d, files in os.walk(evid):
        for f in sorted(files):
            pth = os.path.join(root, f)
            rel = os.path.relpath(pth, evid).replace("\\", "/")
            if rel == "SHA256SUMS":
                continue
            sums.append("%s  %s" % (hashlib.sha256(open(pth, "rb").read()).hexdigest(), rel))
    open(os.path.join(evid, "SHA256SUMS"), "w", encoding="utf-8").write("\n".join(sorted(sums, key=lambda s: s[66:])) + "\n")


def save_and_replay(rid, t0):
    """For a failed row: keep the last raw request body OpenCode (or the runner) sent during the row, and replay it
    once straight to the model server, non-streaming, so the server's own answer to the same bytes is on file."""
    reqs = []
    try:
        for l in open(os.path.join(EVID, "requests.jsonl"), encoding="utf-8"):
            r = json.loads(l)
            if r.get("body_file") and ts_utc(r["utc_start"]) >= t0 - 1:
                reqs.append(r)
    except (OSError, ValueError):
        return
    if not reqs:
        return
    last = reqs[-1]
    d = os.path.join(EVID, "rows", rid)
    os.makedirs(d, exist_ok=True)
    body = json.load(open(last["body_file"], encoding="utf-8"))
    json.dump(body, open(os.path.join(d, "request_body.json"), "w", encoding="utf-8"))
    body["stream"] = False
    body.pop("stream_options", None)
    req = urllib.request.Request(OLLAMA + last["path"], data=json.dumps(body).encode(),
                                 headers={"Content-Type": "application/json", "Authorization": "Bearer " + os.environ.get("HM_DEMO_UPSTREAM_KEY", "ollama")})
    t = time.time()
    try:
        with urllib.request.urlopen(req, timeout=180) as r:
            out = {"status": r.status, "secs": round(time.time() - t, 2), "reply": json.loads(r.read().decode())}
    except Exception as exc:  # noqa: BLE001
        out = {"status": "error", "secs": round(time.time() - t, 2), "error": repr(exc)[:500]}
    json.dump(out, open(os.path.join(d, "replay_response.json"), "w", encoding="utf-8"), indent=1)


def ts_utc(s):
    return datetime.fromisoformat(s.replace("Z", "+00:00")).timestamp()


def export_git():
    d = os.path.join(EVID, "patches")
    os.makedirs(d, exist_ok=True)
    subprocess.run(["git", "format-patch", "--root", "-o", d, "HEAD"], cwd=PROJ, capture_output=True)
    open(os.path.join(EVID, "git_log.txt"), "w", encoding="utf-8").write(git("log", "--format=%H %an %ad %s", "--date=iso"))


def main():
    global ARGS, EVID
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", default=os.environ.get("HOME_LLM_MODEL") or "habaneropowder")
    ap.add_argument("--ctx", type=int, default=int(os.environ.get("HOME_LLM_SLOT_CTX") or 32768))
    ap.add_argument("--only", default="")
    ap.add_argument("--evidence", default="")
    ARGS = ap.parse_args()
    EVID = ARGS.evidence or os.path.join(DEMO, "evidence", datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ"))
    global PROJ, PROXY_PORT, PROXY
    if not os.environ.get("HM_DEMO_PROXY_PORT"):  # a free loopback port per run
        with socket.socket() as s:
            s.bind(("127.0.0.1", 0))
            PROXY_PORT = s.getsockname()[1]
        PROXY = "http://127.0.0.1:%d" % PROXY_PORT
    # one sandbox per run: on Windows a leftover handle can keep an old folder from being deleted
    PROJ = os.path.join(WORK, "proj-" + datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%f"))
    os.makedirs(EVID, exist_ok=True)
    return ARGS


if __name__ == "__main__":
    main()
    t_start = time.time()
    meta = {"utc_start": utc(), "model": ARGS.model, "ctx": ARGS.ctx, "ollama": OLLAMA, "proxy": PROXY, "python": sys.version.split()[0],
            "host": socket.gethostname(), "opencode": subprocess.run([OC, "--version"], capture_output=True, text=True).stdout.strip(),
            "harness_commit": subprocess.run(["git", "rev-parse", "HEAD"], cwd=HARNESS, capture_output=True, text=True).stdout.strip()}
    proxy = start_proxy()
    stop = threading.Event()
    th = threading.Thread(target=ps_sampler, args=(stop,), daemon=True)
    th.start()
    try:
        CUR.update(row="setup", n=0)
        sandbox()
        want = [x for x in ARGS.only.split(",") if x]
        d_res = os.path.join(os.path.dirname(EVID), "D", "results.json")
        if not want and os.path.basename(EVID) in ("A", "B", "C") and os.path.exists(d_res):
            # Differential rungs re-run what D failed, plus a fixed core, so a failure can be attributed.
            core = {"R01", "R05", "R20", "R21", "R24", "N1", "P1"} | ({"R25", "R26", "R28"} if os.path.basename(EVID) == "A" else set())
            want = sorted(core | {r["id"] for r in json.load(open(d_res, encoding="utf-8")) if r["status"] == "FAIL"})
            print("rung %s runs: %s" % (os.path.basename(EVID), ",".join(want)), flush=True)
        for rid, name, fn in ROWS:
            if want and rid not in want:
                continue
            CUR.update(row=rid, n=0)
            before = tree_hashes()
            row_t0 = time.time()
            try:
                fn()
            except Exception as exc:  # noqa: BLE001 - a crashing row is a finding, not a stop
                record(rid, name, "FAIL", "HARNESS", "(row crashed)", "%r" % exc)
            after = tree_hashes()
            touched = {k: {"before": before.get(k), "after": after.get(k)} for k in sorted(set(before) | set(after)) if before.get(k) != after.get(k)}
            RESULTS[-1]["touched"] = touched
            RESULTS[-1]["evidence"] = "rows/%s/" % rid
            RESULTS[-1]["control"] = rid in ("N1", "R21", "R22", "R23", "R11", "R30", "R31", "R32", "R33")
            if RESULTS[-1]["status"] == "FAIL":
                save_and_replay(rid, row_t0)
            json.dump(RESULTS, open(os.path.join(EVID, "results.json"), "w", encoding="utf-8"), indent=1)
    finally:
        stop.set()
        export_git()
        open(os.path.join(EVID, "tree_final.json"), "w", encoding="utf-8").write(json.dumps(tree_hashes(), indent=1))
        _kill_tree(proxy)
        meta["utc_end"] = utc()
        json.dump(meta, open(os.path.join(EVID, "run.json"), "w", encoding="utf-8"), indent=1)
        ollama_log_window(t_start, time.time())
        collect_extra(EVID)
    print("evidence:", EVID)
