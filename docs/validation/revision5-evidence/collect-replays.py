#!/usr/bin/env python3
"""Retain at most four actual HTTP replays on a separately owned local server."""
import argparse
from collections import Counter
from datetime import datetime, timezone
import gzip
import hashlib
import json
from pathlib import Path
import signal
import socket
import statistics
import subprocess
import time
import urllib.request


def save(path, value):
    path.write_text(json.dumps(value, indent=2) + '\n')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ('binary', 'app-root', 'plan', 'output'):
        parser.add_argument('--' + name, required=True, type=Path)
    args = parser.parse_args()
    plan = json.loads(args.plan.read_text())
    assert plan['phase'] == 'development' and 1 <= len(plan['cases']) <= 4
    executable_hash = hashlib.sha256(args.binary.read_bytes()).hexdigest()
    assert executable_hash == plan['candidate']['binary_sha256']
    args.output.mkdir(parents=True, exist_ok=False)
    manifest = {'phase': 'development', 'created_at_utc': datetime.now(timezone.utc).isoformat(),
                'plan': plan, 'plan_sha256': hashlib.sha256(args.plan.read_bytes()).hexdigest(),
                'binary_sha256': executable_hash,
                'client_sha256': hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
                'complete': False, 'completed_records': 0, 'outcomes_verified': False}
    save(args.output / 'manifest.json', manifest)
    with socket.socket() as probe:
        probe.bind(('127.0.0.1', 0))
        port = probe.getsockname()[1]
    assert port != 3000
    process = None
    summaries = []
    def interrupted(_number, _frame):
        raise KeyboardInterrupt
    signal.signal(signal.SIGTERM, interrupted)
    with (args.output / 'server.log').open('w') as log:
        try:
            process = subprocess.Popen([str(args.binary.resolve()), '--bind', f'127.0.0.1:{port}'],
                                       cwd=args.app_root, stdin=subprocess.DEVNULL, stdout=log, stderr=log)
            def call(body=None, path='/api/bats/experiment'):
                assert process.poll() is None
                request = urllib.request.Request(f'http://127.0.0.1:{port}' + path,
                    data=None if body is None else json.dumps(body).encode(),
                    headers={'Content-Type': 'application/json'})
                with urllib.request.urlopen(request, timeout=30) as response:
                    return json.load(response)
            for _attempt in range(150):
                try:
                    call(path='/api/health')
                    break
                except OSError:
                    assert process.poll() is None
                    time.sleep(.03)
            else:
                raise RuntimeError('Owned replay server did not become ready')
            for case in plan['cases']:
                request = {**case['request'], 'replay': True}
                response = call(request)
                with gzip.open(args.output / f"{case['id']}.json.gz", 'wt') as stream:
                    json.dump({'request': request, 'response': response}, stream, separators=(',', ':'))
                result, replay = response['result'], response['replay']
                assert result['engine_fingerprint'] == plan['candidate']['engine_fingerprint'] == replay['engine_fingerprint']
                assert result['budgets'] == replay['budgets']
                counts = [item['arrivals'] for item in result['repeats']]
                assert counts == case['expected_repeats']
                assert statistics.median(counts) == result['median_arrivals']
                assert result['seeds'] == request['seeds'] and result['recipe'] == request['recipe']
                assert type(replay['repeat']) is int and 0 <= replay['repeat'] < 3
                assert replay['generation'] == result['budgets']['generations']
                individuals = replay['individuals']
                assert len(individuals) == 80
                assert sum(item['arrived'] for item in individuals) == counts[replay['repeat']]
                summaries.append({'id': case['id'], 'median': result['median_arrivals'], 'repeats': counts,
                    'replayed_repeat': replay['repeat'], 'stop_reasons': dict(Counter(item['stop_reason'] for item in individuals)),
                    'final_individuals': [{'index': i, 'position': item['points'][-1], 'hunger': item['hunger'],
                                          'stop_reason': item['stop_reason'], 'bumps': item['bumps']}
                                         for i, item in enumerate(individuals)]})
                manifest['completed_records'] += 1
                save(args.output / 'summary.json', {'phase': 'development', 'outcomes_verified': False, 'cases': summaries})
                save(args.output / 'manifest.json', manifest)
            manifest['complete'] = True
        except BaseException as error:
            manifest['failure_type'] = type(error).__name__
            raise
        finally:
            if process is not None and process.poll() is None:
                process.terminate()
                try:
                    process.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    process.kill()
                    process.wait()
            manifest['owned_server_stopped'] = process is None or process.poll() is not None
            save(args.output / 'manifest.json', manifest)
    print(json.dumps({'records': len(summaries), 'complete': manifest['complete'],
                      'owned_server_stopped': manifest['owned_server_stopped']}))


if __name__ == '__main__':
    main()
