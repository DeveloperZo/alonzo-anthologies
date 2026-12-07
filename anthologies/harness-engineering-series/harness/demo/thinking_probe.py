#!/usr/bin/env python3
"""Does Ollama's /v1 honour chat_template_kwargs.enable_thinking? Sends the same prompt three ways and keeps the raw replies.

    python thinking_probe.py [--model habaneropowder] [--out evidence/ollama-thinking-probe.json]
"""
import argparse
import json
import os
import urllib.request
from datetime import datetime, timezone

ap = argparse.ArgumentParser()
ap.add_argument("--model", default=os.environ.get("HOME_LLM_MODEL") or "habaneropowder")
ap.add_argument("--ollama", default=os.environ.get("OLLAMA_URL", "http://127.0.0.1:11434"))
ap.add_argument("--out", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "evidence", "ollama-thinking-probe.json"))
a = ap.parse_args()
base = {"model": a.model, "messages": [{"role": "user", "content": "Say hi"}], "max_tokens": 200}
out = []
for name, extra in (("chat_template_kwargs enable_thinking=false", {"chat_template_kwargs": {"enable_thinking": False}}),
                    ("reasoning_effort=none", {"reasoning_effort": "none"}),
                    ("neither", {})):
    body = dict(base, **extra)
    req = urllib.request.Request(a.ollama.rstrip("/") + "/v1/chat/completions", data=json.dumps(body).encode(), headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=300) as r:
        reply = json.loads(r.read().decode())
    m = reply["choices"][0]["message"]
    out.append({"utc": datetime.now(timezone.utc).isoformat(), "variant": name, "request": body, "reply": reply,
                "content_chars": len(m.get("content") or ""), "reasoning_chars": len(m.get("reasoning") or ""),
                "finish_reason": reply["choices"][0].get("finish_reason")})
    print("%-45s content=%4d reasoning=%4d finish=%s" % (name, out[-1]["content_chars"], out[-1]["reasoning_chars"], out[-1]["finish_reason"]))
os.makedirs(os.path.dirname(a.out), exist_ok=True)
json.dump(out, open(a.out, "w", encoding="utf-8"), indent=1)
