"""Tests for lib/tasks.py (task specs, checks, the failure ladder, resume). A tiny in-process server stands in for llama-server."""
import json
import os
import shutil
import sys
import tempfile
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))

CODE = "def add(a, b):\n    return a + b\n"
CALLS = []


class Fake(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _send(self, obj):
        data = json.dumps(obj).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        self.send_response(404)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        if self.path == "/tokenize":
            return self._send({"tokens": list(range(len(body.get("content", "")) // 4 + 1))})
        user = body["messages"][-1]["content"]
        CALLS.append({"think": body["chat_template_kwargs"]["enable_thinking"], "max_tokens": body["max_tokens"], "user": user})
        if "T:ok" in user:
            reply = "```python\n" + CODE + "```"
        elif "T:flaky" in user:
            reply = CODE if "failed this check" in user else "not code ((("
        elif "T:late" in user:  # only the third try (thinking on) is right
            reply = CODE if body["chat_template_kwargs"]["enable_thinking"] else "still wrong ((("
        else:
            reply = "never right ((("
        self._send({"choices": [{"message": {"content": reply}, "finish_reason": "stop"}],
                    "usage": {"prompt_tokens": 10, "completion_tokens": 5}})


def spec(i, goal, check='{"type": "python_syntax"}', extra=""):
    return "---\nid: %s\n%scheck: %s\n---\n## Goal\n%s\n" % (i, extra, check, goal)


class TasksTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = ThreadingHTTPServer(("127.0.0.1", 0), Fake)
        threading.Thread(target=cls.srv.serve_forever, daemon=True).start()
        os.environ["HOME_LLM_BASE_URL"] = "http://127.0.0.1:%d/v1" % cls.srv.server_port
        os.environ["HOME_LLM_API_KEY"] = "k"
        os.environ["HOME_LLM_SLOT_CTX"] = "65536"
        global tasks
        import tasks  # noqa: E402

    @classmethod
    def tearDownClass(cls):
        cls.srv.shutdown()

    def setUp(self):
        self.proj = os.path.realpath(tempfile.mkdtemp(prefix="hm-tasks-"))
        self.d = os.path.join(self.proj, ".harness", "tasks", "b1")
        os.makedirs(self.d)
        del CALLS[:]

    def tearDown(self):
        shutil.rmtree(self.proj, ignore_errors=True)

    def put(self, name, text):
        with open(os.path.join(self.d, name), "w", encoding="utf-8") as fh:
            fh.write(text)

    def test_parse_refuses_missing_check_and_outside_paths(self):
        job, probs = tasks.parse_spec("---\nid: a\n---\n## Goal\nx\n", self.proj)
        self.assertIsNone(job)
        self.assertTrue(any("check" in p for p in probs))
        job, probs = tasks.parse_spec(spec("a", "x", extra='files: ["../secret.txt"]\n'), self.proj)
        self.assertIsNone(job)
        self.assertTrue(any("outside" in p for p in probs))
        job, probs = tasks.parse_spec(spec("a", "x"), self.proj)
        self.assertEqual(probs, [])
        self.assertEqual(job["retries"], 2)

    def test_check_types(self):
        rc = lambda c, o: tasks.run_check(c, o, self.proj)  # noqa: E731
        self.assertEqual(rc({"type": "python_syntax"}, "x = 1"), "")
        self.assertIn("syntax", rc({"type": "python_syntax"}, "def ("))
        self.assertEqual(rc({"type": "json_keys", "keys": ["a"]}, '{"a": 1}'), "")
        self.assertIn("missing keys", rc({"type": "json_keys", "keys": ["b"]}, '{"a": 1}'))
        self.assertIn("need 2", rc({"type": "json_array", "min_items": 2}, "[1]"))
        self.assertEqual(rc({"type": "contains", "text": "ok"}, "all ok"), "")
        self.assertIn("forbidden", rc({"type": "not_regex", "pattern": "TODO"}, "TODO later"))
        self.assertEqual(rc({"type": "command", "cmd": [sys.executable.replace("\\", "/"), "-c", "import sys; sys.exit(0)"]}, "x"), "")
        self.assertIn("exited 3", rc({"type": "command", "cmd": ["python", "-c", "import sys; sys.exit(3)"]}, "x"))
        self.assertIn("not in the allowed list", rc({"type": "command", "cmd": ["curl", "x"]}, "x"))

    def test_ladder_resume_blocked_and_write_to(self):
        self.put("01-ok.md", spec("01-ok", "T:ok add", extra='write_to: src/add.py\n'))
        self.put("02-flaky.md", spec("02-flaky", "T:flaky add"))
        self.put("03-late.md", spec("03-late", "T:late add"))
        self.put("04-bad.md", spec("04-bad", "T:bad add"))
        self.put("05-nocheck.md", "---\nid: 05\n---\n## Goal\nx\n")
        res, probs = tasks.run_batch(self.proj, "b1")
        by = {r["id"]: r for r in res}
        self.assertTrue(by["01-ok"]["pass"] and by["01-ok"]["attempts"] == 1)
        self.assertTrue(by["02-flaky"]["pass"] and by["02-flaky"]["attempts"] == 2)
        self.assertTrue(by["03-late"]["pass"] and by["03-late"]["attempts"] == 3)
        self.assertFalse(by["04-bad"]["pass"])
        self.assertEqual(by["04-bad"]["attempts"], 3)
        self.assertIn("05-nocheck.md", probs)
        third = [c for c in CALLS if "T:late" in c["user"]][-1]
        self.assertTrue(third["think"])
        self.assertEqual(third["max_tokens"], 4096)
        with open(os.path.join(self.proj, "src", "add.py"), encoding="utf-8") as fh:
            self.assertEqual(fh.read(), CODE.rstrip("\n"))
        with open(os.path.join(self.proj, ".harness", "blocked.md"), encoding="utf-8") as fh:
            self.assertIn("04-bad", fh.read())
        self.assertTrue(os.path.isfile(os.path.join(self.proj, ".harness", "runs", "b1", "report.md")))
        n = len(CALLS)
        res2, _ = tasks.run_batch(self.proj, "b1")
        self.assertTrue(next(r for r in res2 if r["id"] == "01-ok").get("resumed"))
        self.assertEqual(len([c for c in CALLS[n:] if "T:bad" in c["user"]]), 3)
        self.assertEqual(len([c for c in CALLS[n:] if "T:ok" in c["user"]]), 0)

    def test_job_too_big_for_a_slot_is_refused_before_any_call(self):
        os.makedirs(os.path.join(self.proj, "src"))
        with open(os.path.join(self.proj, "src", "big.txt"), "w", encoding="utf-8") as fh:
            fh.write("word " * 400000)
        self.put("01-big.md", spec("01-big", "T:ok summarize", extra='files: ["src/big.txt"]\n'))
        res, _ = tasks.run_batch(self.proj, "b1")
        self.assertFalse(res[0]["pass"])
        self.assertIn("split", res[0]["reason"])
        self.assertEqual(CALLS, [])


if __name__ == "__main__":
    unittest.main()
