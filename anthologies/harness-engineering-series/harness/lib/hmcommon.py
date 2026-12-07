"""Shared helpers for the harness: settings, HTTP, token estimate, slot size, path confinement.

The harness needs only the model server's base URL and API key. No other package is imported.
Python 3.9+ standard library only.

Settings (environment wins):
  HOME_LLM_BASE_URL   default http://127.0.0.1:8080/v1
  HOME_LLM_API_KEY    or the file ~/.arbitrage/api_key (HOME_LLM_API_KEY_FILE overrides the path)
  HOME_LLM_MODEL      default habaneropowder (the home model alias on habanero)
  HOME_LLM_SLOT_CTX   override the per-request token size (default: asked from the server, else 65536)
  HM_ROOTS            folders the file tools may read (os.pathsep separated); default is the working folder
  HM_OFFLOAD_LOG      optional JSONL log of an offload gateway; usage_report reads it only if it exists
  ARBITRAGE_HOME      data folder, default ~/.arbitrage

shortcut: the secret deny list is a copy kept in step by hand, update it when the server's list changes.
"""
import hashlib
import json
import os
import time
import urllib.error
import urllib.request

HOME = os.environ.get("ARBITRAGE_HOME", os.path.expanduser("~/.arbitrage"))


def local_url():
    return os.environ.get("HOME_LLM_BASE_URL", "http://127.0.0.1:8080/v1").rstrip("/")


def server_root():
    """Server root (no /v1): /props and /tokenize live here."""
    u = local_url()
    return u[:-3] if u.endswith("/v1") else u


def local_model():
    return os.environ.get("HOME_LLM_MODEL", "habaneropowder")


def local_key():
    key = os.environ.get("HOME_LLM_API_KEY")
    if key:
        return key.strip()
    path = os.path.expanduser(os.environ.get("HOME_LLM_API_KEY_FILE", os.path.join(HOME, "api_key")))
    try:
        with open(path, encoding="utf-8") as fh:
            return fh.read().strip()
    except OSError:
        return ""


def _auth():
    k = local_key()
    return {"Authorization": "Bearer " + k} if k else {}


def log_path():
    return os.path.expanduser(os.environ.get("HM_OFFLOAD_LOG", os.path.join(HOME, "offload", "requests.jsonl")))


# ---- HTTP ------------------------------------------------------------------

def http_json(url, body=None, headers=None, timeout=600, method=None):
    """Return (status, parsed_json_or_None, error_text). Never raises on HTTP errors."""
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method or ("POST" if data else "GET"))
    req.add_header("Content-Type", "application/json")
    for k, v in (headers or {}).items():
        req.add_header(k, v)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8", "replace")), ""
    except urllib.error.HTTPError as exc:
        return exc.code, None, exc.read().decode("utf-8", "replace")[:500]
    except (urllib.error.URLError, OSError, ValueError) as exc:
        return 0, None, "%s" % exc


def chat_raw(base_url, key, body, timeout=600):
    """POST an OpenAI chat request. Return (status, json, error_text)."""
    headers = {"Authorization": "Bearer " + key} if key else {}
    return http_json(base_url + "/chat/completions", body, headers, timeout)


# ---- token budget ----------------------------------------------------------

_SLOT_CACHE = {"url": "", "n": 0, "at": 0.0}
_TOK_CACHE = {}
_TOK_DOWN_UNTIL = [0.0]


def slot_ctx():
    """Tokens one request may use (input + reply), from GET /props default_generation_settings.n_ctx.
    HOME_LLM_SLOT_CTX overrides. Falls back to 65536 when the server cannot be asked."""
    forced = os.environ.get("HOME_LLM_SLOT_CTX")
    if forced:
        return int(forced)
    now = time.time()
    if _SLOT_CACHE["url"] == local_url() and now - _SLOT_CACHE["at"] < (3600 if _SLOT_CACHE["n"] else 30):
        return _SLOT_CACHE["n"] or 65536
    n = 0
    status, data, _ = http_json(server_root() + "/props", headers=_auth(), timeout=5)
    if status == 200 and isinstance(data, dict):
        try:
            n = int(data["default_generation_settings"]["n_ctx"])
        except (KeyError, TypeError, ValueError):
            n = 0
    _SLOT_CACHE.update(url=local_url(), n=n, at=now)
    return n or 65536


def est_tokens(text):
    """Fast, conservative guess: 3 bytes per token. Pre-filter only; use count_tokens for decisions."""
    return len((text or "").encode("utf-8")) // 3 + 1


def count_tokens(text):
    """Exact count from POST /tokenize, cached. If the server cannot be reached the fallback is
    bytes/2, which over-counts on purpose so a guess never lets an oversize prompt through."""
    text = text or ""
    if not text:
        return 0
    key = hashlib.sha1(text.encode("utf-8", "replace")).hexdigest()
    if key in _TOK_CACHE:
        return _TOK_CACHE[key]
    if time.time() >= _TOK_DOWN_UNTIL[0]:
        status, data, _ = http_json(server_root() + "/tokenize", {"content": text}, _auth(), timeout=30)
        if status == 200 and isinstance(data, dict) and isinstance(data.get("tokens"), list):
            n = len(data["tokens"])
            if len(_TOK_CACHE) > 2000:
                _TOK_CACHE.clear()
            _TOK_CACHE[key] = n
            return n
        _TOK_DOWN_UNTIL[0] = time.time() + 30
    return len(text.encode("utf-8")) // 2 + 1


# ---- path confinement ------------------------------------------------------

_DENY_NAMES = {"id_rsa", "id_dsa", "id_ecdsa", "id_ed25519", "credentials", "api_key", "gateway_key", "offload.conf",
               ".netrc", ".npmrc", ".pypirc", ".pgpass", ".git-credentials", "secrets.json", "token.json"}
_DENY_SUFFIX = (".pem", ".key", ".p12", ".pfx", ".keystore", ".jks", ".kdbx")
_DENY_DIRS = {".ssh", ".aws", ".kube", ".gnupg", ".azure", ".config/gcloud"}


def roots():
    raw = os.environ.get("HM_ROOTS", "") or ""
    out = [r for r in raw.split(os.pathsep) if r]
    return out or [os.getcwd()]


def _under(path, root):
    root = os.path.realpath(os.path.expanduser(root))
    return path == root or path.startswith(root.rstrip(os.sep) + os.sep)


def confine(path, allowed=None):
    """Resolve path (following symlinks) and require it to sit under an allowed root and not be a
    secret-looking file. Raise ValueError otherwise."""
    allowed = allowed or roots()
    real = os.path.realpath(os.path.expanduser(path))
    if not any(_under(real, r) for r in allowed):
        raise ValueError("refused: %s is outside the allowed roots (HM_ROOTS)" % path)
    if _under(real, HOME):
        raise ValueError("refused: %s is inside the arbitrage data folder (keys, config, logs)" % path)
    base = os.path.basename(real).lower()
    parts = [p.lower() for p in real.split(os.sep)]
    bad = (base.startswith(".env") or base in _DENY_NAMES or base.endswith(_DENY_SUFFIX)
           or any(p in _DENY_DIRS for p in parts)
           or (".git" in parts and base == "config")
           or (".docker" in parts and base == "config.json"))
    if bad:
        raise ValueError("refused: %s looks like a secret file" % base)
    return real
