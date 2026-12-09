"""10 graded questions against the shared datasets. Answers come from the docs; a question passes when the
GRAPH_COMPLETION answer contains every keyword group (any alternative inside a group). Raw responses go to the JSON file.
Usage: python qa_questions.py out.json"""
import json, sys, time, urllib.request
from pathlib import Path

KEY = (Path.home() / ".studio/secrets/memory-api-key").read_text().strip()

# (dataset, question, expected answer in words, [[alt, alt], ...] keyword groups, source doc)
Q = [
    ("homelab", "What model does habanero serve, and under what name?", "Qwen3.6-35B-A3B Q8_0, served as habaneropowder",
     [["qwen"], ["habaneropowder"]], "HABANERO-EVIDENCE.md"),
    ("homelab", "How many slots does the habanero server run and how big is each context?", "4 slots x 65536",
     [["4", "four"], ["65536", "65,536", "64k"]], "HABANERO-EVIDENCE.md"),
    ("homelab", "Which address and port is the habanero model server on?", "100.99.221.23:8080, Tailscale address only",
     [["100.99.221.23"], ["8080"]], "HABANERO-EVIDENCE.md / ARBITRAGE-READY.md"),
    ("homelab", "Why could the claude -p hand-off not run?", "Claude Code's sign-in (OAuth token) was revoked",
     [["revoked", "sign-in", "login", "oauth"]], "ARBITRAGE-READY.md"),
    ("homelab", "What port does the Cognee memory service listen on, and what is each bot's dataset called?", "127.0.0.1:4477; bot_<bot>",
     [["4477"], ["bot_"]], "memory/API.md"),
    ("serennovas", "What are the demo accounts in the Vite dev mock and which plan does each have?", "test@seqids.com Trial, demo@seqids.com Professional, admin@seqids.com Enterprise + admin",
     [["test@seqids"], ["demo@seqids"], ["admin@seqids"]], "serennovas-domain / quality SKILL.md"),
    ("serennovas", "Which cookie wins when the API decides who is calling?", "the serennova_session cookie, before a bearer JWT",
     [["serennova_session"]], "serennovas-security / api-dev SKILL.md"),
    ("serennovas", "When do the register and login password routes answer 404?", "unless AUTH_PASSWORD_LOGIN_ENABLED is truthy",
     [["auth_password_login_enabled"]], "serennovas-security SKILL.md"),
    ("serennovas", "Which single function must every admin endpoint call to check admin rights?", "AdminGate.ValidateAsync",
     [["admingate"]], "serennovas-security / api-dev SKILL.md"),
    ("serennovas", "What is the Serennovas backend built on?", ".NET 10 Azure Functions isolated worker (BlastPrimeFunctions)",
     [[".net 10", "dotnet 10"], ["azure functions"]], "serennovas-api-dev SKILL.md"),
]


def search(ds, q, typ, timeout=300):
    req = urllib.request.Request("http://127.0.0.1:4477/v1/search", json.dumps({"bot": ds, "query": q, "type": typ, "top_k": 5}).encode(),
                                 {"Content-Type": "application/json", "X-API-Key": KEY})
    return json.load(urllib.request.urlopen(req, timeout=timeout))


out = []
for i, (ds, q, want, groups, src) in enumerate(Q, 1):
    if len(sys.argv) > 2 and ds != sys.argv[2]:
        continue
    g = search(ds, q, "GRAPH_COMPLETION")
    c = search(ds, q, "CHUNKS")
    ans = " ".join(x.get("answer") or x.get("text") or "" for x in g.get("results", []))
    low = ans.lower()
    ok = all(any(a in low for a in grp) for grp in groups)
    chunk_ok = all(any(a in " ".join(x.get("text") or "" for x in c.get("results", [])).lower() for a in grp) for grp in groups)
    out.append({"n": i, "dataset": ds, "question": q, "expected": want, "source": src, "graph_answer": ans, "graph_pass": ok,
                "chunks_pass": chunk_ok, "graph_ms": g.get("ms"), "raw_graph": g, "raw_chunks": c})
    print(i, "PASS" if ok else "FAIL", "chunks:", "yes" if chunk_ok else "no", "|", q, "->", ans[:160].replace("\n", " "), flush=True)
Path(sys.argv[1]).write_text(json.dumps(out, indent=1), encoding="utf-8")
print("graph", sum(o["graph_pass"] for o in out), "/ 10; chunks", sum(o["chunks_pass"] for o in out), "/ 10")
