#!/usr/bin/env python3
"""Check real bounded background preparation, ordinary runs and explicit assignment."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
import os
from pathlib import Path
import socket
import subprocess
import tempfile
import time
import urllib.request


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--binary', required=True)
    parser.add_argument('--output', required=True)
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[3]
    with socket.socket() as listener:
        listener.bind(('127.0.0.1', 0))
        port = listener.getsockname()[1]
    base = f'http://127.0.0.1:{port}'
    with tempfile.TemporaryFile(mode='w+') as log:
        process = subprocess.Popen([str(Path(args.binary).resolve()), '--bind', f'127.0.0.1:{port}'], cwd=root, env=os.environ, stdout=log, stderr=log)
        def call(path, data=None):
            if process.poll() is not None:
                raise RuntimeError('Owned rehearsal server stopped')
            request = urllib.request.Request(base+path, data=None if data is None else json.dumps(data).encode(), headers={'Content-Type': 'application/json'}, method='GET' if data is None else 'POST')
            with urllib.request.urlopen(request, timeout=30) as response:
                return json.load(response)
        def run(team):
            began = time.perf_counter()
            draft = call('/api/preview', {'input': f'{team} E 2 2 2 2'})['draft']
            accepted = call('/api/run', {'draft_id': draft['id'], 'submission': draft})
            for _ in range(1000):
                record = call('/api/runs/'+accepted['run_id'])
                if record['status'] == 'complete':
                    return {'team': team, 'median': record['result']['median_arrivals'], 'start_to_complete_ms': round((time.perf_counter()-began)*1000, 2), 'recipe': record['result']['recipe'], 'course': record['result']['course']['id']}
                assert record['status'] != 'failed', record
                time.sleep(.02)
            raise RuntimeError('Ordinary run did not complete during preparation')
        try:
            for _ in range(100):
                try:
                    call('/api/health')
                    break
                except OSError:
                    time.sleep(.025)
            original = call('/api/state')
            initial = call('/api/settings/maps/prepare')['pool']
            began = time.perf_counter()
            job = call('/api/settings/maps/prepare', {'count': 1})['job']
            print('Real preparation queued; checking two ordinary runs concurrently.', flush=True)
            with ThreadPoolExecutor(max_workers=2) as workers:
                runs = list(workers.map(run, [1, 2]))
            statuses = []
            for _ in range(1200):
                current = call('/api/settings/maps/prepare')
                status = current['job']['status']
                if not statuses or statuses[-1] != status:
                    statuses.append(status)
                    print('Preparation status:', status, current['job']['message'], flush=True)
                if status in ['complete', 'failed', 'cancelled']:
                    break
                time.sleep(.2)
            assert current['job']['id'] == job['id']
            assert current['job']['status'] == 'complete', current
            assert current['job']['accepted'] == current['job']['completed'] == 1
            assert current['pool']['total'] == initial['total']+1
            unchanged = call('/api/state')
            assert unchanged['settings']['courses'] == original['settings']['courses']
            replacement = call('/api/settings/maze', {'team': 6})['settings']
            for i in range(5):
                assert replacement['courses'][i] == original['settings']['courses'][i]
            new = replacement['courses'][5]
            assert new['id'] not in [c['id'] for c in original['settings']['courses']]
            assert new['qualification']['status'] == 'qualified'
            result = {'engine_fingerprint': new['qualification']['fingerprint'], 'requested': 1, 'accepted': 1, 'rejected': current['job']['rejected'], 'preparation_ms': round((time.perf_counter()-began)*1000, 2), 'observed_statuses': statuses, 'pool_before': initial, 'pool_after': current['pool'], 'ordinary_runs_during_preparation': runs, 'assignments_unchanged_before_explicit_action': True, 'only_selected_team_replaced': True, 'new_course': new, 'external_network_needed': False}
            Path(args.output).write_text(json.dumps(result, ensure_ascii=False, indent=2)+'\n')
            print(json.dumps({k: v for k, v in result.items() if k != 'new_course'}, indent=2), flush=True)
        finally:
            if process.poll() is None:
                process.terminate()
                process.wait(timeout=5)


if __name__ == '__main__':
    main()
