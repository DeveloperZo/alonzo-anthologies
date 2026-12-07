#!/usr/bin/env python3
"""MCP server "delegate": the only door from the home-model harness to a frontier model.

  ask_frontier   opencode.json marks it "ask": the user approves EACH call. This is opt-in per task.
  auto_frontier  runs without a prompt, but only for task types listed in auto_task_types
                 (empty by default). This is opt-in by policy.
Both refuse when delegation is off (the default), when the kill switch is set, or when the
daily budget would be exceeded. See delegate_core.py for the full list of checks.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import delegate_core as dc  # noqa: E402
import mcp_lite  # noqa: E402

_PROPS = {
    "task_type": {"type": "string", "description": "One of the allowed task types, e.g. hard_bug, design_review, second_opinion (see delegate.json)."},
    "prompt": {"type": "string", "description": "A complete, self-contained task. The frontier model sees nothing else."},
    "files": {"type": "array", "items": {"type": "string"}, "description": "Project files to attach (small ones only)."},
    "provider": {"type": "string", "description": "Optional provider name from delegate.json. Default: default_provider."},
    "max_output_tokens": {"type": "integer", "description": "Optional reply limit. Capped by delegate.json."},
}


def _run(auto, task_type, prompt, files=None, provider="", max_output_tokens=0):
    try:
        return dc.delegate(task_type, prompt, files, provider, max_output_tokens, auto=auto)
    except dc.Refused as exc:
        return str(exc)


def ask_frontier(task_type, prompt, files=None, provider="", max_output_tokens=0):
    return _run(False, task_type, prompt, files, provider, max_output_tokens)


def auto_frontier(task_type, prompt, files=None, provider="", max_output_tokens=0):
    return _run(True, task_type, prompt, files, provider, max_output_tokens)


TOOLS = {
    "ask_frontier": ("Send one self-contained task to a paid frontier model. OFF by default. The user approves each call. "
                     "Use only after two local attempts failed on a small task. Costs money.",
                     mcp_lite.schema(_PROPS, ["task_type", "prompt"]), ask_frontier),
    "auto_frontier": ("Like ask_frontier but with no prompt to the user. Works only for task types the user listed in auto_task_types. "
                      "OFF by default. Costs money.",
                      mcp_lite.schema(_PROPS, ["task_type", "prompt"]), auto_frontier),
}

if __name__ == "__main__":
    mcp_lite.Server("delegate", TOOLS, "Frontier delegation is OFF unless the user turned it on. Never retry a refused call.").run()
