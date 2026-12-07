#!/usr/bin/env python3
"""Check that the home model can drive an agent. Run:  hm doctor

Checks, each prints OK / WARN / FAIL:
  1. the API key file exists
  2. /v1/models answers with the key, and lists the model
  3. the server's per-request context is 64k (GET /props; WARN if it cannot be read)
  4. TOOL CALL PROBE: a request with one tool must come back as a structured tool call with valid JSON
     arguments. If this fails, the harness cannot work: llama-server needs --jinja and a model
     whose chat template supports tools.
  5. a plain reply with thinking switched off
Exit code 0 when no FAIL.
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hmcommon as oc  # noqa: E402

MODEL = os.environ.get("HOME_LLM_MODEL", oc.local_model())
BASE = os.environ.get("HOME_LLM_BASE_URL", oc.local_url()).rstrip("/")
KEY = os.environ.get("HOME_LLM_API_KEY") or oc.local_key()
WANT_CTX = int(os.environ.get("HOME_LLM_SLOT_CTX", "65536"))
HDR = {"Authorization": "Bearer " + KEY} if KEY else {}
fails = 0


def say(level, msg):
    global fails
    fails += level == "FAIL"
    print("%-5s %s" % (level, msg))


def main():
    say("OK" if KEY else "FAIL", "API key %s" % ("found" if KEY else "missing (~/.arbitrage/api_key or HOME_LLM_API_KEY)"))
    st, data, err = oc.http_json(BASE + "/models", headers=HDR, timeout=15)
    if st != 200:
        say("FAIL", "GET %s/models -> HTTP %s %s" % (BASE, st, err))
        return
    ids = [m.get("id") for m in data.get("data", [])]
    listed = MODEL in ids or MODEL + ":latest" in ids  # Ollama lists a bare name with its :latest tag
    say("OK" if listed else "WARN", "model %r %s (server lists: %s)" % (MODEL, "present" if listed else "not listed", ", ".join(map(str, ids))))

    st, props, _ = oc.http_json(BASE[:-3] + "/props" if BASE.endswith("/v1") else BASE + "/props", headers=HDR, timeout=15)
    n_ctx = ((props or {}).get("default_generation_settings") or {}).get("n_ctx") if st == 200 else None
    if n_ctx is None:
        say("WARN", "could not read the context size from /props. Check CTX_SIZE / PARALLEL = %d by hand." % WANT_CTX)
    else:
        say("OK" if n_ctx == WANT_CTX else "WARN", "context per request is %s tokens (opencode.json assumes %d)" % (n_ctx, WANT_CTX))

    probe = {"model": MODEL, "max_tokens": 400, "temperature": 0, "stream": False,
             "chat_template_kwargs": {"enable_thinking": False}, "reasoning_effort": "none",
             "messages": [{"role": "user", "content": "Call the add tool with a=2 and b=3. Do not answer in text."}],
             "tools": [{"type": "function", "function": {
                 "name": "add", "description": "Add two integers.",
                 "parameters": {"type": "object", "properties": {"a": {"type": "integer"}, "b": {"type": "integer"}},
                                "required": ["a", "b"]}}}]}
    st, resp, err = oc.chat_raw(BASE, KEY, probe, 120)
    if st != 200:
        say("FAIL", "tool-call probe -> HTTP %s %s" % (st, err))
    else:
        msg = resp["choices"][0]["message"]
        calls = msg.get("tool_calls") or []
        try:
            args = json.loads(calls[0]["function"]["arguments"])
            good = calls[0]["function"]["name"] == "add" and args.get("a") == 2 and args.get("b") == 3
        except (IndexError, KeyError, ValueError, TypeError):
            good = False
        say("OK" if good else "FAIL", "tool-call probe: %s" % ("structured call add(2,3)" if good else
            "no valid tool call. Reply was: %r. Is llama-server running with --jinja?" % (msg.get("content") or "")[:120]))

    st, resp, err = oc.chat_raw(BASE, KEY, {"model": MODEL, "max_tokens": 20, "temperature": 0,
                                             "chat_template_kwargs": {"enable_thinking": False}, "reasoning_effort": "none",
                                             "messages": [{"role": "user", "content": "Reply with the single word: ready"}]}, 120)
    text = (resp["choices"][0]["message"].get("content") or "").strip() if st == 200 else ""
    say("OK" if st == 200 and text else "FAIL", "plain reply: %r" % (text or err))


if __name__ == "__main__":
    main()
    sys.exit(1 if fails else 0)
