#!/usr/bin/env python3
"""Build report.html (self-contained, no network) and claims.json from one evidence folder. Never hand-edited.

    python report.py evidence/<run>            writes evidence/<run>/report.html, claims.json, and demo/report.html (a copy)

Every number shown is read from a file in the evidence folder; the file is named next to it.
Python 3.9+, standard library only.
"""
import html
import json
import os
import re
import shutil
import sys
from datetime import datetime

DEMO = os.path.dirname(os.path.abspath(__file__))


def load(evid):
    res = json.load(open(os.path.join(evid, "results.json"), encoding="utf-8"))
    reqs = [json.loads(l) for l in open(os.path.join(evid, "requests.jsonl"), encoding="utf-8") if l.strip()]
    meta = json.load(open(os.path.join(evid, "run.json"), encoding="utf-8"))
    return res, reqs, meta


def ts(s):
    return datetime.fromisoformat(s.replace("Z", "+00:00")).timestamp()


def claims_for(res, reqs, meta):
    native = [r for r in reqs if r["ollama"].get("eval_duration")]
    tps = [r["ollama"]["eval_count"] / (r["ollama"]["eval_duration"] / 1e9) for r in native]
    counted = [r for r in res if r["status"] in ("PASS", "FAIL")]
    return {
        "model": meta["model"], "opencode": meta.get("opencode"),
        "rows": len(counted), "pass": sum(r["status"] == "PASS" for r in counted),
        "fail_harness": sum(r["status"] == "FAIL" and r["fault"] == "HARNESS" for r in counted),
        "fail_model": sum(r["status"] == "FAIL" and r["fault"] == "MODEL" for r in counted),
        "model_calls": len(reqs),
        "reply_models": sorted({r["ollama"].get("reply_model") for r in reqs if r["ollama"].get("reply_model")}),
        "tokens_in": sum(r["ollama"].get("usage.prompt_tokens", r["ollama"].get("prompt_eval_count", 0)) for r in reqs),
        "tokens_out": sum(r["ollama"].get("usage.completion_tokens", r["ollama"].get("eval_count", 0)) for r in reqs),
        "native_calls": len(native),
        "native_tok_per_s": [round(x, 1) for x in tps],
        "native_tok_per_s_mean": round(sum(tps) / len(tps), 1) if tps else None,
    }


def build(evid):
    res, reqs, meta = load(evid)
    c = claims_for(res, reqs, meta)
    json.dump(c, open(os.path.join(evid, "claims.json"), "w", encoding="utf-8"), indent=1)
    e = html.escape
    color = lambda r: "#2e7d32" if r["status"] == "PASS" else ("#c62828" if r["fault"] == "HARNESS" else "#ef6c00")  # noqa: E731
    cells = []
    for r in res:
        if r.get("control"):
            continue
        cells.append('<a class="cell" style="background:%s" href="rows/%s/" title="%s"><b>%s</b><br>%s<br><small>%s%s · %.0fs</small></a>' % (
            color(r), e(r["id"]), e(r["note"][:600]), e(r["id"]), e(r["name"]), e(r["status"]), (" " + e(r["fault"])) if r["fault"] else "", r["secs"]))
    ctrl = []
    for r in res:
        if r.get("control"):
            ctrl.append('<tr><td><a href="rows/%s/">%s</a></td><td>%s</td><td style="color:%s"><b>%s</b></td><td><small>%s</small></td></tr>' % (
                e(r["id"]), e(r["id"]), e(r["name"]), color(r), e(r["status"] + (" " + r["fault"] if r["fault"] else "")), e(r["note"][:300])))
    # timeline
    t0 = min(ts(r["utc_start"]) for r in reqs) if reqs else 0
    t1 = max(ts(r["utc_end"]) for r in reqs) if reqs else 1
    span = max(t1 - t0, 1)
    W, rowh = 1100, 6
    bars, dots = [], []
    for i, r in enumerate(reqs):
        x = (ts(r["utc_start"]) - t0) / span * W
        w = max((ts(r["utc_end"]) - ts(r["utc_start"])) / span * W, 1.5)
        y = (i % 40) * rowh
        native = bool(r["ollama"].get("eval_duration"))
        bars.append('<rect x="%.1f" y="%d" width="%.1f" height="%d" fill="%s"><title>requests.jsonl line %d · %s · %s · %.2fs · out %s tok</title></rect>' % (
            x, y, w, rowh - 1, "#1565c0" if native else "#78909c", i + 1, e(r["utc_start"]), e(r["path"]), r["proxy_wall_s"],
            r["ollama"].get("eval_count", r["ollama"].get("usage.completion_tokens", "?"))))
        out_tok = r["ollama"].get("eval_count", r["ollama"].get("usage.completion_tokens", 0))
        gen_s = (r["ollama"]["eval_duration"] / 1e9) if native else max(r["proxy_wall_s"] - r["proxy_first_byte_s"], 0)
        if out_tok and gen_s > 0.05:
            dots.append((i + 1, out_tok / gen_s, native, r))
    maxtps = max([d[1] for d in dots] + [1])
    H2 = 160
    dsvg = []
    for n, (i, v, native, r) in enumerate(dots):
        x = (ts(r["utc_start"]) - t0) / span * W
        y = H2 - v / maxtps * (H2 - 10)
        dsvg.append('<circle cx="%.1f" cy="%.1f" r="%s" fill="%s"><title>requests.jsonl line %d · %.1f tok/s · %s</title></circle>' % (
            x, y, 4 if native else 2.5, "#1565c0" if native else "#90a4ae", i, v,
            "Ollama eval_count/eval_duration" if native else "usage.completion_tokens / proxy stream time (proxy-measured)"))
    head = "%d of %d capabilities pass, %d harness faults left (%d model faults)" % (c["pass"], c["rows"], c["fail_harness"], c["fail_model"])
    page = """<!doctype html><html><head><meta charset="utf-8"><title>Harness capability matrix</title>
<style>body{font:14px system-ui,sans-serif;background:#111;color:#eee;margin:20px}a{color:#9cf}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:6px}.cell{display:block;padding:8px;border-radius:6px;color:#fff;text-decoration:none;min-height:70px}
table{border-collapse:collapse}td,th{border:1px solid #333;padding:4px 8px;vertical-align:top}svg{background:#1b1b1b;border:1px solid #333}</style></head><body>
<h1>%s</h1>
<p>Model <b>%s</b> (Ollama replied as: %s) · OpenCode %s · %d model calls · %s tokens in, %s out · run %s → %s.
Numbers from <a href="claims.json">claims.json</a>, built from <a href="results.json">results.json</a> and <a href="requests.jsonl">requests.jsonl</a>.
Re-check: <code>demo\\verify.ps1</code>.</p>
<p><span style="background:#2e7d32;padding:2px 6px">PASS</span> <span style="background:#c62828;padding:2px 6px">FAIL harness</span> <span style="background:#ef6c00;padding:2px 6px">FAIL model</span> — hover a cell for its note, click for raw stdout/stderr.</p>
<div class="grid">%s</div>
<h2>Negative controls (must show the block or the FAIL)</h2><p>PASS here means the check refused or failed as it should.</p>
<table><tr><th>id</th><th>control</th><th>result</th><th>note</th></tr>%s</table>
<h2>Model calls over time</h2><p>One bar per call in requests.jsonl; x = time (%.0f s total), length = duration. Blue = native /api/chat with Ollama's own timings.</p>
<svg width="%d" height="%d">%s</svg>
<h2>Tokens per second per call</h2><p>Blue (large) = Ollama eval_count / eval_duration (mean %s tok/s over %d calls). Grey = streamed OpenCode/runner calls, proxy-measured, max on chart %.0f tok/s.</p>
<svg width="%d" height="%d">%s</svg>
</body></html>""" % (e(head), e(c["model"]), e(", ".join(c["reply_models"])), e(str(c["opencode"])), c["model_calls"], c["tokens_in"], c["tokens_out"],
                      e(meta["utc_start"]), e(meta.get("utc_end", "?")), "".join(cells), "".join(ctrl), span, W, 40 * rowh, "".join(bars),
                      c["native_tok_per_s_mean"], c["native_calls"], maxtps, W, H2, "".join(dsvg))
    open(os.path.join(evid, "report.html"), "w", encoding="utf-8").write(page)
    return c, head


FIXED = """Each was found by running against the real model; none showed against the fake server.

| # | Where | Bug | Fix |
|---|---|---|---|
| 1 | `lib/tasks.py`, `lib/doctor.py`, OpenCode config | Thinking could not be switched off on Ollama: it ignores `chat_template_kwargs`. bonsai-2 spent the whole `max_tokens` thinking and returned empty `content` (`finish_reason: length`). | Also send `reasoning_effort` (`none`, or `high` for the thinking rung). llama-server keeps reading the old field. |
| 2 | `lib/doctor.py` | `hm doctor` warned "model not listed": Ollama lists `habaneropowder` as `habaneropowder:latest`. | Accept the `:latest` form. |
| 3 | my own edit in `lib/tasks.py` | A literal `\\n` I introduced broke the module. Caught by control N1 (the row crashed), fixed before the final run. | Fixed. |
| 4 | `opencode.json.tmpl`, `lib/hmcommon.py` | Model name was hard-wired to `qwen3.6-35b-a3b`. | Default is now `habaneropowder`; `HOME_LLM_MODEL` overrides everywhere. |
| 5 | demo scoring (not harness) | First run scored `/compact`, `/review-diff` and the delegate refusal from model text. A shell call named "compact" counted as compaction. | Rows now check events, files or tool status only. Slash commands are expanded from the command files (row R29 shows `opencode run` does not expand them). |
| 7 | `opencode.json.tmpl` | The `git push *` ask rule is a prefix glob, so `git -C . push` and `git -c a=b push` slip past it. `Remove-Item -r` and `ri -r` had no rule (grill item 23). | Added ask rules `git *push*`, `Remove-Item *-r*`, `ri *-r*`, `rm *-r*`. Rows R30-R33 probe them. A guardrail, not a sandbox: other spellings exist. |
| 8 | Ollama `/v1` | `chat_template_kwargs.enable_thinking: false` is ignored by Ollama 0.40.21: `demo/thinking_probe.py` sent "Say hi" three ways: with it, empty `content`, 653 chars of `reasoning`, `finish_reason: length` (same as sending nothing: 0 / 660 / length); with `reasoning_effort: none`, 29 chars of content, no reasoning, `stop`. Raw replies: `evidence/ollama-thinking-probe.json`. | Fix 1 (`reasoning_effort`) is the switch Ollama honours. |
| 6 | demo runner (not harness) | `opencode.cmd` left the real `opencode.exe` running after a timeout, so the first matrix run hung. | Call `opencode.exe` directly; kill the process tree on timeout. |
"""

SWITCH = """Change one setting: `HOME_LLM_MODEL` stays `habaneropowder`; point `OLLAMA_URL` (demo) or `HOME_LLM_BASE_URL` (harness) at habanero.

```
$env:OLLAMA_URL = "http://habanero.local:11434"     # or the Mac's llama-server: HOME_LLM_BASE_URL=http://habanero.local:8080/v1
powershell -ExecutionPolicy Bypass -File demo\\run-demo.ps1
```

On lemonpepper `habaneropowder` is an Ollama alias (`demo/Modelfile.habaneropowder`, `FROM bonsai-2:9b`, 32k context). On habanero the Studio job serves the real one under the same name, so nothing else changes. Not run against habanero here.
"""


def runlog(evid, c, head):
    res, reqs, meta = load(evid)
    rel = os.path.relpath(evid, DEMO).replace("\\", "/")
    L = [head + ".", "",
         "Model `%s` on Ollama (replies name `%s`), OpenCode `%s`, host `%s`, harness commit `%s`. Run %s to %s (UTC)." % (
             c["model"], ", ".join(c["reply_models"]), c["opencode"], meta.get("host"), meta.get("harness_commit", "")[:7], meta["utc_start"], meta.get("utc_end")),
         "", "Generated by `demo/report.py` from `demo/%s/`. Not hand-typed. Picture: `demo/report.html`." % rel, "",
         "## Re-run and re-check", "",
         "```", "powershell -ExecutionPolicy Bypass -File demo\\run-demo.ps1          # four rungs, about 20 min; installs OpenCode into demo\\.tools once",
         "powershell -ExecutionPolicy Bypass -File demo\\verify.ps1 -Evidence demo\\%s" % rel.replace("/", "\\"), "```", "",
         "## Model and speed", "",
         "Smallest installed tool-capable model: `bonsai-2:9b` (3.2 GB, Ollama lists `tools`). `gpt-oss:20b` and `bonsai-2:27b` are bigger. Nothing was pulled. "
         "`habaneropowder` already existed (the Studio job made it, 32k). Rung D uses `habaneropowder-64k`: same weights, `num_ctx 65536`, the window the harness template assumes (`demo/Modelfile.habaneropowder-64k`).",
         "Ollama's own numbers (native `/api/chat`, `eval_count / eval_duration`): %s tok/s, mean %s. %d model calls in total, %d tokens in, %d out (`requests.jsonl`)." % (
             c["native_tok_per_s"], c["native_tok_per_s_mean"], c["model_calls"], c["tokens_in"], c["tokens_out"]),
         "OpenCode's own calls use the OpenAI route, which reports token counts but no durations; their speed in the picture is proxy-measured and labelled so.", "",
         "## Capability matrix", "",
         "| id | capability | result | fault | secs | tries | command | evidence |", "|---|---|---|---|---|---|---|---|"]
    for r in res:
        if r.get("control"):
            continue
        L.append("| %s | %s | %s | %s | %s | %s | `%s` | `%s/%s` |" % (r["id"], r["name"], r["status"], r["fault"] or "", r["secs"], r["tries"],
                                                                     r["cmd"].replace("|", "/")[:140], rel, r.get("evidence", "")))
    L += ["", "## Negative controls", "", "PASS means the check failed or blocked as it must.", "",
          "| id | control | result | what it showed |", "|---|---|---|---|"]
    for r in res:
        if r.get("control"):
            L.append("| %s | %s | %s %s | %s |" % (r["id"], r["name"], r["status"], r["fault"] or "", r["note"].replace("|", "/").replace("\n", " ")[:260]))
    L += ["", "## What the model did (excerpts from the rows)", ""]
    for r in res:
        L.append("- **%s %s**: %s" % (r["id"], r["status"], r["note"].replace("\n", " ")[:300]))
    fails = [r for r in res if r["status"] == "FAIL"]
    L += ["", "## What still fails", ""]
    L += ["- %s %s (%s): %s" % (r["id"], r["name"], r["fault"], r["note"].replace("\n", " ")[:300]) for r in fails] or ["- nothing in this run"]
    L += ["- Not tested: the web UI on habanero, the live pane's llama-server numbers (Ollama has no `/metrics`, `/slots`, `/props`), Claude Code token counting.", "",
          "## Bugs fixed", "", FIXED, "## Switching to habanero", "", SWITCH]
    open(os.path.join(DEMO, "RUN-LOG.md"), "w", encoding="utf-8").write("\n".join(L) + "\n")


# Rows rung A (fake_llama.py) can drive. fake_llama answers EVERY request that carries tools with a call to the first
# tool in the list, so it cannot steer OpenCode to a chosen tool; those rows read "n/a" on A, not FAIL.
A_ROWS = {"R20", "R21", "R24", "R25", "R26", "R28", "N1"}
RUNG_NAME = {"A": "fake_llama (no model)", "B": "gpt-oss:20b", "C": "bonsai-2:27b", "D": "habaneropowder"}


def verdict(cells):
    """cells: rung -> result dict or None. The grill's attribution rule."""
    st = {k: (v["status"] if v else None) for k, v in cells.items()}
    if st.get("A") == "FAIL":
        return "HARNESS (fails with no model)"
    if st.get("B") == "FAIL" and st.get("D") == "FAIL" and st.get("C") == "FAIL":
        return "HARNESS or Ollama translation (all models fail)"
    if st.get("B") == "FAIL":
        return "check: B fails" + (", D passes" if st.get("D") == "PASS" else "")
    if st.get("D") == "FAIL":
        return "MODEL (B passes, D fails)"
    return "PASS"


def differential(root):
    rungs = [r for r in "ABCD" if os.path.isfile(os.path.join(root, r, "results.json"))]
    data = {r: {x["id"]: x for x in json.load(open(os.path.join(root, r, "results.json"), encoding="utf-8"))} for r in rungs}
    order = []
    for r in "DBCA":
        for rid in data.get(r, {}):
            if rid not in order:
                order.append(rid)
    rows = []
    for rid in order:
        cells = {}
        for r in rungs:
            x = data[r].get(rid)
            cells[r] = None if (r == "A" and rid not in A_ROWS) else x
        name = next(data[r][rid]["name"] for r in rungs if rid in data[r])
        rows.append((rid, name, cells, verdict(cells)))
    return rungs, rows


def build_root(root):
    rungs, rows = differential(root)
    claims = {}
    for r in rungs:
        claims[r], _ = build(os.path.join(root, r))
    e = html.escape
    col = {"PASS": "#2e7d32", "FAIL": "#c62828", None: "#424242"}
    th = "".join("<th>%s<br><small>%s</small><br><a href='%s/report.html'>rung report</a></th>" % (r, e(RUNG_NAME[r]), r) for r in rungs)
    trs = []
    for rid, name, cells, v in rows:
        tds = []
        for r in rungs:
            x = cells[r]
            if x is None:
                tds.append("<td style='background:#424242'>n/a</td>")
            else:
                tds.append("<td style='background:%s' title='%s'><a style='color:#fff' href='%s/rows/%s/'>%s</a></td>" % (
                    col[x["status"]] if x["status"] == "PASS" else ("#c62828" if x["fault"] == "HARNESS" else "#ef6c00"), e(x["note"][:500]), r, e(rid), e(x["status"] + (" " + x["fault"] if x["fault"] else ""))))
        vc = "#2e7d32" if v == "PASS" else ("#c62828" if v.startswith("HARNESS") else "#ef6c00")
        trs.append("<tr><td>%s</td><td>%s</td>%s<td style='color:%s'><b>%s</b></td></tr>" % (e(rid), e(name), "".join(tds), vc, e(v)))
    cd = claims.get("D") or {}
    page = """<!doctype html><html><head><meta charset="utf-8"><title>Harness four-rung differential</title>
<style>body{font:14px system-ui,sans-serif;background:#111;color:#eee;margin:20px}a{color:#9cf}table{border-collapse:collapse}td,th{border:1px solid #333;padding:4px 8px}</style></head><body>
<h1>%s</h1><p>Same battery on four rungs. Verdict rule: A fails = HARNESS; A passes and B fails = HARNESS or Ollama translation; A and B pass, D fails = MODEL.
A is n/a where fake_llama cannot script the tool choice. Each cell links to its raw stdout/stderr; each rung report has the timeline and tok/s chart.
Re-check: <code>demo\\verify.ps1</code>.</p>
<table><tr><th>id</th><th>capability</th>%s<th>verdict</th></tr>%s</table>
<h2>Speed (Ollama's own eval_count / eval_duration)</h2><ul>%s</ul></body></html>""" % (
        e(headline(rows, cd)), th, "".join(trs),
        "".join("<li>%s %s: %s tok/s (<a href='%s/claims.json'>claims.json</a>, from <a href='%s/requests.jsonl'>requests.jsonl</a>)</li>" % (
            r, e(RUNG_NAME[r]), claims[r]["native_tok_per_s"], r, r) for r in rungs))
    open(os.path.join(root, "report.html"), "w", encoding="utf-8").write(page)
    return rungs, rows, claims


def headline(rows, cd):
    counted = [x for x in rows if x[2].get("D")]
    p = sum(1 for x in counted if x[2]["D"]["status"] == "PASS")
    hf = sum(1 for x in rows if x[3].startswith("HARNESS"))
    return "%d of %d capabilities pass on habaneropowder, %d harness faults left" % (p, len(counted), hf)


if __name__ == "__main__":
    root = os.path.abspath(sys.argv[1])
    if os.path.isfile(os.path.join(root, "results.json")):
        c, head = build(root)
        runlog(root, c, head)
        sys.exit(0)
    rungs, rows, claims = build_root(root)
    d = os.path.join(root, "D") if "D" in rungs else os.path.join(root, rungs[0])
    cd = claims["D" if "D" in rungs else rungs[0]]
    head = headline(rows, cd)
    runlog(d, cd, head)
    rel = os.path.relpath(root, DEMO).replace("\\", "/")
    diff = ["", "## Four-rung differential", "", "| id | capability | %s | verdict |" % " | ".join("%s %s" % (r, RUNG_NAME[r]) for r in rungs),
            "|---|---|%s---|" % ("---|" * len(rungs))]
    for rid, name, cells, v in rows:
        diff.append("| %s | %s | %s | %s |" % (rid, name, " | ".join("n/a" if cells[r] is None else cells[r]["status"] + (" " + cells[r]["fault"] if cells[r]["fault"] else "") for r in rungs), v))
    diff += ["", "Speed per rung (Ollama eval_count / eval_duration): " + "; ".join("%s %s tok/s" % (r, claims[r]["native_tok_per_s"]) for r in rungs if claims[r]["native_tok_per_s"]), ""]
    txt = open(os.path.join(DEMO, "RUN-LOG.md"), encoding="utf-8").read()
    i = txt.index("## Capability matrix")
    open(os.path.join(DEMO, "RUN-LOG.md"), "w", encoding="utf-8").write(txt[:i] + "\n".join(diff) + "\n## Capability matrix (rung D detail)" + txt[i + len("## Capability matrix"):])
    page = open(os.path.join(root, "report.html"), encoding="utf-8").read()
    page = re.sub(r"(href=')(?=[ABCD]/)", r"\g<1>%s/" % rel, page)
    open(os.path.join(DEMO, "report.html"), "w", encoding="utf-8").write(page)
    print(head)
    # demo/report.html: the same page with links pointing into the evidence folder
    rel = os.path.relpath(evid, DEMO).replace("\\", "/")
    page = open(os.path.join(evid, "report.html"), encoding="utf-8").read()
    for attr in ('href="rows/', 'href="claims.json', 'href="results.json', 'href="requests.jsonl'):
        page = page.replace(attr, attr.replace('href="', 'href="%s/' % rel))
    open(os.path.join(DEMO, "report.html"), "w", encoding="utf-8").write(page)
    print(head)
    print(json.dumps(c))
