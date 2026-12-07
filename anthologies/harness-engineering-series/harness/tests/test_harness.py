"""Tests that run anywhere (no Mac, no paid API): python3 -m unittest discover -s harness/tests

Covers the delegate rules and budget against mock vendor servers on 127.0.0.1, the MCP framing,
the checks runner, the usage report, and the doctor against a mock llama-server.
"""
import csv
import json
import os
import subprocess
import sys
import tempfile
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

TMP = tempfile.mkdtemp(prefix="hm-test-")
ARB = os.path.join(TMP, "arb")          # the arbitrage data folder (hmcommon refuses to read inside it)
PROJ = os.path.join(TMP, "proj")        # the project folder: the only allowed root
os.makedirs(ARB)
os.makedirs(PROJ)
os.environ["ARBITRAGE_HOME"] = ARB
os.environ["HM_ROOTS"] = PROJ
LIB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib")
sys.path.insert(0, LIB)

import checks  # noqa: E402
import delegate_core as dc  # noqa: E402
import doctor  # noqa: E402,F401
import usage_report  # noqa: E402

SEEN = []


class Mock(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _json(self, code, obj):
        data = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path.endswith("/models"):
            return self._json(200, {"data": [{"id": "qwen3.6-35b-a3b"}]})
        if self.path.endswith("/props"):
            return self._json(200, {"default_generation_settings": {"n_ctx": 65536}})
        self._json(404, {})

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        SEEN.append((self.path, dict(self.headers), body))
        if self.path.endswith("/v1/messages"):
            return self._json(200, {"content": [{"type": "text", "text": "anthropic says hi"}],
                                    "usage": {"input_tokens": 100, "output_tokens": 20}})
        if body.get("tools"):
            return self._json(200, {"choices": [{"message": {"content": None, "tool_calls": [
                {"id": "c1", "type": "function", "function": {"name": "add", "arguments": "{\"a\":2,\"b\":3}"}}]}}]})
        self._json(200, {"choices": [{"message": {"content": "ready"}}], "usage": {"prompt_tokens": 50, "completion_tokens": 5}})


def serve():
    srv = ThreadingHTTPServer(("127.0.0.1", 0), Mock)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d" % srv.server_address[1]


def write_conf(base, **over):
    cfg = json.load(open(os.path.join(LIB, "..", "delegate.example.json")))
    cfg["enabled"] = True
    cfg["providers"]["anthropic"].update(base_url=base, model="m", usd_per_mtok_in=3.0, usd_per_mtok_out=15.0)
    cfg["providers"]["grok"].update(base_url=base + "/v1", model="g", usd_per_mtok_in=1.0, usd_per_mtok_out=2.0)
    for k, v in over.items():
        cfg["limits"][k] = v
    os.makedirs(dc.HDIR, exist_ok=True)
    json.dump(cfg, open(dc.CONF, "w"))


def reset():
    for p in (dc.KILL, dc.LEDGER, dc.CONF):
        if os.path.exists(p):
            os.remove(p)
    os.environ.pop("HARNESS_FRONTIER", None)
    SEEN.clear()


class DelegateTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv, cls.base = serve()
        os.environ["ANTHROPIC_API_KEY"] = "test-key-not-real"
        os.environ["XAI_API_KEY"] = "test-key-not-real"

    def setUp(self):
        reset()

    def test_off_by_default_and_no_network(self):
        with self.assertRaises(dc.Refused) as cm:
            dc.delegate("hard_bug", "help")
        self.assertIn("off", str(cm.exception))
        self.assertEqual(SEEN, [])

    def test_kill_switch_and_env(self):
        write_conf(self.base)
        open(dc.KILL, "w").close()
        with self.assertRaises(dc.Refused):
            dc.delegate("hard_bug", "x")
        os.remove(dc.KILL)
        os.environ["HARNESS_FRONTIER"] = "off"
        with self.assertRaises(dc.Refused):
            dc.delegate("hard_bug", "x")
        self.assertEqual(SEEN, [])

    def test_anthropic_call_logs_and_costs(self):
        write_conf(self.base)
        out = dc.delegate("hard_bug", "why does it fail?")
        self.assertIn("anthropic says hi", out)
        path, headers, body = SEEN[0]
        self.assertEqual(path, "/v1/messages")
        self.assertEqual({k.lower(): v for k, v in headers.items()}.get("x-api-key"), "test-key-not-real")
        done = [r for r in dc.read_ledger() if r["phase"] == "done"][0]
        self.assertEqual((done["prompt_tokens"], done["completion_tokens"]), (100, 20))
        self.assertAlmostEqual(done["usd"], (100 * 3 + 20 * 15) / 1e6)
        self.assertNotIn("test-key-not-real", open(dc.LEDGER).read())
        self.assertEqual(dc.spent()["tokens"], 120)

    def test_openai_compat_provider(self):
        write_conf(self.base)
        out = dc.delegate("second_opinion", "hi", provider="grok")
        self.assertIn("ready", out)
        self.assertEqual(SEEN[0][0], "/v1/chat/completions")
        self.assertIn("max_tokens", SEEN[0][2])

    def test_task_type_and_auto_rules(self):
        write_conf(self.base)
        with self.assertRaises(dc.Refused):
            dc.delegate("write_my_novel", "x")
        with self.assertRaises(dc.Refused) as cm:
            dc.delegate("hard_bug", "x", auto=True)
        self.assertIn("auto_task_types", str(cm.exception))
        self.assertEqual(SEEN, [])

    def test_token_budget_blocks_before_call(self):
        write_conf(self.base, max_tokens_per_day=900, max_output_tokens_per_call=900)
        with self.assertRaises(dc.Refused) as cm:
            dc.delegate("hard_bug", "x" * 300)
        self.assertIn("token budget", str(cm.exception))
        self.assertEqual(SEEN, [])

    def test_dollar_budget_and_missing_price(self):
        write_conf(self.base, max_usd_per_day=0.0001)
        with self.assertRaises(dc.Refused) as cm:
            dc.delegate("hard_bug", "hello")
        self.assertIn("dollar", str(cm.exception))
        write_conf(self.base)
        cfg = json.load(open(dc.CONF))
        cfg["providers"]["anthropic"]["usd_per_mtok_in"] = None
        json.dump(cfg, open(dc.CONF, "w"))
        with self.assertRaises(dc.Refused) as cm:
            dc.delegate("hard_bug", "hello")
        self.assertIn("no price", str(cm.exception))
        self.assertEqual(SEEN, [])

    def test_secret_scan_and_empty_model(self):
        write_conf(self.base)
        with self.assertRaises(dc.Refused) as cm:
            dc.delegate("hard_bug", "here: AKIAABCDEFGHIJKLMNOP")
        self.assertIn("AWS", str(cm.exception))
        cfg = json.load(open(dc.CONF))
        cfg["providers"]["anthropic"]["model"] = ""
        json.dump(cfg, open(dc.CONF, "w"))
        with self.assertRaises(dc.Refused):
            dc.delegate("hard_bug", "hi")
        self.assertEqual(SEEN, [])

    def test_file_outside_root_refused(self):
        write_conf(self.base)
        with self.assertRaises(dc.Refused):
            dc.delegate("hard_bug", "hi", files=[os.path.abspath(__file__)])

    def test_failed_call_is_logged_and_reported(self):
        write_conf(self.base)
        cfg = json.load(open(dc.CONF))
        cfg["providers"]["anthropic"]["base_url"] = "http://127.0.0.1:9"
        json.dump(cfg, open(dc.CONF, "w"))
        with self.assertRaises(dc.Refused) as cm:
            dc.delegate("hard_bug", "hi")
        self.assertIn("FRONTIER_FAILED", str(cm.exception))
        done = [r for r in dc.read_ledger() if r["phase"] == "done"][0]
        self.assertFalse(done["ok"])


class McpTests(unittest.TestCase):
    def _talk(self, script, env_extra=None, cwd=None):
        reqs = [{"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2025-06-18"}},
                {"jsonrpc": "2.0", "method": "notifications/initialized"},
                {"jsonrpc": "2.0", "id": 2, "method": "tools/list"}]
        env = dict(os.environ, **(env_extra or {}))
        p = subprocess.run([sys.executable, os.path.join(LIB, script)], input="\n".join(map(json.dumps, reqs)) + "\n",
                           capture_output=True, text=True, timeout=30, env=env, cwd=cwd)
        return [json.loads(x) for x in p.stdout.splitlines()], p

    def test_delegate_server_lists_tools_and_refuses_when_off(self):
        reset()
        out, _ = self._talk("delegate_mcp.py")
        self.assertEqual(len(out), 2)   # the notification gets no reply
        names = [t["name"] for t in out[1]["result"]["tools"]]
        self.assertEqual(names, ["ask_frontier", "auto_frontier"])
        call = json.dumps({"jsonrpc": "2.0", "id": 3, "method": "tools/call",
                           "params": {"name": "ask_frontier", "arguments": {"task_type": "hard_bug", "prompt": "x"}}})
        p = subprocess.run([sys.executable, os.path.join(LIB, "delegate_mcp.py")], input=call + "\n",
                           capture_output=True, text=True, timeout=30)
        self.assertIn("REFUSED", json.loads(p.stdout)["result"]["content"][0]["text"])

    def test_hm_tools(self):
        proj = tempfile.mkdtemp(dir=PROJ)
        big = os.path.join(proj, "big.txt")
        open(big, "w").write("\n".join("line %d with some words in it" % i for i in range(20000)))
        reqs = [{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "budget_check", "arguments": {"paths": [big]}}},
                {"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {"name": "split_file", "arguments": {"path": big, "max_tokens": 5000}}},
                {"jsonrpc": "2.0", "id": 3, "method": "tools/call", "params": {"name": "budget_check", "arguments": {"paths": ["/etc/passwd"]}}}]
        p = subprocess.run([sys.executable, os.path.join(LIB, "hm_tools_mcp.py")], input="\n".join(map(json.dumps, reqs)) + "\n",
                           capture_output=True, text=True, timeout=30, cwd=proj, env=dict(os.environ, HM_ROOTS=proj))
        res = [json.loads(x)["result"]["content"][0]["text"] for x in p.stdout.splitlines()]
        self.assertIn("TOO BIG", res[0])
        self.assertIn("range(s)", res[1])
        self.assertIn("ERROR", res[2])


class ChecksTests(unittest.TestCase):
    def test_json_checks_pass_fail_and_none(self):
        d = tempfile.mkdtemp(dir=PROJ)
        code, text = checks.run(d)
        self.assertEqual(code, 2)
        self.assertIn("NO_CHECKS", text)
        os.makedirs(os.path.join(d, ".harness"))
        json.dump([{"name": "ok", "cmd": [sys.executable, "-c", "print(1)"]},
                   {"name": "bad", "cmd": [sys.executable, "-c", "import sys;print('boom '*3);sys.exit(3)"]}],
                  open(os.path.join(d, ".harness", "checks.json"), "w"))
        code, text = checks.run(d)
        self.assertEqual(code, 1)
        self.assertIn("PASS  ok", text)
        self.assertIn("FAIL  bad", text)
        self.assertIn("boom", text)
        code, _ = checks.run(d, only="ok")
        self.assertEqual(code, 0)

    def test_detect_npm_ignores_placeholder_test(self):
        d = tempfile.mkdtemp(dir=PROJ)
        json.dump({"scripts": {"test": "echo \"Error: no test specified\" && exit 1", "lint": "eslint ."}}, open(os.path.join(d, "package.json"), "w"))
        self.assertEqual([c["name"] for c in checks.detect(d)], ["lint"])


class ReportAndDoctorTests(unittest.TestCase):
    def test_usage_report_share(self):
        reset()
        from datetime import datetime, timezone
        now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        with open(os.path.join(ARB, "usage.csv"), "w", newline="") as fh:
            w = csv.writer(fh)
            w.writerow(["timestamp_utc", "prompt_tokens", "completion_tokens", "model"])
            w.writerow([now, 9000, 1000, "qwen"])
        os.makedirs(dc.HDIR, exist_ok=True)
        today = dc.today()
        with open(dc.LEDGER, "w") as fh:
            fh.write(json.dumps({"id": "a", "phase": "done", "day": today, "ok": True, "prompt_tokens": 800, "completion_tokens": 200, "usd": 0.01}) + "\n")
        rows = usage_report.summarize(days=2)
        self.assertEqual(rows[-1]["local_tokens"], 10000)
        self.assertEqual(rows[-1]["frontier_tokens"], 1000)
        self.assertAlmostEqual(rows[-1]["share_pct"], 9.1, places=1)
        self.assertIn("share", usage_report.render(rows))

    def test_doctor_against_mock_server(self):
        srv, base = serve()
        env = dict(os.environ, HOME_LLM_BASE_URL=base + "/v1", HOME_LLM_API_KEY="k")
        p = subprocess.run([sys.executable, os.path.join(LIB, "doctor.py")], capture_output=True, text=True, timeout=60, env=env)
        self.assertEqual(p.returncode, 0, p.stdout + p.stderr)
        self.assertIn("structured call add(2,3)", p.stdout)
        env["HOME_LLM_BASE_URL"] = "http://127.0.0.1:9/v1"
        p = subprocess.run([sys.executable, os.path.join(LIB, "doctor.py")], capture_output=True, text=True, timeout=60, env=env)
        self.assertNotEqual(p.returncode, 0)


class ReviewFixTests(unittest.TestCase):
    """Added after the review: C#/Unity/React checks, secret deny list, defaults, size log, Claude log reader."""

    def _proj(self):
        return tempfile.mkdtemp(dir=PROJ)

    def test_default_allowed_types_exclude_fanout(self):
        self.assertNotIn("fanout_subtask", dc.DEFAULTS["allowed_task_types"])
        ex = json.load(open(os.path.join(LIB, "..", "delegate.example.json")))
        self.assertNotIn("fanout_subtask", ex["allowed_task_types"])
        self.assertEqual(ex["auto_task_types"], [])
        self.assertFalse(ex["enabled"])

    def test_dotnet_detected(self):
        d = self._proj()
        open(os.path.join(d, "App.sln"), "w").close()
        self.assertEqual([c["name"] for c in checks.detect(d)], ["dotnet build", "dotnet test"])

    def test_unity_is_not_guessed_and_hint_names_template(self):
        d = self._proj()
        os.makedirs(os.path.join(d, "ProjectSettings"))
        open(os.path.join(d, "ProjectSettings", "ProjectVersion.txt"), "w").write("m_EditorVersion: 6000.0.1f1\n")
        open(os.path.join(d, "App.sln"), "w").close()      # Unity generates a .sln: must not be picked up
        self.assertEqual(checks.detect(d), [])
        code, text = checks.run(d)
        self.assertEqual(code, 2)
        self.assertIn("hm init-checks unity", text)

    def test_templates_are_valid_and_init_never_overwrites(self):
        for kind in checks.TEMPLATES:
            json.load(open(os.path.join(LIB, "..", "templates", "checks.%s.json" % kind)))
        d = self._proj()
        self.assertEqual(checks.init_template("react", d)[0], 0)
        self.assertEqual(checks.init_template("react", d)[0], 1)
        self.assertEqual(checks.init_template("nope", d)[0], 2)
        self.assertEqual([c["name"] for c in checks.detect(d)], ["lint", "typecheck", "unit tests"])

    def test_results_xml_decides_not_exit_code(self):
        d = self._proj()
        os.makedirs(os.path.join(d, ".harness"))
        xml = os.path.join(d, ".harness", "r.xml")
        writer = "import sys;open(r'%s','w').write(sys.argv[1])" % xml
        def conf(content):
            json.dump([{"name": "u", "cmd": [sys.executable, "-c", writer, content], "results_xml": ".harness/r.xml"}],
                      open(os.path.join(d, ".harness", "checks.json"), "w"))
        conf('<test-run total="3" passed="3" failed="0" result="Passed"/>')
        self.assertEqual(checks.run(d, record=False)[0], 0)
        conf('<test-run total="3" passed="2" failed="1" result="Failed"/>')
        code, text = checks.run(d, record=False)
        self.assertEqual(code, 1)
        self.assertIn("1 of 3 tests failed", text)
        conf('<test-run total="0" passed="0" failed="0" result="Passed"/>')    # exit 0 but nothing ran
        code, text = checks.run(d, record=False)
        self.assertEqual(code, 1)
        self.assertIn("0 tests", text)
        json.dump([{"name": "u", "cmd": [sys.executable, "-c", "pass"], "results_xml": ".harness/missing.xml"}],
                  open(os.path.join(d, ".harness", "checks.json"), "w"))
        self.assertEqual(checks.run(d, record=False)[0], 1)                      # no result file at all

    def test_checks_do_not_inherit_api_keys(self):
        d = self._proj()
        os.makedirs(os.path.join(d, ".harness"))
        os.environ["HOME_LLM_API_KEY"] = "leak-me"
        try:
            json.dump([{"name": "env", "cmd": [sys.executable, "-c", "import os,sys;sys.exit(3 if os.environ.get('HOME_LLM_API_KEY') else 0)"]}],
                      open(os.path.join(d, ".harness", "checks.json"), "w"))
            self.assertEqual(checks.run(d, record=False)[0], 0)
        finally:
            del os.environ["HOME_LLM_API_KEY"]

    def test_unset_env_var_in_command_fails_clearly(self):
        d = self._proj()
        os.makedirs(os.path.join(d, ".harness"))
        json.dump([{"name": "u", "cmd": ["${HM_SURELY_UNSET_VAR}", "x"]}], open(os.path.join(d, ".harness", "checks.json"), "w"))
        code, text = checks.run(d, record=False)
        self.assertEqual(code, 1)
        self.assertIn("HM_SURELY_UNSET_VAR", text)

    def test_confine_denies_own_keys_and_credentials(self):
        import hmcommon
        d = self._proj()
        for name in ("api_key", "gateway_key", ".netrc", ".npmrc", "x.keystore"):
            p = os.path.join(d, name)
            open(p, "w").write("s")
            with self.assertRaises(ValueError, msg=name):
                hmcommon.confine(p, [d])
        os.makedirs(os.path.join(d, ".git"))
        open(os.path.join(d, ".git", "config"), "w").write("s")
        with self.assertRaises(ValueError):
            hmcommon.confine(os.path.join(d, ".git", "config"), [d])
        ok = os.path.join(d, "main.cs")
        open(ok, "w").write("class A {}")
        self.assertTrue(hmcommon.confine(ok, [d]).endswith("main.cs"))

    def test_sizes_buckets_and_advice(self):
        import sizes
        rows = [{"day": "2026-12-06", "files": 1, "lines": 40, "passed": True}] * 12 + \
               [{"day": "2026-12-06", "files": 3, "lines": 120, "passed": True}] * 9 + \
               [{"day": "2026-12-06", "files": 3, "lines": 120, "passed": False}] * 3 + \
               [{"day": "2026-12-06", "files": 8, "lines": 400, "passed": False}] * 10
        b = sizes.summarize(rows)
        self.assertEqual([x["label"] for x in b], ["up to 50 lines", "51-150", "301-600"])
        self.assertEqual(b[1]["pass_pct"], 75.0)
        self.assertIn("up to 50 lines", sizes.advice(b, 10, 80))
        self.assertIn("Not enough data", sizes.advice([], 10, 80))

    def test_usage_report_claude_dir_and_tasks(self):
        reset()
        from datetime import datetime, timezone
        now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")
        cdir = tempfile.mkdtemp(dir=PROJ)
        lines = [json.dumps({"timestamp": now, "requestId": "r1", "message": {"id": "m1", "usage": {"input_tokens": 10, "output_tokens": 5, "cache_creation_input_tokens": 100, "cache_read_input_tokens": 9999}}}),
                 json.dumps({"timestamp": now, "requestId": "r1", "message": {"id": "m1", "usage": {"input_tokens": 10, "output_tokens": 5, "cache_creation_input_tokens": 100}}}),   # duplicate chunk
                 "not json"]
        open(os.path.join(cdir, "s.jsonl"), "w").write("\n".join(lines))
        os.makedirs(dc.HDIR, exist_ok=True)
        open(os.path.join(dc.HDIR, "task_log.jsonl"), "w").write(json.dumps({"day": dc.today(), "passed": True, "files": 1, "lines": 10}) + "\n")
        rows = usage_report.summarize(days=2, claude_dir=cdir)
        self.assertEqual(rows[-1]["frontier_tokens"], 115)
        self.assertEqual(rows[-1]["tasks_passed"], 1)
        self.assertTrue(usage_report.render(rows).splitlines()[0].split()[1] == "frontier")

    @unittest.skipUnless(os.environ.get("OPENCODE_SCHEMA"), "set OPENCODE_SCHEMA to the downloaded https://opencode.ai/config.json")
    def test_opencode_config_matches_official_schema(self):
        from jsonschema import Draft202012Validator
        schema = json.load(open(os.environ["OPENCODE_SCHEMA"], encoding="utf-8"))
        text = open(os.path.join(LIB, "..", "opencode.json.tmpl"), encoding="utf-8").read()
        cfg = json.loads(text.replace("__PY__", "/usr/bin/python3").replace("__LIB__", "/x").replace("__WORKSPACE__", "/w"))
        self.assertEqual([e.message for e in Draft202012Validator(schema).iter_errors(cfg)], [])
        cfg["permisions"] = []       # the validator must be strict enough to catch a typo
        self.assertTrue(list(Draft202012Validator(schema).iter_errors(cfg)))

if __name__ == "__main__":
    unittest.main()
