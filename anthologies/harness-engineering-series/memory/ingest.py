"""Load markdown files into one shared memory dataset, then cognify it.
Usage: python ingest.py <dataset> <manifest.txt>   (manifest = one file path per line)
Key: %USERPROFILE%\\.studio\\secrets\\memory-api-key. Secret-looking lines are dropped before upload."""
import json, os, re, sys, time, urllib.request
from pathlib import Path

URL = os.environ.get("MEMORY_URL", "http://127.0.0.1:4477")
KEY = (Path.home() / ".studio/secrets/memory-api-key").read_text().strip()
CHUNK = 3500
SECRET = re.compile(r"(sk-[A-Za-z0-9]{10,}|Bearer\s+[A-Za-z0-9._-]{20,}|AccountKey=|postgres(ql)?://\S+:\S+@|(Server|Host)=[^;]+;.*(Password|Pwd)=|(api[_-]?key|secret|token|passwd|password)\s*[:=]\s*['""`]?[A-Za-z0-9+/_-]{16,})", re.I)  # values only; a line that names a variable (VITE_DEMO_PASSWORD) is fine


def post(path, body, timeout=900):
    req = urllib.request.Request(URL + path, json.dumps(body).encode(), {"Content-Type": "application/json", "X-API-Key": KEY})
    return json.load(urllib.request.urlopen(req, timeout=timeout))


def clean(text):
    # shortcut: drops a whole line when it mentions a secret word, so some harmless lines go too.
    return "\n".join(l for l in text.splitlines() if not SECRET.search(l))


def chunks(text):
    out, cur = [], ""
    for para in re.split(r"\n\s*\n", text):
        if cur and len(cur) + len(para) > CHUNK:
            out.append(cur); cur = ""
        cur += para + "\n\n"
        while len(cur) > CHUNK * 2:
            out.append(cur[:CHUNK * 2]); cur = cur[CHUNK * 2:]
    if cur.strip():
        out.append(cur)
    return out


def main(ds, manifest):
    files = [l.strip() for l in Path(manifest).read_text(encoding="utf-8").splitlines() if l.strip()]
    n = 0
    for f in files:
        p = Path(f)
        if p.name.lower().startswith(".env"):
            continue
        text = clean(p.read_text(encoding="utf-8", errors="replace"))
        for i, c in enumerate(chunks(text)):
            post("/v1/add", {"bot": ds, "text": f"[{p.parent.name}/{p.name} part {i + 1}]\n{c}", "source": str(p)}, 60)
            n += 1
    print("added", n, "chunks from", len(files), "files", flush=True)
    t = time.time()
    print(json.dumps(post("/v1/cognify", {"bot": ds}, 7200)), "wall_s", int(time.time() - t))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
