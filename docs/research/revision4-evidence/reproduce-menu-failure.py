#!/usr/bin/env python3
"""Reproduce the revision-3 menu failure through an owned temporary HTTP server.

Exit 1 means no offered choice reaches the target; it is the expected baseline.
Run against revision 3, before changing the controller/API. No app state persists.
"""
import argparse
import itertools
import json
from pathlib import Path
import socket
import subprocess
import tempfile
import time
import urllib.request

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[3])
parser.add_argument('--shuffles', type=int, default=5)
parser.add_argument('--maze', type=int, default=0)
parser.add_argument('--hunger', choices=['normal', 'off'], default='normal')
parser.add_argument('--target', type=int, default=30)
args = parser.parse_args()
root = args.root.resolve()
with socket.socket() as listener:
    listener.bind(('127.0.0.1', 0))
    port = listener.getsockname()[1]
base = f'http://127.0.0.1:{port}'

with tempfile.TemporaryFile() as log:
    server = subprocess.Popen(
        [str(root / 'target/release/ec-games'), '--bind', f'127.0.0.1:{port}'],
        cwd=root, stdout=log, stderr=log,
    )

    def call(path, body=None):
        if server.poll() is not None:
            raise RuntimeError('Owned temporary server exited')
        request = urllib.request.Request(
            base + path,
            data=None if body is None else json.dumps(body).encode(),
            headers={'Content-Type': 'application/json'},
            method='GET' if body is None else 'POST',
        )
        with urllib.request.urlopen(request, timeout=10) as response:
            value = json.load(response)
        if server.poll() is not None:
            raise RuntimeError('Owned temporary server exited during request')
        return value

    try:
        for _ in range(100):
            try:
                call('/api/health')
                break
            except (OSError, urllib.error.URLError):
                time.sleep(.025)
        else:
            raise RuntimeError('Owned temporary server did not become ready')
        call('/api/settings/bats', {'hunger': args.hunger, 'target': args.target})
        for _ in range(args.shuffles):
            call('/api/settings/shuffle', {})
        for _ in range(args.maze):
            call('/api/settings/maze', {})
        settings = call('/api/state')['settings']
        medians = []
        for mutation, selection in itertools.product(range(1, 4), repeat=2):
            draft = call('/api/preview', {'input': f'1 E {mutation} {selection}'})['draft']
            started = call('/api/run', {'draft_id': draft['id'], 'submission': draft})
            for _ in range(2000):
                run = call('/api/runs/' + started['run_id'])
                if run['status'] == 'complete':
                    break
                if run['status'] == 'failed':
                    raise RuntimeError(run.get('error'))
                time.sleep(.005)
            else:
                raise RuntimeError('Calculation timeout')
            medians.append(run['result']['median_arrivals'])
        print(json.dumps({
            'maze': settings['maze_seed'], 'hunger': settings['hunger'],
            'seeds': settings['seeds'], 'medians': medians, 'target': args.target,
        }))
        if max(medians) < args.target:
            print(f'FAIL: all nine choices miss target {args.target}')
            raise SystemExit(1)
        print(f'PASS: at least one choice reaches target {args.target}')
    finally:
        if server.poll() is None:
            server.terminate()
            try:
                server.wait(timeout=5)
            except subprocess.TimeoutExpired:
                server.kill()
                server.wait()
