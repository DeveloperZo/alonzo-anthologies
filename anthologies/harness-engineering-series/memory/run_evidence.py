"""Drives the live service over HTTP and saves every raw request/response.
usage: run_evidence.py <phase: pre|post> <evidence_dir>
Judging is done by verify.ps1 from the raw files, not here."""
import json
import sys
import time
import urllib.request
import urllib.error
from pathlib import Path

BASE = "http://127.0.0.1:4477"
KEY = "dev-memory-key-change-me"
phase, ev = sys.argv[1], Path(sys.argv[2])
ev.mkdir(parents=True, exist_ok=True)
seq = len(list(ev.glob("*.json")))


def call(label, method, path, body=None, key=KEY, host=None):
    global seq
    seq += 1
    headers = {"Content-Type": "application/json"}
    if key:
        headers["X-API-Key"] = key
    if host:
        headers["Host"] = host
    data = json.dumps(body).encode() if body is not None else None
    t = time.time()
    req = urllib.request.Request(BASE + path, data=data, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=900) as r:
            status, text = r.status, r.read().decode()
    except urllib.error.HTTPError as e:
        status, text = e.code, e.read().decode()
    ms = int((time.time() - t) * 1000)
    try:
        resp = json.loads(text)
    except Exception:
        resp = text
    shown = {k: ("<redacted>" if k.lower() == "x-api-key" else v) for k, v in headers.items()}
    (ev / f"{seq:03d}_{label}.json").write_text(json.dumps(
        {"label": label, "request": {"method": method, "path": path, "headers": shown, "body": body},
         "status": status, "response": resp, "ms": ms}, indent=1), encoding="utf-8")
    print(f"{seq:03d} {label} {status} {ms}ms", flush=True)
    return resp


A, B = "evid-a", "evid-b"
if phase == "pre":
    call("health", "GET", "/health", key=None)
    call("auth_missing_key", "POST", "/v1/search", {"bot": A, "query": "x"}, key=None)
    call("auth_wrong_key", "POST", "/v1/search", {"bot": A, "query": "x"}, key="nope")
    call("host_evil", "GET", "/health", key=None, host="evil.example")
    call("bad_bot_name", "POST", "/v1/search", {"bot": "../x", "query": "x"})
    ids = {}
    for tag, bot, text in [
        ("a_color", A, "Maple's favorite color is teal."),
        ("a_dog", A, "Maple's dog is named Biscuit."),
        ("a_city", A, "Maple was born in the city of Tromso."),
        ("b_cat", B, "Birch's cat is named Pickle."),
        ("b_fruit", B, "Birch's favorite fruit is quince."),
    ]:
        r = call("add_" + tag, "POST", "/v1/add", {"bot": bot, "text": text, "source": "evidence"})
        ids[tag] = r.get("id")
    (ev / "ids.json").write_text(json.dumps(ids, indent=1), encoding="utf-8")
    call("cognify_a", "POST", "/v1/cognify", {"bot": A})
    call("cognify_b", "POST", "/v1/cognify", {"bot": B})
    call("a_dog_chunks", "POST", "/v1/search", {"bot": A, "query": "What is Maple's dog named?", "type": "CHUNKS"})
    call("a_color_graph", "POST", "/v1/search", {"bot": A, "query": "What is Maple's favorite color?", "type": "GRAPH_COMPLETION"})
    call("b_cat_chunks", "POST", "/v1/search", {"bot": B, "query": "What is Birch's cat named?", "type": "CHUNKS"})
    call("b_fruit_graph", "POST", "/v1/search", {"bot": B, "query": "What is Birch's favorite fruit?", "type": "GRAPH_COMPLETION"})
    # negative controls: B must not see A's facts
    call("neg_b_dog_chunks", "POST", "/v1/search", {"bot": B, "query": "What is Maple's dog named Biscuit?", "type": "CHUNKS"})
    call("neg_b_color_chunks", "POST", "/v1/search", {"bot": B, "query": "favorite color teal", "type": "CHUNKS"})
    call("neg_b_city_chunks", "POST", "/v1/search", {"bot": B, "query": "born in Tromso", "type": "CHUNKS"})
    call("neg_b_dog_graph", "POST", "/v1/search", {"bot": B, "query": "What is Maple's dog named?", "type": "GRAPH_COMPLETION"})
    call("neg_a_cat_chunks", "POST", "/v1/search", {"bot": A, "query": "What is Birch's cat named Pickle?", "type": "CHUNKS"})
    # never added
    call("never_chunks", "POST", "/v1/search", {"bot": A, "query": "Zanzibar passport number 88231", "type": "CHUNKS"})
    call("never_graph", "POST", "/v1/search", {"bot": A, "query": "What is Maple's passport number?", "type": "GRAPH_COMPLETION"})
    call("list_a_before", "GET", f"/v1/list?bot={A}")
    call("list_b_before", "GET", f"/v1/list?bot={B}")
    # forget one fact (the dog) in A
    call("forget_a_dog", "POST", "/v1/forget", {"bot": A, "id": ids["a_dog"]})
    call("forget_other_bots_item", "POST", "/v1/forget", {"bot": B, "id": ids["a_color"]})
    call("after_forget_dog_chunks", "POST", "/v1/search", {"bot": A, "query": "What is Maple's dog named Biscuit?", "type": "CHUNKS"})
    call("after_forget_dog_graph", "POST", "/v1/search", {"bot": A, "query": "What is Maple's dog named?", "type": "GRAPH_COMPLETION"})
    call("after_forget_color_chunks", "POST", "/v1/search", {"bot": A, "query": "What is Maple's favorite color?", "type": "CHUNKS"})
    call("list_a_after_forget", "GET", f"/v1/list?bot={A}")
else:
    call("post_health", "GET", "/health", key=None)
    call("post_list_a", "GET", f"/v1/list?bot={A}")
    call("post_list_b", "GET", f"/v1/list?bot={B}")
    call("post_a_color_chunks", "POST", "/v1/search", {"bot": A, "query": "What is Maple's favorite color?", "type": "CHUNKS"})
    call("post_b_cat_chunks", "POST", "/v1/search", {"bot": B, "query": "What is Birch's cat named?", "type": "CHUNKS"})
    call("post_b_fruit_graph", "POST", "/v1/search", {"bot": B, "query": "What is Birch's favorite fruit?", "type": "GRAPH_COMPLETION"})
    call("post_a_dog_still_gone", "POST", "/v1/search", {"bot": A, "query": "What is Maple's dog named Biscuit?", "type": "CHUNKS"})
    call("post_neg_b_color", "POST", "/v1/search", {"bot": B, "query": "favorite color teal", "type": "CHUNKS"})
