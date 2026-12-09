import os, sys, tempfile, threading, time, unittest
os.environ['GPUQ_DIR'] = tempfile.mkdtemp()
sys.path.insert(0, os.path.dirname(__file__))
import gpuq


class Q(unittest.TestCase):
    def test_interactive_goes_before_waiting_heavy_and_one_at_a_time(self):
        held = gpuq.acquire('first-heavy', heavy=True)
        order = []

        def go(name, heavy):
            with gpuq.slot(name, heavy=heavy):
                order.append(name)
                time.sleep(0.2)

        a = threading.Thread(target=go, args=('heavy2', True))
        a.start(); time.sleep(0.3)
        b = threading.Thread(target=go, args=('chat', False))
        b.start(); time.sleep(0.3)
        gpuq.release(held)
        a.join(); b.join()
        self.assertEqual(order, ['chat', 'heavy2'])

    def test_dead_pid_ticket_is_removed(self):
        open(os.path.join(gpuq.DIR, '1-00000000001.000-999999-ghost.json'), 'w').write('{}')
        self.assertEqual([s['name'] for s in gpuq.status()], [])

    def test_timeout_leaves_no_ticket(self):
        held = gpuq.acquire('h', heavy=False)
        with self.assertRaises(TimeoutError):
            gpuq.acquire('late', heavy=True, timeout=1.5)
        gpuq.release(held)
        self.assertEqual(gpuq.status(), [])


class Mem(unittest.TestCase):
    def test_inkling_refused_when_all_three_would_pass_95(self):
        r = gpuq.admit('inkling', running=['habanero', 'splash'])
        self.assertFalse(r['ok'])  # 99 GB > 95, and Inkling is the lowest priority

    def test_splash_ok_with_inkling_paused(self):
        r = gpuq.admit('splash', running=['habanero', 'inkling'])
        self.assertTrue(r['ok'])
        self.assertEqual(r['pause'], ['inkling'])

    def test_fits(self):
        self.assertTrue(gpuq.admit('splash', running=['habanero'])['ok'])


if __name__ == '__main__':
    unittest.main()
