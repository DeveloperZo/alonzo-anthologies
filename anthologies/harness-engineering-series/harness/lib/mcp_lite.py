"""A tiny MCP server over stdio. Python standard library only, so the harness needs no pip install.

Speaks newline-delimited JSON-RPC 2.0, the MCP stdio transport. It handles initialize, ping,
tools/list and tools/call, which is all the harness servers need.
Never print to stdout except through this module: stdout carries the protocol.
"""
import json
import sys
import traceback

DEFAULT_PROTOCOL = "2025-06-18"


class Server:
    def __init__(self, name, tools, instructions=""):
        """tools: {tool_name: (description, json_schema_for_arguments, python_function)}"""
        self.name, self.tools, self.instructions = name, tools, instructions

    def _result(self, mid, result):
        return {"jsonrpc": "2.0", "id": mid, "result": result}

    def _error(self, mid, code, message):
        return {"jsonrpc": "2.0", "id": mid, "error": {"code": code, "message": message}}

    def handle(self, msg):
        """Return the reply dict for one request, or None for a notification."""
        mid, method = msg.get("id"), msg.get("method", "")
        if mid is None:
            return None
        if method == "initialize":
            wanted = (msg.get("params") or {}).get("protocolVersion") or DEFAULT_PROTOCOL
            res = {"protocolVersion": wanted, "capabilities": {"tools": {}},
                   "serverInfo": {"name": self.name, "version": "1.0"}}
            if self.instructions:
                res["instructions"] = self.instructions
            return self._result(mid, res)
        if method == "ping":
            return self._result(mid, {})
        if method == "tools/list":
            return self._result(mid, {"tools": [
                {"name": n, "description": d, "inputSchema": s} for n, (d, s, _f) in self.tools.items()]})
        if method == "tools/call":
            params = msg.get("params") or {}
            tool = self.tools.get(params.get("name"))
            if not tool:
                return self._error(mid, -32602, "unknown tool: %s" % params.get("name"))
            try:
                text, is_error = str(tool[2](**(params.get("arguments") or {}))), False
            except TypeError as exc:
                text, is_error = "bad arguments: %s" % exc, True
            except Exception as exc:  # a tool must never kill the server
                traceback.print_exc(file=sys.stderr)
                text, is_error = "tool failed: %s" % exc, True
            return self._result(mid, {"content": [{"type": "text", "text": text}], "isError": is_error})
        return self._error(mid, -32601, "method not found: %s" % method)

    def run(self):
        for line in sys.stdin:
            line = line.strip()
            if not line:
                continue
            try:
                msg = json.loads(line)
            except ValueError:
                continue
            reply = self.handle(msg)
            if reply is not None:
                sys.stdout.write(json.dumps(reply) + "\n")
                sys.stdout.flush()


def schema(properties, required=()):
    return {"type": "object", "properties": properties, "required": list(required)}
