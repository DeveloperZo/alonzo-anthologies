#!/usr/bin/env python3
"""The verification step of the loop: run the project's checks and print a SHORT result.

  checks.py [--cwd DIR] [--only NAME] [--tail N] [--timeout SEC]

What runs, first match wins:
  1. DIR/.harness/checks.json   [{"name": "test", "cmd": ["npm", "test"]}, ...]   (any OS)
     Each entry may also have  "results_xml": "path"  (an NUnit/Unity result file that must exist,
     be newer than the run start, have total > 0 and failed == 0. Unity exits 0 on failing tests
     in some setups, so for Unity the file decides, not the exit code).
     "${VAR}" in a command word is replaced from the environment. An unset variable is a FAIL.
  2. DIR/.harness/checks.sh     run with bash
  3. auto-detect: package.json scripts (lint, typecheck, test), tsc, pytest, ruff, dotnet (sln/csproj),
     cargo, go, swift, make. A Unity project (ProjectSettings/ProjectVersion.txt) is NOT guessed:
     copy templates/checks.unity.json to .harness/checks.json (hm init-checks unity).
Output keeps only the last N lines of each failing check so a failure cannot flood a 64k window.
Each run also adds one line to ~/.arbitrage/harness/task_log.jsonl (size of the change and PASS/FAIL)
for `hm sizes`.
Exit code: 0 all passed, 1 a check failed, 2 no checks found.
"""
import argparse
import glob
import json
import os
import re
import shutil
import subprocess
import sys
import time
import xml.etree.ElementTree as ET

TEMPLATES = ("unity", "react", "dotnet")
# Keys the check commands must not inherit: they run code the model just wrote.
SECRET_ENV = ("HOME_LLM_API_KEY", "ANTHROPIC_API_KEY", "OPENAI_API_KEY", "XAI_API_KEY", "GEMINI_API_KEY",
              "OFFLOAD_LOCAL_KEY", "OFFLOAD_FRONTIER_KEY", "OFFLOAD_GATEWAY_KEY")


def _has(cwd, name):
    return os.path.exists(os.path.join(cwd, name))


def _pkg_scripts(cwd):
    try:
        with open(os.path.join(cwd, "package.json"), encoding="utf-8") as fh:
            return (json.load(fh).get("scripts") or {})
    except (OSError, ValueError):
        return {}


def is_unity(cwd):
    return _has(cwd, os.path.join("ProjectSettings", "ProjectVersion.txt"))


def _py():
    return sys.executable if os.name == "nt" else "python3"


def detect(cwd):
    """Return a list of {"name", "cmd"[, "results_xml"]} for this directory."""
    custom = os.path.join(cwd, ".harness", "checks.json")
    if os.path.isfile(custom):
        with open(custom, encoding="utf-8") as fh:
            return json.load(fh)
    if os.path.isfile(os.path.join(cwd, ".harness", "checks.sh")):
        return [{"name": "checks.sh", "cmd": ["bash", ".harness/checks.sh"]}]
    if is_unity(cwd):
        return []           # never guess a Unity editor path; see NO_CHECKS hint in run()
    out = []
    scripts = _pkg_scripts(cwd)
    for name in ("lint", "typecheck", "test"):
        body = scripts.get(name, "")
        if body and "no test specified" not in body:
            out.append({"name": name, "cmd": ["npm", "run", "-s", name]})
    if _has(cwd, "tsconfig.json") and "typecheck" not in scripts and _has(cwd, os.path.join("node_modules", ".bin", "tsc")):
        out.append({"name": "tsc", "cmd": ["npx", "--no-install", "tsc", "--noEmit"]})
    py_proj = _has(cwd, "pyproject.toml") or _has(cwd, "pytest.ini") or _has(cwd, "setup.cfg")
    if shutil.which("ruff") and (_has(cwd, "ruff.toml") or _has(cwd, ".ruff.toml")):
        out.append({"name": "ruff", "cmd": ["ruff", "check", "."]})
    if py_proj or _has(cwd, "tests"):
        out.append({"name": "pytest", "cmd": [_py(), "-m", "pytest", "-q", "-x"]})
    if glob.glob(os.path.join(cwd, "*.sln")) or glob.glob(os.path.join(cwd, "*.csproj")) or glob.glob(os.path.join(cwd, "*", "*.csproj")):
        out.append({"name": "dotnet build", "cmd": ["dotnet", "build", "-nologo", "-v", "q"]})
        out.append({"name": "dotnet test", "cmd": ["dotnet", "test", "-nologo", "-v", "q"]})
    if _has(cwd, "Cargo.toml"):
        out += [{"name": "cargo check", "cmd": ["cargo", "check", "-q"]}, {"name": "cargo test", "cmd": ["cargo", "test", "-q"]}]
    if _has(cwd, "go.mod"):
        out += [{"name": "go vet", "cmd": ["go", "vet", "./..."]}, {"name": "go test", "cmd": ["go", "test", "./..."]}]
    if _has(cwd, "Package.swift"):
        out += [{"name": "swift build", "cmd": ["swift", "build"]}, {"name": "swift test", "cmd": ["swift", "test"]}]
    if _has(cwd, "Makefile") and not out:
        try:
            with open(os.path.join(cwd, "Makefile"), encoding="utf-8", errors="replace") as fh:
                targets = {ln.split(":")[0].strip() for ln in fh if ":" in ln and not ln.startswith(("\t", " ", "#"))}
        except OSError:
            targets = set()
        for t in ("check", "test"):
            if t in targets:
                out.append({"name": "make " + t, "cmd": ["make", t]})
    return out


def _expand(cmd):
    """Replace ${VAR} in each word. Returns (new_cmd, name_of_unset_variable_or_None)."""
    out = []
    for word in cmd:
        for var in re.findall(r"\$\{(\w+)\}", word):
            if var not in os.environ:
                return cmd, var
            word = word.replace("${%s}" % var, os.environ[var])
        out.append(word)
    return out, None


def check_results_xml(path, started):
    """NUnit 3 / Unity Test Framework result file. Return (ok, message)."""
    try:
        if os.path.getmtime(path) < started - 1:
            return False, "result file %s was not written by this run (stale)" % path
        root = ET.parse(path).getroot()
    except (OSError, ET.ParseError) as exc:
        return False, "no usable result file %s: %s" % (path, exc)
    total, failed = int(root.get("total", "0") or 0), int(root.get("failed", "0") or 0)
    if total == 0:
        return False, "result file %s reports 0 tests (the run did not execute tests)" % path
    if failed or (root.get("result", "") or "").lower().startswith("fail"):
        return False, "result file %s: %d of %d tests failed" % (path, failed, total)
    return True, "%d tests passed" % total


def _change_size(cwd):
    """(files, lines) changed against HEAD, including untracked files. None if not a git repo."""
    try:
        num = subprocess.run(["git", "diff", "--numstat", "HEAD"], cwd=cwd, capture_output=True, text=True, timeout=30).stdout
        files, lines = 0, 0
        for ln in num.splitlines():
            a, d, _name = (ln.split("\t") + ["", "", ""])[:3]
            files += 1
            lines += (int(a) if a.isdigit() else 0) + (int(d) if d.isdigit() else 0)
        new = subprocess.run(["git", "ls-files", "--others", "--exclude-standard"], cwd=cwd, capture_output=True, text=True, timeout=30).stdout.split()
        return files + len(new), lines
    except (OSError, subprocess.SubprocessError, ValueError):
        return None


def _record(cwd, passed, checks_run):
    try:
        sz = _change_size(cwd)
        if sz is None:
            return
        home = os.environ.get("ARBITRAGE_HOME", os.path.expanduser("~/.arbitrage"))
        path = os.path.join(home, "harness", "task_log.jsonl")
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "a", encoding="utf-8") as fh:
            fh.write(json.dumps({"ts": time.strftime("%Y-%m-%dT%H:%M:%S%z"), "day": time.strftime("%Y-%m-%d"),
                                 "project": os.path.basename(cwd), "files": sz[0], "lines": sz[1],
                                 "passed": bool(passed), "checks": checks_run}, separators=(",", ":")) + "\n")
    except OSError:
        pass


def run(cwd, only="", tail=40, timeout=600, record=True):
    """Run the checks. Return (exit_code, report_text)."""
    plan = [c for c in detect(cwd) if not only or only.lower() in c["name"].lower()]
    if not plan:
        hint = ("This is a Unity project. Run: hm init-checks unity   then set UNITY_EDITOR to the editor binary." if is_unity(cwd)
                else "Create .harness/checks.json or .harness/checks.sh with the project's lint and test commands "
                     "(templates: hm init-checks react | dotnet | unity).")
        return 2, "NO_CHECKS: nothing to run in %s. %s" % (cwd, hint)
    lines, failed = [], False
    for c in plan:
        t0 = time.time()
        cmd, unset = _expand(c["cmd"])
        if unset:
            rc, text = 127, "environment variable %s is not set. Set it in the shell you start hm from." % unset
        else:
            try:
                env = {k: v for k, v in os.environ.items() if k not in SECRET_ENV}
                p = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, timeout=timeout, errors="replace", env=env)
                rc, text = p.returncode, (p.stdout or "") + (p.stderr or "")
            except subprocess.TimeoutExpired:
                rc, text = 124, "timed out after %ss" % timeout
            except OSError as exc:
                rc, text = 127, "could not start: %s" % exc
        if c.get("results_xml") and not unset:
            ok, msg = check_results_xml(os.path.join(cwd, c["results_xml"]), t0)
            if not ok and rc == 0:
                rc, text = 1, msg + "\n" + text
            elif ok and rc != 0:
                text = "(exit code %d, but %s)\n%s" % (rc, msg, text)
                rc = 0
        secs = time.time() - t0
        lines.append("%s  %s  (%.1fs)" % ("PASS" if rc == 0 else "FAIL", c["name"], secs))
        if rc != 0:
            failed = True
            kept = text.strip().splitlines()[-tail:]
            lines.append("  exit code %d. Last %d line(s):" % (rc, len(kept)))
            lines += ["  | " + ln[:300] for ln in kept]
    lines.append("RESULT: " + ("FAIL" if failed else "PASS"))
    if record:
        _record(cwd, not failed, [c["name"] for c in plan])
    return (1 if failed else 0), "\n".join(lines)


def init_template(kind, cwd):
    """Copy templates/checks.<kind>.json to DIR/.harness/checks.json (never overwrite)."""
    if kind not in TEMPLATES:
        return 2, "unknown template %r. Choose: %s" % (kind, ", ".join(TEMPLATES))
    here = os.path.dirname(os.path.abspath(__file__))
    for base in (os.path.join(here, "..", "templates"), os.path.join(here, "..", "..", "templates")):
        src = os.path.join(base, "checks.%s.json" % kind)
        if os.path.isfile(src):
            break
    else:
        return 2, "template checks.%s.json not found next to the harness" % kind
    dst = os.path.join(cwd, ".harness", "checks.json")
    if os.path.exists(dst):
        return 1, "%s already exists. Edit it by hand." % dst
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    shutil.copyfile(src, dst)
    return 0, "wrote %s. Read it and adjust the commands." % dst


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--cwd", default=os.getcwd())
    ap.add_argument("--only", default="")
    ap.add_argument("--tail", type=int, default=40)
    ap.add_argument("--timeout", type=int, default=600)
    ap.add_argument("--init", metavar="KIND", help="write .harness/checks.json from a template: %s" % ", ".join(TEMPLATES))
    a = ap.parse_args()
    cwd = os.path.abspath(a.cwd)
    code, text = init_template(a.init, cwd) if a.init else run(cwd, a.only, a.tail, a.timeout)
    print(text)
    sys.exit(code)


if __name__ == "__main__":
    main()
