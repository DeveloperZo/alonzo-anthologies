"""Proves the MCP wrapper over stdio: lists tools, remembers a fact, finds it, forgets it. Writes JSON to argv[1]."""
import asyncio
import json
import os
import sys
from pathlib import Path

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client


async def main(out):
    here = Path(__file__).resolve().parent
    params = StdioServerParameters(command=str(here / ".venv" / "Scripts" / "python.exe"),
                                   args=[str(here / "mcp_server.py")],
                                   env={**os.environ, "MEMORY_BOT": "mcp-check"})
    log = {}
    async with stdio_client(params) as (r, w):
        async with ClientSession(r, w) as s:
            await s.initialize()
            log["tools"] = [t.name for t in (await s.list_tools()).tools]
            rem = await s.call_tool("memory_remember", {"text": "The MCP check robot's tea is oolong."})
            log["remember"] = rem.content[0].text
            rid = json.loads(log["remember"])["id"]
            log["search"] = (await s.call_tool("memory_search", {"query": "which tea does the robot drink?"})).content[0].text
            log["forget"] = (await s.call_tool("memory_forget", {"id": rid})).content[0].text
            log["search_after_forget"] = (await s.call_tool("memory_search", {"query": "which tea does the robot drink?"})).content[0].text
    Path(out).write_text(json.dumps(log, indent=1), encoding="utf-8")
    print(json.dumps(log)[:800])

asyncio.run(main(sys.argv[1]))
