#!/usr/bin/env python3
"""Logging pass-through proxy in front of Ollama, so every model call of the demo is on file.

    python proxy.py --listen 127.0.0.1:11435 --upstream http://127.0.0.1:11434 --log evidence/<run>/requests.jsonl

Binds to loopback only. Forwards every request unchanged and streams the reply back unchanged.
For each POST to a chat or generate route it writes one JSON line:
  utc_start, utc_end      wall clock at this proxy (UTC, ISO 8601)
  path, model, stream     from the request as sent
  prompt_sha256           sha256 of the request's "messages" (or "prompt") as JSON, sort_keys
  status                  HTTP status from Ollama
  ollama                  Ollama's own numbers, copied from its reply, never computed here:
                          native routes: prompt_eval_count, eval_count, prompt_eval_duration, eval_duration, total_duration
                          /v1 routes: usage.prompt_tokens, usage.completion_tokens (the OpenAI route reports no durations)
  proxy_first_byte_s, proxy_wall_s   timings measured at this proxy (labelled as such)
Python 3.9+, standard library only.
"""
import argparse
import hashlib
import json
import os
import threading
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

LOCK = threading.Lock()
ARGS = None
SEQ = [0]


def utc():
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def ollama_numbers(path, chunks):
    """Pull Ollama's own counters out of the reply body (JSON, NDJSON or SSE)."""
    keys = ("prompt_eval_count", "eval_count", "prompt_eval_duration", "eval_duration", "total_duration", "load_duration")
    out = {}
    text = b"".join(chunks).decode("utf-8", "replace")
    for line in text.splitlines():
        line = line.strip()
        if line.startswith("data:"):
            line = line[5:].strip()
        if not line or line == "[DONE]":
            continue
        try:
            obj = json.loads(line)
        except ValueError:
            continue
        for k in keys:
            if k in obj:
                out[k] = obj[k]
        u = obj.get("usage")
        if isinstance(u, dict):
            for k in ("prompt_tokens", "completion_tokens"):
                if k in u:
                    out["usage." + k] = u[k]
        if obj.get("model"):
            out["reply_model"] = obj["model"]
    return out


class H(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *a):
        pass

    def _forward(self, method):
        n = int(self.headers.get("Content-Length") or 0)
        body = self.rfile.read(n) if n else None
        t0, start = time.time(), utc()
        req = urllib.request.Request(ARGS.upstream + self.path, data=body, method=method)
        for k, v in self.headers.items():
            if k.lower() not in ("host", "content-length", "connection", "accept-encoding"):
                req.add_header(k, v)
        chunks, first, status = [], None, 0
        try:
            resp = urllib.request.urlopen(req, timeout=1800)
        except urllib.error.HTTPError as exc:
            resp = exc
        status = resp.status if hasattr(resp, "status") else resp.code
        self.send_response(status)
        for k, v in resp.headers.items():
            if k.lower() not in ("transfer-encoding", "connection", "content-length"):
                self.send_header(k, v)
        self.send_header("Transfer-Encoding", "chunked")
        self.end_headers()
        try:
            while True:
                c = resp.read1(65536) if hasattr(resp, "read1") else resp.read(65536)
                if not c:
                    break
                if first is None:
                    first = time.time() - t0
                chunks.append(c)
                self.wfile.write(b"%x\r\n%s\r\n" % (len(c), c))
                self.wfile.flush()
            self.wfile.write(b"0\r\n\r\n")
        except (BrokenPipeError, ConnectionResetError):
            pass
        if method == "POST" and any(r in self.path for r in ("/chat", "/generate", "/completions")):
            try:
                req_json = json.loads(body or b"{}")
            except ValueError:
                req_json = {}
            seed = req_json.get("messages", req_json.get("prompt", ""))
            rec = {"utc_start": start, "utc_end": utc(), "path": self.path, "model": req_json.get("model"),
                   "stream": bool(req_json.get("stream")), "tools": len(req_json.get("tools") or []),
                   "prompt_sha256": hashlib.sha256(json.dumps(seed, sort_keys=True).encode()).hexdigest(),
                   "status": status, "ollama": ollama_numbers(self.path, chunks),
                   "proxy_first_byte_s": round(first or 0, 3), "proxy_wall_s": round(time.time() - t0, 3),
                   "caller": self.headers.get("User-Agent", "")[:60]}
            with LOCK:
                if ARGS.bodies:
                    SEQ[0] += 1
                    os.makedirs(ARGS.bodies, exist_ok=True)
                    bf = os.path.join(ARGS.bodies, "%05d.json" % SEQ[0])
                    open(bf, "wb").write(body or b"")
                    rec["body_file"] = bf
                if rec["ollama"].get("eval_duration") is not None:  # native route: keep Ollama's reply bytes verbatim
                    rd = os.path.join(os.path.dirname(os.path.abspath(ARGS.log)), "native_replies")
                    os.makedirs(rd, exist_ok=True)
                    name = "%s.json" % rec["utc_start"].replace(":", "")
                    open(os.path.join(rd, name), "wb").write(b"".join(chunks))
                    rec["reply_file"] = "native_replies/" + name
                with open(ARGS.log, "a", encoding="utf-8") as fh:
                    fh.write(json.dumps(rec) + "\n")

    def do_GET(self):
        self._forward("GET")

    def do_POST(self):
        self._forward("POST")

    def do_HEAD(self):
        self._forward("HEAD")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--listen", default="127.0.0.1:11435")
    ap.add_argument("--upstream", default="http://127.0.0.1:11434")
    ap.add_argument("--log", required=True)
    ap.add_argument("--bodies", default="", help="folder for the raw request bodies (kept out of git: large)")
    ARGS = ap.parse_args()
    host, port = ARGS.listen.rsplit(":", 1)
    assert host in ("127.0.0.1", "localhost"), "loopback only"
    ThreadingHTTPServer((host, int(port)), H).serve_forever()
