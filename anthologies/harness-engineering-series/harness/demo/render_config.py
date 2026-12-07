"""Render opencode.json.tmpl into a project-local OpenCode config for the demo (no global config touched).
usage: render_config.py TEMPLATE PROJECT_DIR MODEL CTX
"""
import json, os, sys
tmpl, project, model, ctx = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
harness = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
lib = os.path.join(harness, "lib").replace("\\", "/")
py = (sys.executable or "python").replace("\\", "/")
text = open(tmpl, encoding="utf-8").read()
for k, v in (("__PY__", py), ("__LIB__", lib), ("__WORKSPACE__", project.replace("\\", "/"))):
    text = text.replace(k, v)
cfg = json.loads(text)
m = cfg["providers"]["home"]["models"]["qwen"]
m["modelID"] = model
m["limit"] = {"context": ctx, "input": ctx - 4096, "output": 4096}
# Ollama ignores chat_template_kwargs; its OpenAI endpoint switches thinking with reasoning_effort.
m["body"]["reasoning_effort"] = "none"
for v in m.get("variants", []):
    v["body"]["reasoning_effort"] = "high"
os.makedirs(os.path.join(project, ".opencode"), exist_ok=True)
for sub in ("agents", "commands"):
    dst = os.path.join(project, ".opencode", sub)
    os.makedirs(dst, exist_ok=True)
    for f in os.listdir(os.path.join(harness, sub)):
        open(os.path.join(dst, f), "w", encoding="utf-8", newline="\n").write(open(os.path.join(harness, sub, f), encoding="utf-8").read())
open(os.path.join(project, "AGENTS.md"), "w", encoding="utf-8", newline="\n").write(open(os.path.join(harness, "AGENTS.md"), encoding="utf-8").read())
json.dump(cfg, open(os.path.join(project, "opencode.json"), "w", encoding="utf-8"), indent=2)
print("wrote", os.path.join(project, "opencode.json"))

