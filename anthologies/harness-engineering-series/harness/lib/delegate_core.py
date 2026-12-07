"""Frontier delegation: the rules, the budget, the ledger, the calls. OFF unless you turn it on.

Every refusal below happens BEFORE any network call or subprocess. Order of checks:
  1. kill switch   (file FRONTIER_OFF, or env HARNESS_FRONTIER=off)
  2. config enabled=true
  3. task type is named in allowed_task_types (and in auto_task_types for the no-prompt tool)
  4. provider has a model, and a key in the environment (API kinds)
  5. no secret-looking text, files inside the allowed roots, input and output caps
  6. daily budget: tokens, dollars, calls (a worst-case reservation is written first)
Files live in ~/.arbitrage/harness/: delegate.json (policy), FRONTIER_OFF (kill switch),
delegate_log.jsonl (one line per call, numbers and labels), delegate_calls/<id>.json (full
text of each call, mode 600, only while log_text is true).
API keys are read from the environment only. They are never written to any file or log.
"""
import contextlib
import hashlib
import json
import os
import re
import subprocess
import tempfile
import time
import uuid

import hmcommon as oc  # noqa: E402
from hmcommon import confine

HDIR = os.path.join(oc.HOME, "harness")
CONF = os.path.join(HDIR, "delegate.json")
KILL = os.path.join(HDIR, "FRONTIER_OFF")
LEDGER = os.path.join(HDIR, "delegate_log.jsonl")
CALLS = os.path.join(HDIR, "delegate_calls")
LOCK = os.path.join(HDIR, ".delegate.lock")
RESERVE_TTL = 20 * 60   # a reservation with no result counts as spent for 20 minutes (crashed call)

DEFAULTS = {
    "enabled": False,
    "log_text": True,
    "allowed_task_types": ["hard_bug", "design_review", "second_opinion"],
    "auto_task_types": [],
    "default_provider": "",
    "limits": {"max_tokens_per_day": 200000, "max_usd_per_day": 2.0, "max_calls_per_day": 40,
               "max_input_tokens_per_call": 30000, "max_output_tokens_per_call": 4000},
    "providers": {},
}

SECRET_PATTERNS = [
    (r"-----BEGIN [A-Z ]*PRIVATE KEY-----", "private key"),
    (r"\bAKIA[0-9A-Z]{16}\b", "AWS access key id"),
    (r"\bsk-[A-Za-z0-9_-]{20,}", "API key (sk-...)"),
    (r"\bsk-ant-[A-Za-z0-9_-]{20,}", "Anthropic key"),
    (r"\bgh[pousr]_[A-Za-z0-9]{30,}", "GitHub token"),
    (r"\bxox[abp]-[A-Za-z0-9-]{10,}", "Slack token"),
    (r"(?i)\b(api[_-]?key|secret|password|token)\b\s*[:=]\s*['\"]?[A-Za-z0-9/+_\-]{16,}", "key=value secret"),
]
SYSTEM = ("You are a frontier model helping a smaller local coding agent. Answer the task directly and "
          "concisely. Give concrete code, diffs or numbered steps. Do not ask questions back.")


class Refused(Exception):
    """A rule stopped the call. The message goes back to the agent as the tool result."""


# ---- config and switches ----------------------------------------------------

def load_config():
    cfg = json.loads(json.dumps(DEFAULTS))
    try:
        with open(CONF, encoding="utf-8") as fh:
            user = json.load(fh)
    except FileNotFoundError:
        return cfg
    except ValueError as exc:
        raise Refused("REFUSED: delegate.json is not valid JSON (%s). Delegation stays off." % exc)
    for k, v in user.items():
        if k == "limits":
            cfg["limits"].update(v)
        else:
            cfg[k] = v
    return cfg


def kill_switch_on():
    return os.path.exists(KILL) or os.environ.get("HARNESS_FRONTIER", "").lower() in ("off", "0", "false")


def state_line():
    try:
        cfg = load_config()
    except Refused as exc:
        return str(exc)
    if kill_switch_on():
        return "OFF (kill switch is set)"
    return "ON" if cfg["enabled"] else "OFF (enabled is false in delegate.json)"


# ---- ledger -----------------------------------------------------------------

@contextlib.contextmanager
def _locked():
    os.makedirs(HDIR, exist_ok=True)
    t0 = time.time()
    while True:
        try:
            fd = os.open(LOCK, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
            os.close(fd)
            break
        except FileExistsError:
            try:
                if time.time() - os.path.getmtime(LOCK) > 30:   # stale lock from a dead process
                    os.remove(LOCK)
                    continue
            except OSError:
                pass
            if time.time() - t0 > 20:
                raise Refused("REFUSED: could not get the ledger lock. Delete %s if no call is running." % LOCK)
            time.sleep(0.05)
    try:
        yield
    finally:
        with contextlib.suppress(OSError):
            os.remove(LOCK)


def _append(rec):
    os.makedirs(HDIR, exist_ok=True)
    new = not os.path.exists(LEDGER)
    with open(LEDGER, "a", encoding="utf-8") as fh:
        fh.write(json.dumps(rec, separators=(",", ":")) + "\n")
    if new:
        with contextlib.suppress(OSError):
            os.chmod(LEDGER, 0o600)


def read_ledger():
    out = []
    try:
        with open(LEDGER, encoding="utf-8") as fh:
            for line in fh:
                try:
                    out.append(json.loads(line))
                except ValueError:
                    pass
    except OSError:
        pass
    return out


def today():
    return time.strftime("%Y-%m-%d")


def spent(day=None):
    """Return {"tokens", "usd", "calls"} for one local day. Finished calls count their real numbers;
    a reservation with no result yet counts its worst case."""
    day = day or today()
    by_id = {}
    for r in read_ledger():
        if r.get("day") != day:
            continue
        cur = by_id.get(r["id"])
        if r.get("phase") == "done" or cur is None:
            by_id[r["id"]] = r
    tokens, usd, calls = 0, 0.0, 0
    now = time.time()
    for r in by_id.values():
        if r["phase"] == "done":
            tokens += int(r.get("prompt_tokens", 0)) + int(r.get("completion_tokens", 0))
            usd += float(r.get("usd") or 0.0)
            calls += 1
        elif now - float(r.get("t", 0)) < RESERVE_TTL:
            tokens += int(r.get("tokens_max", 0))
            usd += float(r.get("usd_max") or 0.0)
            calls += 1
    return {"tokens": tokens, "usd": round(usd, 6), "calls": calls}


# ---- checks -----------------------------------------------------------------

def scan_secrets(text):
    for pat, label in SECRET_PATTERNS:
        if re.search(pat, text):
            raise Refused("REFUSED: the text looks like it holds a %s. Remove it and ask again. Nothing was sent." % label)


def _gather(prompt, files, cfg):
    parts = [prompt]
    cap = int(cfg["limits"]["max_input_tokens_per_call"])
    for p in files or []:
        try:
            real = confine(p)
            with open(real, encoding="utf-8", errors="replace") as fh:
                body = fh.read()
        except (ValueError, OSError) as exc:
            raise Refused("REFUSED: cannot attach %s: %s" % (p, exc))
        parts.append("\n\n--- file: %s ---\n%s" % (p, body))
        if int(oc.est_tokens("".join(parts)) * 1.25) > cap:
            raise Refused("REFUSED: input is over max_input_tokens_per_call (%d). Send less: a smaller file, or only the failing function." % cap)
    return "".join(parts)


def _price(prov, which):
    v = prov.get("usd_per_mtok_" + which)
    return float(v) if v is not None else None


def _usd(prov, pt, ct):
    if prov["kind"] == "cli":
        return 0.0 if prov.get("billing", "subscription") == "subscription" else None
    pi, po = _price(prov, "in"), _price(prov, "out")
    return None if pi is None or po is None else (pt * pi + ct * po) / 1e6


# ---- providers ----------------------------------------------------------------

def _call_api(prov, text, max_out):
    key = os.environ.get(prov.get("key_env", ""), "")
    if not key:
        raise Refused("REFUSED: environment variable %s is not set in the harness shell." % prov.get("key_env"))
    base = prov["base_url"].rstrip("/")
    if prov["kind"] == "anthropic":
        status, data, err = oc.http_json(
            base + "/v1/messages",
            {"model": prov["model"], "max_tokens": max_out, "system": SYSTEM,
             "messages": [{"role": "user", "content": text}]},
            {"x-api-key": key, "anthropic-version": prov.get("anthropic_version", "2023-06-01")},
            timeout=int(prov.get("timeout", 600)))
        if status != 200 or not data:
            raise RuntimeError("HTTP %s %s" % (status, err))
        reply = "".join(b.get("text", "") for b in data.get("content", []) if b.get("type") == "text")
        u = data.get("usage") or {}
        return reply, int(u.get("input_tokens", 0)), int(u.get("output_tokens", 0)), False
    field = prov.get("max_tokens_field", "max_tokens")
    status, data, err = oc.http_json(
        base + "/chat/completions",
        {"model": prov["model"], field: max_out,
         "messages": [{"role": "system", "content": SYSTEM}, {"role": "user", "content": text}]},
        {"Authorization": "Bearer " + key}, timeout=int(prov.get("timeout", 600)))
    if status != 200 or not data:
        raise RuntimeError("HTTP %s %s" % (status, err))
    u = data.get("usage") or {}
    return (data["choices"][0]["message"].get("content") or ""), int(u.get("prompt_tokens", 0)), int(u.get("completion_tokens", 0)), False


def _call_cli(prov, text, max_out):
    """Run the vendor's own non-interactive command with the prompt on stdin, in an empty temp folder
    so it cannot read the project. Token counts are estimates (a CLI does not report them here)."""
    cmd = list(prov["command"])
    with tempfile.TemporaryDirectory() as tmp:
        try:
            p = subprocess.run(cmd, input=text, capture_output=True, text=True, cwd=tmp,
                               timeout=int(prov.get("timeout", 600)), errors="replace")
        except FileNotFoundError:
            raise Refused("REFUSED: command %r not found on PATH." % cmd[0])
        except subprocess.TimeoutExpired:
            raise RuntimeError("timed out")
    if p.returncode != 0:
        raise RuntimeError("exit %d: %s" % (p.returncode, (p.stderr or p.stdout)[-300:]))
    reply = p.stdout.strip()
    return reply, oc.est_tokens(text), oc.est_tokens(reply), True


# ---- the one entry point ------------------------------------------------------

def delegate(task_type, prompt, files=None, provider="", max_output_tokens=0, auto=False):
    """Run one delegated call. Returns the reply text plus one footer line. Raises Refused."""
    cfg = load_config()
    if kill_switch_on():
        raise Refused("REFUSED: frontier delegation is switched off (kill switch). Work on locally.")
    if not cfg["enabled"]:
        raise Refused("REFUSED: frontier delegation is off. It is off by default. Work on locally.")
    if task_type not in cfg["allowed_task_types"]:
        raise Refused("REFUSED: task_type %r is not allowed. Allowed: %s" % (task_type, ", ".join(cfg["allowed_task_types"]) or "(none)"))
    if auto and task_type not in cfg["auto_task_types"]:
        raise Refused("REFUSED: task_type %r is not in auto_task_types. Use ask_frontier (the user approves each call)." % task_type)
    name = provider or cfg["default_provider"]
    prov = cfg["providers"].get(name)
    if not prov:
        raise Refused("REFUSED: provider %r is not defined in delegate.json (set default_provider)." % name)
    if not prov.get("model") and prov["kind"] != "cli":
        raise Refused("REFUSED: provider %r has an empty model in delegate.json. Fill in a model id." % name)
    lim = cfg["limits"]
    max_out = min(int(max_output_tokens or lim["max_output_tokens_per_call"]), int(lim["max_output_tokens_per_call"]))
    text = _gather(prompt, files, cfg)
    scan_secrets(text)
    in_est = int(oc.est_tokens(text) * 1.25)   # margin: a vendor tokenizer is not ours
    if in_est > int(lim["max_input_tokens_per_call"]):
        raise Refused("REFUSED: input is about %d tokens, the cap is %d. Send less." % (in_est, lim["max_input_tokens_per_call"]))

    # worst-case cost of this call, used for the reservation
    usd_max = _usd(prov, in_est, max_out)
    cap_usd = float(lim["max_usd_per_day"])
    if cap_usd > 0 and usd_max is None:
        raise Refused("REFUSED: provider %r has no price set (usd_per_mtok_in / usd_per_mtok_out), so the dollar cap cannot be "
                      "enforced. Fill in the prices from the vendor's pricing page, or set max_usd_per_day to 0." % name)
    cid, day = uuid.uuid4().hex[:12], today()
    with _locked():
        s = spent(day)
        if s["calls"] + 1 > int(lim["max_calls_per_day"]):
            raise Refused("REFUSED: daily call cap reached (%d). Work on locally." % lim["max_calls_per_day"])
        if s["tokens"] + in_est + max_out > int(lim["max_tokens_per_day"]):
            raise Refused("REFUSED: daily token budget would be exceeded (used %d of %d, this call may use up to %d). Work on locally."
                          % (s["tokens"], lim["max_tokens_per_day"], in_est + max_out))
        if cap_usd > 0 and s["usd"] + (usd_max or 0) > cap_usd:
            raise Refused("REFUSED: daily dollar budget would be exceeded (used $%.4f of $%.2f, worst case for this call $%.4f). Work on locally."
                          % (s["usd"], cap_usd, usd_max))
        _append({"id": cid, "phase": "reserve", "day": day, "t": time.time(), "ts": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
                 "task_type": task_type, "provider": name, "tokens_max": in_est + max_out, "usd_max": usd_max})

    t0, ok, err, reply, pt, ct, est = time.time(), False, "", "", 0, 0, False
    try:
        reply, pt, ct, est = (_call_cli if prov["kind"] == "cli" else _call_api)(prov, text, max_out)
        ok = True
    except Refused as exc:
        err = str(exc)
    except Exception as exc:  # network, HTTP, parse
        err = "%s" % exc
    usd = _usd(prov, pt, ct) if ok else 0.0
    rec = {"id": cid, "phase": "done", "day": day, "t": time.time(), "ts": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
           "task_type": task_type, "provider": name, "model": prov.get("model", ""), "mode": "auto" if auto else "ask",
           "ok": ok, "prompt_tokens": pt, "completion_tokens": ct, "tokens_estimated": est, "usd": usd,
           "ms": int((time.time() - t0) * 1000), "prompt_chars": len(text),
           "prompt_sha256": hashlib.sha256(text.encode("utf-8", "replace")).hexdigest()[:16], "error": err[:300]}
    with _locked():
        _append(rec)
    if cfg.get("log_text", True):
        os.makedirs(CALLS, exist_ok=True)
        path = os.path.join(CALLS, cid + ".json")
        with open(path, "w", encoding="utf-8") as fh:
            json.dump({"id": cid, "task_type": task_type, "provider": name, "prompt": text, "reply": reply, "error": err}, fh)
        with contextlib.suppress(OSError):
            os.chmod(path, 0o600)
    if not ok:
        raise Refused("FRONTIER_FAILED: %s. Nothing usable came back; continue locally." % err)
    s = spent(day)
    return "%s\n\n[frontier call %s: %s %s, %d in / %d out tokens%s, $%s. Today: %d of %d tokens]" % (
        reply, cid, name, prov.get("model", "cli"), pt, ct, " (estimated)" if est else "",
        "unknown" if usd is None else "%.4f" % usd, s["tokens"], lim["max_tokens_per_day"])
