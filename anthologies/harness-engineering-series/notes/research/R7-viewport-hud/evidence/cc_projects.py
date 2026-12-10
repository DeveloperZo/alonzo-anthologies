import json, glob, os, datetime as dt
H = os.path.expanduser("~"); T0 = dt.datetime.combine(dt.datetime.now().astimezone().date(), dt.time()).astimezone().timestamp()
def iso(s): return dt.datetime.fromisoformat(s.replace("Z", "+00:00")).timestamp()
by = {}; seen = set()
for f in glob.glob(H + "/.claude/projects/**/*.jsonl", recursive=True):
    if os.path.getmtime(f) < T0: continue
    proj = os.path.relpath(f, H + "/.claude/projects").split(os.sep)[0]
    for l in open(f, encoding="utf-8", errors="ignore"):
        if '"usage"' not in l: continue
        try: o = json.loads(l)
        except Exception: continue
        m = o.get("message") or {}; u = m.get("usage")
        if not u or not m.get("model") or m["model"].startswith("<") or iso(o["timestamp"]) < T0: continue
        k = (m.get("id"), o.get("requestId"))
        if k[0] and k in seen: continue
        seen.add(k); v = by.setdefault((proj, o.get("sessionId"), m["model"], o.get("cwd")), [0, 0, 0, None])
        v[0] += 1; v[1] += (u.get("input_tokens") or 0) + (u.get("cache_creation_input_tokens") or 0) + (u.get("output_tokens") or 0); v[2] += u.get("cache_read_input_tokens") or 0
        v[3] = max(v[3] or 0, iso(o["timestamp"]))
for k, v in by.items(): print(k, v[:3], dt.datetime.fromtimestamp(v[3]).strftime("%H:%M"))
