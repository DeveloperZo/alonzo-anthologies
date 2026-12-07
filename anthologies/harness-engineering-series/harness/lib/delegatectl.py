#!/usr/bin/env python3
"""Control frontier delegation from the shell:  hm delegate <command>

  status                 on or off, today's spend against the limits, providers and their models
  on                     set enabled=true and remove the kill switch
  off                    create the kill switch (stops every call at once) and set enabled=false
  limit NAME VALUE       change a limit: max_tokens_per_day, max_usd_per_day, max_calls_per_day,
                         max_input_tokens_per_call, max_output_tokens_per_call
  auto add|remove TYPE   let a task type run without a prompt to you (auto_frontier)
  tail [N]               the last N delegated calls (default 10)
  show ID                the full text of one call (needs log_text=true)
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import delegate_core as dc  # noqa: E402


def _write(cfg_changes):
    try:
        with open(dc.CONF, encoding="utf-8") as fh:
            cfg = json.load(fh)
    except FileNotFoundError:
        sys.exit("No %s. Run the harness install.sh first." % dc.CONF)
    cfg_changes(cfg)
    tmp = dc.CONF + ".tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        json.dump(cfg, fh, indent=2)
        fh.write("\n")
    os.replace(tmp, dc.CONF)
    try:
        os.chmod(dc.CONF, 0o600)
    except OSError:
        pass


def status():
    cfg = dc.load_config()
    lim, s = cfg["limits"], dc.spent()
    print("frontier delegation: %s" % dc.state_line())
    print("today: %d of %d tokens, $%.4f of $%.2f, %d of %d calls" % (
        s["tokens"], lim["max_tokens_per_day"], s["usd"], lim["max_usd_per_day"], s["calls"], lim["max_calls_per_day"]))
    print("allowed task types: %s" % (", ".join(cfg["allowed_task_types"]) or "(none)"))
    print("no-prompt (auto) task types: %s" % (", ".join(cfg["auto_task_types"]) or "(none)"))
    for name, p in cfg["providers"].items():
        miss = []
        if p["kind"] != "cli" and not p.get("model"):
            miss.append("no model")
        if p["kind"] != "cli" and not os.environ.get(p.get("key_env", "")):
            miss.append("%s not set in this shell" % p.get("key_env"))
        if p["kind"] != "cli" and (p.get("usd_per_mtok_in") is None or p.get("usd_per_mtok_out") is None):
            miss.append("no prices")
        print("  provider %-11s %-14s model=%-24s %s%s" % (
            name, p["kind"], p.get("model") or "-", "default " if name == cfg["default_provider"] else "",
            ("NOT READY: " + ", ".join(miss)) if miss else "ready"))


def main(argv):
    if not argv or argv[0] in ("-h", "--help", "help"):
        print(__doc__)
        return
    cmd, rest = argv[0], argv[1:]
    if cmd == "status":
        status()
    elif cmd == "on":
        _write(lambda c: c.update(enabled=True))
        if os.path.exists(dc.KILL):
            os.remove(dc.KILL)
        print("Frontier delegation is ON. It spends money, up to the limits below.")
        status()
    elif cmd == "off":
        os.makedirs(dc.HDIR, exist_ok=True)
        open(dc.KILL, "w").close()
        try:
            _write(lambda c: c.update(enabled=False))
        except SystemExit:
            pass
        print("Frontier delegation is OFF. Kill switch file: %s" % dc.KILL)
    elif cmd == "limit" and len(rest) == 2 and rest[0] in dc.DEFAULTS["limits"]:
        val = float(rest[1]) if "usd" in rest[0] else int(rest[1])
        _write(lambda c: c.setdefault("limits", {}).update({rest[0]: val}))
        print("%s = %s" % (rest[0], val))
    elif cmd == "auto" and len(rest) == 2 and rest[0] in ("add", "remove"):
        def edit(c):
            cur = [t for t in c.get("auto_task_types", []) if t != rest[1]]
            if rest[0] == "add":
                if rest[1] not in c.get("allowed_task_types", []):
                    sys.exit("%s is not in allowed_task_types." % rest[1])
                cur.append(rest[1])
            c["auto_task_types"] = cur
        _write(edit)
        print("auto task types: %s" % (", ".join(dc.load_config()["auto_task_types"]) or "(none)"))
    elif cmd == "tail":
        n = int(rest[0]) if rest else 10
        done = [r for r in dc.read_ledger() if r.get("phase") == "done"][-n:]
        for r in done:
            print("%s %s %-14s %-10s %s in=%s out=%s $%s %s" % (
                r["ts"], r["id"], r["task_type"], r["provider"], "ok " if r["ok"] else "ERR",
                r["prompt_tokens"], r["completion_tokens"], r["usd"], r.get("error", "")))
        if not done:
            print("no delegated calls yet")
    elif cmd == "show" and rest:
        path = os.path.join(dc.CALLS, os.path.basename(rest[0]) + ".json")
        try:
            with open(path, encoding="utf-8") as fh:
                print(json.dumps(json.load(fh), indent=2))
        except OSError:
            sys.exit("no stored text for call %s (log_text may be false)" % rest[0])
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main(sys.argv[1:])
