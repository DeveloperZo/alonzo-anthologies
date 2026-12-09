"""Recorder: one record per request. Cases are the real duplicate shapes from habanero's file of 2026-12-08.
Run: python -m unittest history/test_recorder.py   (stdlib only, no network)"""
import json, os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import recorder as R


def rec(how, prompt, gen, t1, slot=None, task=None, t0=None, mts=None, rid=None):
    r = {"how": how, "prompt": prompt, "gen": gen, "t1": t1, "t0": t0 if t0 is not None else t1 - 5, "slot": slot, "task": task}
    if mts is not None:
        r["mts"] = mts
    if rid:
        r["id"] = rid
    return r


class Dedupe(unittest.TestCase):
    def test_same_id_meter_only_pair(self):  # a. restart re-wrote the meter's recent rows (20:08:27)
        a = rec("meter-only", 4569, 1267, 1796782107.0, mts=1796782107.0, rid="x")
        self.assertEqual(len(R.dedupe([a, dict(a)])), 1)

    def test_meter_vs_meter_only(self):  # a. 20:09:43 meter 2139/447 ~ 20:09:44 meter-only 2139/447
        a = rec("meter", 2139, 447, 1796782183.6, slot=1, task=320001, mts=1796782183.0)
        b = rec("meter-only", 2139, 447, 1796782184.0, mts=1796782184.0)
        out = R.dedupe([a, b])
        self.assertEqual(len(out), 1)
        self.assertEqual(out[0]["how"], "meter")

    def test_backfill_vs_meter_only(self):  # b. Factory usage row and the meter row for the same job
        a = rec("backfill", 1830, 912, 1796782170.4)
        b = rec("meter-only", 1830, 912, 1796782171.0, mts=1796782171.0)
        out = R.dedupe([a, b])
        self.assertEqual(len(out), 1)
        self.assertEqual(out[0]["how"], "meter-only")

    def test_split_by_failed_poll(self):  # c. 20:10:14 direct 1092/2086 || 20:10:20 meter 1092/2375, slot 3 task 326370
        a = rec("direct", 1092, 2086, 1796782214.97, slot=3, task=326370, t0=1796782214.47)
        b = rec("meter", 1092, 2375, 1796782220.64, slot=3, task=326370, t0=1796782219.53)
        out = R.dedupe([a, b])
        self.assertEqual(len(out), 1)
        self.assertEqual((out[0]["gen"], out[0]["t0"]), (2375, 1796782214.47))

    def test_two_real_requests_stay_two(self):  # 20:40:31 meter 701/723 and 20:40:37 meter 701/688: different requests
        a = rec("meter", 701, 723, 1796783231.0, slot=0, task=1, mts=1796783231.0)
        b = rec("meter", 701, 688, 1796783237.0, slot=2, task=2, mts=1796783237.0)
        self.assertEqual(len(R.dedupe([a, b])), 2)

    def test_same_counts_far_apart_stay_two(self):
        a = rec("meter-only", 500, 100, 1000.0, mts=1000.0)
        b = rec("meter-only", 500, 100, 1010.0, mts=1010.0)
        self.assertEqual(len(R.dedupe([a, b])), 2)


class Writer(unittest.TestCase):
    def setUp(self):
        self.d = tempfile.mkdtemp()
        R.ARGS.dir = self.d
        R.WRITTEN.clear()
        R.S["skipped"] = 0

    def lines(self):
        f = [x for x in os.listdir(self.d) if x.startswith("requests-")]
        return [json.loads(l) for l in open(os.path.join(self.d, f[0]), encoding="utf-8")] if f else []

    def test_restart_does_not_write_twice(self):
        R.write_request(rec("meter", 2139, 447, 1796782183.6, slot=1, task=9, mts=1796782183.0))
        R.WRITTEN.clear()  # a new process: only the file is left
        R.write_request(rec("meter-only", 2139, 447, 1796782184.0, mts=1796782184.0))
        R.write_request(rec("meter-only", 2139, 447, 1796782184.0, mts=1796782184.0))
        self.assertEqual(len(self.lines()), 1)
        self.assertEqual(R.S["skipped"], 2)


class PollFailure(unittest.TestCase):
    def test_one_failed_poll_does_not_split(self):
        R.S.update(slots={}, pending=[], polled=False, last_slot=0)
        busy = lambda dec, task=7: [{"id": 0, "is_processing": True, "id_task": task, "n_prompt_tokens_processed": 900, "n_prompt_tokens_cache": 0,
                                     "next_token": [{"n_decoded": dec}]}]
        idle = [{"id": 0, "is_processing": False, "id_task": 7, "next_token": [{"n_decoded": 0}]}]
        real_get, real_time = R.get, R.time.time
        try:
            clock = [1000.0]
            R.time.time = lambda: clock[0]
            for dec in (10, 40):
                R.get = lambda *a, **k: busy(dec); R.poll_slots(); clock[0] += 0.5
            R.slots_failed(clock[0] + 4)             # one poll timed out (4 s): nothing ends
            self.assertEqual(R.S["pending"], [])
            clock[0] += 5
            R.get = lambda *a, **k: busy(300); R.poll_slots(); clock[0] += 0.5
            R.get = lambda *a, **k: idle; R.poll_slots()
            self.assertEqual(len(R.S["pending"]), 1)
            self.assertEqual(R.S["pending"][0]["gen"], 300)
            R.S.update(slots={}, pending=[])
            R.get = lambda *a, **k: busy(10, 8); R.poll_slots()
            R.slots_failed(R.S["last_slot"] + R.OUTAGE_S + 1)   # a real outage: the request ends at the last poll seen
            self.assertEqual(len(R.S["pending"]), 1)
        finally:
            R.get, R.time.time = real_get, real_time


if __name__ == "__main__":
    unittest.main()
