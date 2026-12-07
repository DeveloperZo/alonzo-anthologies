"""MCP (stdio) wrapper over the memory service, for OpenCode. No Cognee import: it only calls HTTP.
Env: MEMORY_URL (default http://127.0.0.1:4477), MEMORY_API_KEY, MEMORY_BOT (default 'opencode')."""
import json
import os
import urllib.request

from mcp.server.fastmcp import FastMCP

URL = os.environ.get("MEMORY_URL", "http://127.0.0.1:4477")
KEY = os.environ.get("MEMORY_API_KEY", "dev-memory-key-change-me")
BOT = os.environ.get("MEMORY_BOT", "opencode")
mcp = FastMCP("memory")


def _call(method, path, body=None):
    req = urllib.request.Request(URL + path, method=method, headers={"X-API-Key": KEY, "Content-Type": "application/json"},
                                 data=json.dumps(body).encode() if body is not None else None)
    try:
        with urllib.request.urlopen(req, timeout=900) as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        return {"ok": False, "status": e.code, "error": e.read().decode()}


@mcp.tool()
def memory_remember(text: str, source: str = "opencode") -> str:
    """Save one fact to this bot's long-term memory and index it (add + cognify)."""
    a = _call("POST", "/v1/add", {"bot": BOT, "text": text, "source": source})
    if not a.get("ok"):
        return json.dumps(a)
    c = _call("POST", "/v1/cognify", {"bot": BOT})
    return json.dumps({"id": a["id"], "cognify": c})


@mcp.tool()
def memory_search(query: str, type: str = "CHUNKS") -> str:
    """Search this bot's memory. type: CHUNKS (raw passages, fast) or GRAPH_COMPLETION (LLM answer over the graph, slow)."""
    return json.dumps(_call("POST", "/v1/search", {"bot": BOT, "query": query, "type": type}))


@mcp.tool()
def memory_list() -> str:
    """List everything stored in this bot's memory, with ids."""
    return json.dumps(_call("GET", f"/v1/list?bot={BOT}"))


@mcp.tool()
def memory_forget(id: str) -> str:
    """Delete one stored fact by id (from memory_list)."""
    return json.dumps(_call("POST", "/v1/forget", {"bot": BOT, "id": id}))


if __name__ == "__main__":
    mcp.run()
