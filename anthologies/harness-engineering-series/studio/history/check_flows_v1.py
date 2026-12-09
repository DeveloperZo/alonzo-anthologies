#!/usr/bin/env python3
"""Check GET /api/viewport/flows (v1 shape) against the raw records, recomputed here without Studio's code.
  habaneropowder: the recorder's /h/requests on habanero | items: Factory usage.jsonl rows with check true + Studio runs.jsonl finished
  frontier: ~/.claude/projects/**/*.jsonl usage per message id (largest per id), by model name
  live: two GET /slots on habanero 2 s apart, n_decoded change per busy slot, summed, against routes[habaneropowder].live_tok_s
Usage: python check_flows_v1.py <studio-login-url-file> <recorder-key-file> <habanero-key-file> <out.json>
"""
import glob, json, os, sys, time, urllib.request
from datetime import datetime
login, rkf, hkf, out = sys.argv[1:5]
key = open(login).read().strip().split("k=")[1]; rk = open(rkf).read().strip(); hk = open(hkf).read().strip()
get = lambda u, h: json.loads(urllib.request.urlopen(urllib.request.Request(u, headers=h), timeout=20).read())
lo = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0).timestamp(); hi = time.time() - 60
api = get("http://127.0.0.1:4321/api/viewport/flows?from=%s&to=%s" % (lo, hi), {"x-studio-key": key})
res = {"from": lo, "to": hi, "checks": []}
chk = lambda n, a, b: res["checks"].append({"what": n, "api": a, "raw": b, "equal": a == b})
reqs = [r for r in get("http://100.99.221.23:4390/h/requests?day=" + datetime.now().strftime("%Y-%m-%d"), {"Authorization": "Bearer " + rk})["requests"] if lo <= r["t1"] < hi]
row = lambda o, r: next((x for x in api["rows"] if x["origin"] == o and x["route"] == r), {})
lp = [r for r in reqs if r["caller"] in ("factory", "studio")]; un = [r for r in reqs if r["caller"] not in ("factory", "studio")]
chk("lemonpepper x habaneropowder [requests, tokens_in, tokens_out]", [row("lemonpepper", "habaneropowder").get(k) for k in ("requests", "tokens_in", "tokens_out")], [len(lp), sum(r["prompt"] for r in lp), sum(r["gen"] for r in lp)])
chk("unknown origin x habaneropowder [requests, tokens_in, tokens_out]", [row(None, "habaneropowder").get(k) for k in ("requests", "tokens_in", "tokens_out")] if un else None, [len(un), sum(r["prompt"] for r in un), sum(r["gen"] for r in un)] if un else None)
hp = next(x for x in api["routes"] if x["route"] == "habaneropowder")
chk("route total habaneropowder = all recorder records [tokens_in, tokens_out]", [hp["tokens_in"], hp["tokens_out"]], [sum(r["prompt"] for r in reqs), sum(r["gen"] for r in reqs)])
fac = sum(1 for l in open(r"F:\Programming\williams-home-library\Factory\pipelines\runs\usage.jsonl", encoding="utf-8") if l.strip() and (lambda u: lo <= u["t1"] < hi and u.get("check") is True)(json.loads(l)))
rl = os.path.join(os.path.dirname(__file__), "..", "data", "runs.jsonl")
stu = sum(1 for l in open(rl, encoding="utf-8") if l.strip() and (lambda r: r["state"] == "finished" and lo <= datetime.fromisoformat(r["ts"].replace("Z", "+00:00")).timestamp() < hi)(json.loads(l))) if os.path.exists(rl) else 0
chk("items_done lemonpepper x habaneropowder (Factory checks passed + Studio runs finished)", row("lemonpepper", "habaneropowder").get("items_done"), fac + stu)
msgs = {}
for p in glob.glob(os.path.join(os.path.expanduser("~"), ".claude", "projects", "**", "*.jsonl"), recursive=True):
    if os.path.getmtime(p) < lo: continue
    for l in open(p, encoding="utf-8"):
        if '"usage"' not in l: continue
        try: j = json.loads(l)
        except ValueError: continue
        m = j.get("message") or {}; u = m.get("usage")
        if not u or not j.get("timestamp") or not m.get("model") or m["model"] == "<synthetic>": continue
        t = datetime.fromisoformat(j["timestamp"].replace("Z", "+00:00")).timestamp()
        if not (lo <= t < hi): continue
        k = (m.get("id") or "") + (j.get("requestId") or ""); v = [u.get("input_tokens") or 0, u.get("cache_read_input_tokens") or 0, u.get("cache_creation_input_tokens") or 0, u.get("output_tokens") or 0]
        old = msgs.get(k, (m["model"], v)); msgs[k] = (m["model"], [max(a, b) for a, b in zip(old[1], v)])
for model in sorted({m for m, _ in msgs.values()}):
    vs = [v for m, v in msgs.values() if m == model]
    chk("lemonpepper x %s [requests, tokens_in, tokens_out]" % model, [row("lemonpepper", model).get(k) for k in ("requests", "tokens_in", "tokens_out")], [len(vs), sum(v[0] + v[1] + v[2] for v in vs), sum(v[3] for v in vs)])
H = {"Authorization": "Bearer " + hk}
dec = lambda s: ((s.get("next_token") or [{}])[0] if isinstance(s.get("next_token"), list) else (s.get("next_token") or {})).get("n_decoded") or 0
a = get("http://100.99.221.23:8080/slots", H); ta = time.time()
live = next(x for x in get("http://127.0.0.1:4321/api/viewport/flows", {"x-studio-key": key})["routes"] if x["route"] == "habaneropowder")["live_tok_s"]
time.sleep(1.5); vs = {s["id"]: s for s in get("http://127.0.0.1:4321/api/viewport", {"x-studio-key": key})["slots"]}; time.sleep(0.5); b = get("http://100.99.221.23:8080/slots", H); tb = time.time()
per = [round((dec(y) - dec(x)) / (tb - ta), 1) for x, y in zip(a, b) if x.get("is_processing") and y.get("is_processing") and x.get("id_task") == y.get("id_task") and dec(y) >= dec(x) > 0]
# per slot: raw n_decoded change over the 2 s window vs the speed Studio shows for that slot mid-window; a slot that changed task is left out
pairs = [(x["id"], round((dec(y) - dec(x)) / (tb - ta), 1), vs.get(x["id"], {}).get("tps")) for x, y in zip(a, b) if x.get("is_processing") and y.get("is_processing") and x.get("id_task") == y.get("id_task") and dec(y) >= dec(x) > 0]
res["live"] = {"api_live_tok_s_all_slots": live, "per_slot_raw_vs_api": pairs, "within_15pct": bool(pairs) and all(p[2] is not None and abs(p[2] - p[1]) <= 0.15 * p[1] for p in pairs)}
res["all_equal"] = all(c["equal"] for c in res["checks"])
json.dump(res, open(out, "w"), indent=1); print(json.dumps(res, indent=1))
