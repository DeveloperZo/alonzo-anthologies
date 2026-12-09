"""GPU job queue for the home model on habanero: one heavy job at a time, interactive first. Standard library only.

Every caller on this PC (Factory replay runner, Cognee extraction, eval scripts, Inkling shadow worker) takes a ticket
before a heavy call and drops it after. A ticket is a file in ops\\gpuq\\: "<class>-<time>-<pid>-<name>.json".
Class 0 = interactive (Hermes replies, Studio chat), class 1 = heavy batch. The ticket that sorts first holds the GPU.
Interactive tickets never wait for heavy ones, but they do not cut off a heavy job already running (a heavy holder
finishes its call; heavy jobs should hold the ticket per call, not per hour). Tickets of dead processes are removed.

shortcut: this only orders callers on this PC; habanero itself still queues anything sent direct or by another machine,
and the Mac's four slots are not reserved. Upgrade: a small queue service on the Mac if a second machine runs heavy jobs.

Use from Python:   with gpuq.slot('replay', heavy=True): call_model()
Use from a shell:  python ops\\gpuq.py run --name replay -- <command ...>       (--interactive for class 0)
Look:              python ops\\gpuq.py status
"""
import argparse, contextlib, json, os, subprocess, sys, time

DIR = os.environ.get('GPUQ_DIR', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gpuq'))


def _alive(pid):
    if sys.platform == 'win32':
        out = subprocess.run(['tasklist', '/FI', f'PID eq {pid}', '/NH'], capture_output=True, text=True).stdout
        return str(pid) in out
    try:
        os.kill(pid, 0)
        return True
    except OSError:
        return False


def _tickets():
    os.makedirs(DIR, exist_ok=True)
    names = sorted(n for n in os.listdir(DIR) if n.endswith('.json'))
    live = []
    for n in names:
        pid = int(n.split('-')[2])
        if _alive(pid):
            live.append(n)
        else:
            try:
                os.remove(os.path.join(DIR, n))
            except OSError:
                pass
    return live


def acquire(name, heavy=True, timeout=None, poll=1.0):
    """Block until this caller holds the GPU. Returns the ticket name. Raises TimeoutError."""
    os.makedirs(DIR, exist_ok=True)
    t = f"{1 if heavy else 0}-{time.time():017.3f}-{os.getpid()}-{name}.json"
    with open(os.path.join(DIR, t), 'w') as f:
        json.dump({'name': name, 'heavy': heavy, 'pid': os.getpid(), 'since': time.time()}, f)
    end = None if timeout is None else time.time() + timeout
    while True:
        live = _tickets()
        if live and live[0] == t:
            return t
        if end and time.time() > end:
            release(t)
            raise TimeoutError(f'gpuq: waited {timeout}s behind {live[0] if live else "?"}')
        time.sleep(poll)


def release(ticket):
    try:
        os.remove(os.path.join(DIR, ticket))
    except OSError:
        pass


@contextlib.contextmanager
def slot(name, heavy=True, timeout=None):
    t = acquire(name, heavy, timeout)
    try:
        yield
    finally:
        release(t)


def status():
    live = _tickets()
    return [{'position': i, 'holder': i == 0, 'class': 'heavy' if n.startswith('1-') else 'interactive', 'name': n.split('-', 3)[3][:-5],
             'waiting_s': round(time.time() - float(n.split('-')[1]), 1)} for i, n in enumerate(live)]


BUDGET = {'limit_gb': 95, 'host': '100.99.221.23', 'servers': [
    {'id': 'habanero', 'gb': 50, 'port': 8080, 'prio': 0},   # home model, never paused
    {'id': 'splash', 'gb': 24, 'port': 8082, 'prio': 1},
    {'id': 'inkling', 'gb': 25, 'port': 8084, 'prio': 2}]}  # lowest priority: paused first (Inkling shadow)


def admit(server, running=None):
    """Memory guard. Would starting `server` keep declared memory within the limit?
    Returns {'ok': bool, 'used_gb': n, 'would_be_gb': n, 'pause': [ids]}. `running` = ids already up (default: probe ports).
    If it does not fit: the new server is refused when it is the lowest priority; otherwise lower-priority running ones are listed to pause.
    shortcut: sizes are declared, not measured (the Mac is not readable from here); replace with real RSS when SSH exists."""
    import socket
    S = {s['id']: s for s in BUDGET['servers']}
    if running is None:
        running = []
        for s in BUDGET['servers']:
            try:
                socket.create_connection((BUDGET['host'], s['port']), 1.5).close()
                running.append(s['id'])
            except OSError:
                pass
    running = [r for r in running if r != server]
    used = sum(S[r]['gb'] for r in running)
    total = used + S[server]['gb']
    pause = []
    if total > BUDGET['limit_gb']:
        for r in sorted(running, key=lambda r: -S[r]['prio']):
            if S[r]['prio'] <= S[server]['prio']:
                break
            pause.append(r)
            total -= S[r]['gb']
            if total <= BUDGET['limit_gb']:
                break
    ok = total <= BUDGET['limit_gb']
    return {'ok': ok, 'used_gb': used, 'would_be_gb': total + sum(S[r]['gb'] for r in pause), 'pause': pause if ok else []}


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest='cmd', required=True)
    r = sub.add_parser('run')
    r.add_argument('--name', required=True)
    r.add_argument('--interactive', action='store_true')
    r.add_argument('--timeout', type=float)
    r.add_argument('argv', nargs=argparse.REMAINDER)
    sub.add_parser('status')
    ad = sub.add_parser('admit')
    ad.add_argument('server', choices=['habanero', 'splash', 'inkling'])
    ad.add_argument('--running', nargs='*')
    a = ap.parse_args()
    if a.cmd == 'admit':
        r = admit(a.server, a.running)
        print(json.dumps(r))
        sys.exit(0 if r['ok'] else 1)
    if a.cmd == 'status':
        print(json.dumps(status(), indent=2))
    else:
        argv = a.argv[1:] if a.argv and a.argv[0] == '--' else a.argv
        with slot(a.name, heavy=not a.interactive, timeout=a.timeout):
            sys.exit(subprocess.call(argv))
