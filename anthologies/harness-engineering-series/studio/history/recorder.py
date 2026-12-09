#!/usr/bin/env python3
"""Viewport history recorder: writes down every request habanero (llama.cpp) processes, whoever sent it.

Runs as its own process, never inside the model server. Stdlib only (Python 3.8+). It only sends GET requests to habanero.
  - polls  GET <llama>/slots   twice a second  -> one lifecycle record per request (start, first token, end, slot, tokens)
  - polls  GET <llama>/metrics once a second   -> counter samples (tokens read/written totals, deferred, processing)
  - polls  GET <meter>/meter/stats (port 8081 meter) -> joins the caller and the exact token counts to each record
  - serves GET /h/health, /h/days, /h/requests?day=, /h/samples?day=&step=   (needs the key, Bearer or ?k=)
Files (daily, rotated by local day, kept KEEP_DAYS):  requests-YYYY-MM-DD.jsonl  samples-YYYY-MM-DD.jsonl
Request record: {id, day, src, slot, task, t0, tf, t1, prompt, gen, tps, caller, how, landed, partial}
  t0/tf/t1 = start, first written token, end (epoch seconds; start and end are good to one poll, 0.5 s)
  how = 'meter' (named caller, exact counts from the 8081 meter) | 'direct' (did not come through 8081) | 'meter-only' | 'backfill'
shortcut: a request shorter than one poll (0.5 s) is not seen as a slot; if it came through 8081 it is still recorded from
the meter row; if it went direct it only shows in the counter samples. Run it on the Mac (install-mac.sh) when the Mac is reachable.
"""
import argparse
import json
import os
import re
import signal
import sys
import threading
import time
import urllib.request
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

VERSION = "history-3"
A = argparse.ArgumentParser()
A.add_argument("--llama", default=os.environ.get("VP_LLAMA", "http://127.0.0.1:8080"))
A.add_argument("--llama-key-file", default=os.environ.get("VP_LLAMA_KEY_FILE", ""))
A.add_argument("--meter", default=os.environ.get("VP_METER", ""))
A.add_argument("--meter-key-file", default=os.environ.get("VP_METER_KEY_FILE", ""))
# the one place history lives is habanero (install-mac.sh passes this path); ~/.studio/history on the PC was a stale copy
A.add_argument("--dir", default=os.environ.get("VP_DIR", os.path.join(os.path.expanduser("~"), ".arbitrage", "history", "data")))
A.add_argument("--bind", default=os.environ.get("VP_BIND", "127.0.0.1"))
A.add_argument("--port", type=int, default=int(os.environ.get("VP_PORT", "4390")))
A.add_argument("--serve-key-file", default=os.environ.get("VP_SERVE_KEY_FILE", ""))
A.add_argument("--keep-days", type=int, default=int(os.environ.get("VP_KEEP_DAYS", "45")))
ARGS = A.parse_args() if __name__ == "__main__" else A.parse_args([])

lock = threading.Lock()
S = {"slots": {}, "pending": [], "meter_rows": [], "meter_seen": set(), "polled": False, "started": time.time(),
     "llama_ok": None, "llama_err": "", "meter_ok": None, "meter_err": "", "last_slot": 0, "last_meter": 0, "last_sample": 0, "wrote": 0}
stop = threading.Event()


def day_of(t):
    return datetime.fromtimestamp(t).strftime("%Y-%m-%d")


def rd(path):
    try:
        return open(path, encoding="utf-8").read().strip()
    except OSError:
        return ""


def get(base, path, key, text=False, timeout=3):
    h = {"Authorization": "Bearer " + key} if key else {}
    with urllib.request.urlopen(urllib.request.Request(base.rstrip("/") + path, headers=h), timeout=timeout) as r:
        b = r.read().decode("utf-8", "replace")
    return b if text else json.loads(b)


def append(kind, day, obj):
    os.makedirs(ARGS.dir, exist_ok=True)
    with lock, open(os.path.join(ARGS.dir, "%s-%s.jsonl" % (kind, day)), "a", encoding="utf-8") as fh:
        fh.write(json.dumps(obj, separators=(",", ":")) + "\n")
        S["wrote"] += 1


# ---- one request, one record ----
# Duplicates seen on 2026-12-08 (committee round, ROUND-STATUS.md K5), and the rule that catches each:
#   a. a restart re-read the meter's last 15 rows and wrote them again (13 same-id pairs, 17 meter vs meter-only pairs)  -> rule 2
#   b. backfill rows from Factory usage.jsonl for requests the meter rows also covered (15 pairs)                        -> rule 2
#   c. one failed /slots poll ended every busy slot, so each request was split in two records (4 pairs)                 -> rule 1
# A start time does not catch (c): the two halves start at different polls. The task id does.
RANK = {"meter": 4, "direct": 3, "direct-unverified": 3, "meter-only": 2, "meter-log": 2, "backfill": 1}


def same_request(a, b):
    """Rule 1: same slot and llama.cpp task id, ends within 10 minutes (task ids only repeat after a server restart).
    Rule 2: same read and written counts, ends within 3 s, and at least one record has no slot (meter-only or backfill).
    The meter's own time (mts) is used when a record has one: the meter ts is cut to whole seconds."""
    if a.get("task") is not None and a.get("task") == b.get("task") and a.get("slot") == b.get("slot") and abs(a["t1"] - b["t1"]) < 600:
        return True
    if a.get("slot") is not None and b.get("slot") is not None:
        return False
    return a["prompt"] == b["prompt"] and a["gen"] == b["gen"] and abs((a.get("mts") or a["t1"]) - (b.get("mts") or b["t1"])) <= 3


def better(a, b):
    """The record to keep of two that describe one request: the best source, then the most tokens seen."""
    return a if (RANK.get(a.get("how"), 0), a["gen"]) >= (RANK.get(b.get("how"), 0), b["gen"]) else b


def dedupe(records):
    """One record per request. Keeps the better record; takes the earlier start and any landing the other one had."""
    out, by_p, by_t = [], {}, {}
    for r in sorted(records, key=lambda x: x["t1"]):
        cand = by_p.get(r["prompt"], []) + by_t.get((r.get("slot"), r.get("task")), [])
        hit = next((c for c in cand if not c.get("_gone") and same_request(c, r)), None)
        if hit is None:
            out.append(r)
        else:
            keep, drop = (r, hit) if better(r, hit) is r else (hit, r)
            keep = dict(keep)
            keep["t0"] = min(keep["t0"], drop["t0"])
            for k in ("landed", "item", "judged", "thread", "tf"):
                if keep.get(k) is None and drop.get(k) is not None:
                    keep[k] = drop[k]
            hit["_gone"] = True
            out[out.index(hit)] = keep
            r = keep
        by_p.setdefault(r["prompt"], []).append(r)
        if r.get("task") is not None:
            by_t.setdefault((r.get("slot"), r.get("task")), []).append(r)
    return [{k: v for k, v in r.items() if k != "_gone"} for r in out]


WRITTEN = {}   # (day) -> list of records already in that day's file, loaded once; makes the writer idempotent across restarts


def written(day):
    if day not in WRITTEN:
        for d in [d for d in WRITTEN if d < day_of(time.time() - 86400)]:
            del WRITTEN[d]
        WRITTEN[day] = read_jsonl(os.path.join(ARGS.dir, "requests-%s.jsonl" % day))
    return WRITTEN[day]


def write_request(r):
    r["day"] = day_of(r["t1"])
    r["id"] = r.get("id") or "%s-%s-%s-%d" % (r["day"], r.get("slot"), r.get("task"), int(r["t1"] * 1000))
    have = written(r["day"])
    # skip a record the file already holds as well or better (same id, or the same request by the rules above)
    for c in have[-2000:]:
        if c.get("id") == r["id"] or (same_request(c, r) and better(c, r) is c):
            S["skipped"] = S.get("skipped", 0) + 1
            return False
    have.append(r)
    append("requests", r["day"], r)
    return True


# ---- slots -> one record per request ----
def poll_slots():
    key = rd(ARGS.llama_key_file)
    arr = get(ARGS.llama, "/slots", key)
    now = time.time()
    for s in arr:
        nt = s.get("next_token")
        nt = (nt[0] if isinstance(nt, list) and nt else nt) or {}
        dec = nt.get("n_decoded") or 0
        proc = s.get("n_prompt_tokens_processed") or 0
        cache = s.get("n_prompt_tokens_cache") or 0
        # measured on this build: once writing starts n_prompt_tokens = processed + decoded, so prompt = processed + cache
        prompt = proc + cache if dec > 0 else (s.get("n_prompt_tokens") or 0)
        cur = {"id": s["id"], "busy": bool(s.get("is_processing")), "task": s.get("id_task"), "prompt": prompt, "dec": dec,
               "ctx": s.get("n_ctx")}
        prev = S["slots"].get(s["id"], {"busy": False})
        if prev["busy"] and (not cur["busy"] or cur["task"] != prev["task"]):
            finish(prev, now)
        if cur["busy"] and (not prev["busy"] or cur["task"] != prev["task"]):
            cur.update(t0=now, partial=(not S["polled"]) or dec > 60, tf=now if dec > 0 else None, hi=dec)
        elif cur["busy"]:
            cur.update(t0=prev["t0"], partial=prev["partial"], tf=prev["tf"] or (now if dec > 0 else None), hi=max(prev["hi"], dec))
        S["slots"][s["id"]] = cur
    S["polled"] = True
    S["last_slot"] = now


def finish(p, now):
    gen = p["hi"]
    if not p["prompt"] and not gen:
        return
    tf = p["tf"]
    tps = round(gen / (now - tf), 1) if tf and now - tf > 1 and gen else None
    S["pending"].append({"src": "slots", "slot": p["id"], "task": p["task"], "t0": round(p["t0"], 2), "tf": round(tf, 2) if tf else None,
                         "t1": round(now, 2), "prompt": p["prompt"], "gen": gen, "tps": tps, "caller": None, "how": None,
                         "landed": None, "partial": bool(p["partial"]), "_at": now})


# ---- meter join ----
def poll_meter():
    if not ARGS.meter:
        return
    st = get(ARGS.meter, "/meter/stats", rd(ARGS.meter_key_file))
    now = time.time()
    for m in st.get("recent", []):
        k = (m.get("ts"), m.get("caller"), m.get("prompt"), m.get("completion"), m.get("secs"))
        if k in S["meter_seen"]:
            continue
        S["meter_seen"].add(k)
        try:
            t1 = datetime.fromisoformat(m["ts"]).timestamp()
        except Exception:
            t1 = now
        S["meter_rows"].append({"k": k, "t1": t1, "prompt": m.get("prompt") or 0, "gen": m.get("completion") or 0,
                                "caller": m.get("caller"), "secs": m.get("secs") or 0, "status": m.get("status"), "at": now})
    S["last_meter"] = now


def near(c, gen, tps):
    return c >= gen and c - gen <= max(40, (tps or 60) * 0.8)


def settle():
    """Match finished slot records to meter rows; write them. Then write meter rows nothing matched."""
    now = time.time()
    keep = []
    for r in S["pending"]:
        hit = None
        for m in S["meter_rows"]:
            if not m.get("used") and m["prompt"] == r["prompt"] and near(m["gen"], r["gen"], r["tps"]) and abs(m["t1"] - r["t1"]) < 20:
                hit = m
                break
        if hit:
            hit["used"] = True
            r.update(gen=hit["gen"], caller=hit["caller"], how="meter", mts=round(hit["t1"], 2))
        elif now - r["_at"] > 25:
            r.update(caller="direct", how="direct" if S["meter_ok"] else "direct-unverified")
        else:
            keep.append(r)
            continue
        r.pop("_at", None)
        write_request(r)
    S["pending"] = keep
    rows = []
    for m in S["meter_rows"]:
        if m.get("used"):
            continue
        if now - m["at"] > 30:
            write_request({"src": "meter", "slot": None, "task": None, "t0": round(m["t1"] - m["secs"], 2), "tf": None, "t1": round(m["t1"], 2),
                           "prompt": m["prompt"], "gen": m["gen"], "tps": None, "caller": m["caller"], "mts": round(m["t1"], 2), "how": "meter-only", "landed": None, "partial": False})
        else:
            rows.append(m)
    S["meter_rows"] = rows + [m for m in S["meter_rows"] if m.get("used") and now - m["at"] < 60]
    if len(S["meter_seen"]) > 5000:
        S["meter_seen"] = set(m["k"] for m in S["meter_rows"])


def sample():
    t = get(ARGS.llama, "/metrics", rd(ARGS.llama_key_file), text=True)
    o = {}
    for l in t.split("\n"):
        m = re.match(r"^([a-zA-Z_:][\w:]*)\s+([-+0-9.eE]+|NaN)\s*$", l)
        if m:
            o[m.group(1)] = float(m.group(2))
    now = time.time()
    g = lambda k: o.get("llamacpp:" + k)
    # columns: t, prompt total (not cached), written total, processing, deferred, cached prompt total (added in history-3)
    append("samples", day_of(now), [round(now, 1), g("prompt_tokens_total"), g("tokens_predicted_total"), g("requests_processing"), g("requests_deferred"), g("prompt_tokens_cached_total")])
    S["last_sample"] = now


def loop(name, fn, every):
    ok_key = {"slots": "llama", "samples": "llama", "meter": "meter"}[name]
    while not stop.is_set():
        t0 = time.time()
        try:
            fn()
            S[ok_key + "_ok"] = True
            S[ok_key + "_err"] = ""
        except Exception as e:  # a source that is down is recorded as down, never skipped silently
            S[ok_key + "_ok"] = False
            S[ok_key + "_err"] = (name + ": " + str(e))[:200]
            if name == "slots":
                slots_failed(time.time())
        stop.wait(max(0.05, every - (time.time() - t0)))


def llama_started():
    """Start time (epoch s) of the llama-server process on this machine, or None. Its counters count from that moment.
    shortcut: uses ps, so it works only when the recorder runs on the model server's machine (it does: habanero)."""
    if time.time() - S.get("ls_at", 0) < 60:
        return S.get("ls")
    S["ls_at"], S["ls"] = time.time(), None
    try:
        import subprocess
        pid = subprocess.run(["pgrep", "-f", "llama-server"], capture_output=True, text=True, timeout=3).stdout.split()[0]
        lstart = subprocess.run(["ps", "-o", "lstart=", "-p", pid], capture_output=True, text=True, timeout=3).stdout.strip()
        S["ls"] = datetime.strptime(lstart, "%a %b %d %H:%M:%S %Y").timestamp()
    except Exception:
        pass
    return S["ls"]


OUTAGE_S = 30


def slots_failed(now):
    """One failed poll is not the end of a request: keep the slots as they were, and the next good poll carries on with the
    same task ids. Only when /slots has failed for OUTAGE_S seconds does whatever was running end, at the last poll seen.
    (Ending everything on the first failure split 4 requests in two on 2026-12-08 20:10.)"""
    if not S["last_slot"] or now - S["last_slot"] < OUTAGE_S:
        return
    for p in list(S["slots"].values()):
        if p["busy"]:
            finish(p, S["last_slot"])
    S["slots"] = {}
    S["polled"] = False


def housekeeping():
    while not stop.is_set():
        try:
            settle()
            cut = time.time() - ARGS.keep_days * 86400
            for f in os.listdir(ARGS.dir):
                m = re.match(r"^(requests|samples)-(\d{4}-\d{2}-\d{2})\.jsonl$", f)
                if m and datetime.strptime(m.group(2), "%Y-%m-%d").timestamp() < cut:
                    os.remove(os.path.join(ARGS.dir, f))
        except Exception as e:
            S["meter_err"] = ("settle: " + str(e))[:200]
        stop.wait(1)


# ---- serving ----
def read_jsonl(path):
    out = []
    try:
        with open(path, encoding="utf-8") as fh:
            for l in fh:
                try:
                    out.append(json.loads(l))
                except ValueError:
                    pass
    except OSError:
        pass
    return out


class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def send(self, code, obj):
        b = json.dumps(obj, separators=(",", ":")).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def do_GET(self):
        u = urlparse(self.path)
        q = parse_qs(u.query)
        want = rd(ARGS.serve_key_file)
        got = (self.headers.get("Authorization") or "").replace("Bearer ", "") or (q.get("k") or [""])[0]
        if not want or got != want:
            return self.send(401, {"error": "bad or missing history key"})
        day = (q.get("day") or [day_of(time.time())])[0]
        if not re.match(r"^\d{4}-\d{2}-\d{2}$", day):
            return self.send(400, {"error": "day must be YYYY-MM-DD"})
        if u.path == "/h/health":
            n = time.time()
            return self.send(200, {"version": VERSION, "now": n, "started": S["started"], "llama_ok": S["llama_ok"], "llama_err": S["llama_err"],
                                   "meter_ok": S["meter_ok"], "meter_err": S["meter_err"], "meter_configured": bool(ARGS.meter),
                                   "last_slot_age": round(n - S["last_slot"], 1) if S["last_slot"] else None,
                                   "last_sample_age": round(n - S["last_sample"], 1) if S["last_sample"] else None, "pending": len(S["pending"]), "wrote": S["wrote"],
                                   "skipped_duplicates": S.get("skipped", 0), "dir": ARGS.dir, "llama_started": llama_started(),
                                   "samples_every_s": 1.0})
        if u.path == "/h/days":
            days = sorted(set(re.match(r"^\w+-(.*)\.jsonl$", f).group(1) for f in os.listdir(ARGS.dir) if re.match(r"^(requests|samples)-.*\.jsonl$", f)))
            return self.send(200, {"days": days, "keepDays": ARGS.keep_days})
        if u.path == "/h/requests":
            # served deduplicated, so a file written before the writer was idempotent still reads one record per request
            raw = read_jsonl(os.path.join(ARGS.dir, "requests-%s.jsonl" % day))
            one = dedupe(raw)
            return self.send(200, {"day": day, "requests": one, "dropped_duplicates": len(raw) - len(one)})
        if u.path == "/h/samples":
            step = max(1, int((q.get("step") or ["10"])[0]))
            rows, out, last = read_jsonl(os.path.join(ARGS.dir, "samples-%s.jsonl" % day)), [], None
            for r in rows:  # keep the last sample of each step window
                b = int(r[0] // step)
                if last is not None and b == last[0]:
                    out[-1] = r
                else:
                    out.append(r)
                last = (b,)
            return self.send(200, {"day": day, "step": step, "cols": ["t", "prompt_total", "gen_total", "processing", "deferred", "cached_total"], "samples": out})
        self.send(404, {"error": "no such route"})


def main():
    if not ARGS.serve_key_file or not rd(ARGS.serve_key_file):
        sys.exit("need --serve-key-file with a key in it (the history is not served without one)")
    os.makedirs(ARGS.dir, exist_ok=True)
    ts = [threading.Thread(target=loop, args=("slots", poll_slots, 0.5), daemon=True), threading.Thread(target=loop, args=("samples", sample, 1.0), daemon=True),
          threading.Thread(target=loop, args=("meter", poll_meter, 1.5), daemon=True), threading.Thread(target=housekeeping, daemon=True)]
    for t in ts:
        t.start()

    def bye(*a):
        stop.set()
        for p in list(S["slots"].values()):
            if p["busy"]:
                finish(p, time.time())
        for r in S["pending"]:  # not yet matched: write as direct-unverified rather than lose it
            r.update(caller="direct", how="direct-unverified")
            r.pop("_at", None)
            write_request(r)
        os._exit(0)
    signal.signal(signal.SIGINT, bye)
    signal.signal(signal.SIGTERM, bye)
    srv = ThreadingHTTPServer((ARGS.bind, ARGS.port), H)
    print("viewport history %s on %s:%d, data in %s" % (VERSION, ARGS.bind, ARGS.port, ARGS.dir), flush=True)
    srv.serve_forever()


if __name__ == "__main__":
    main()
