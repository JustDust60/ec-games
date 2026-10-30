#!/usr/bin/env python3
"""Bounded, metadata-checked real HTTP measurement of bats candidates.

No external/live-server option is provided. Every invocation owns an ephemeral
loopback server and preserves completed records if a later request fails.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
import gzip
import hashlib
import itertools
import json
from pathlib import Path
import signal
import socket
import statistics
import subprocess
import threading
import time
import urllib.error
import urllib.request

FIELDS = ('mutation', 'selection', 'echo', 'pace')
FAMILIES = ('corridors', 'branches', 'foraging')
PHYSICAL = ('width', 'height', 'start', 'target', 'target_radius', 'walls', 'runes', 'food', 'hunger', 'target_arrivals')


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def save(path, value):
    temporary = path.with_suffix(path.suffix + '.tmp')
    temporary.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n')
    temporary.replace(path)


def value_at(value, path):
    for part in path.split('.'):
        value = value[part]
    return value


def cases_for(plan):
    cases = plan.get('cases', [])
    if 'matrix' in plan:
        matrix = plan['matrix']
        recipes = (list(itertools.product((1, 2, 3), repeat=4))
                   if matrix['recipes'] == 'all' else matrix['recipes'])
        cases = cases + [{**course, 'id': f"{course['family']}-{course['seed']}-{''.join(map(str, recipe))}",
                          'recipe': recipe} for course in matrix['maps'] for recipe in recipes]
    if not cases:
        raise ValueError('The plan contains no cases')
    keys = []
    for case in cases:
        if case['family'] not in FAMILIES or type(case['seed']) is not int or not 0 <= case['seed'] < 2**32:
            raise ValueError('Invalid family/map seed')
        if len(case['recipe']) != 4 or any(type(x) is not int or x not in (1, 2, 3) for x in case['recipe']):
            raise ValueError('Every recipe must contain four levels in 1..3')
        keys.append((case['family'], case['seed'], tuple(case['recipe'])))
    if len(keys) != len(set(keys)):
        raise ValueError('Duplicate map/recipe case in plan')
    return cases


def summarize(rows, bands, target):
    groups = {}
    for row in rows:
        key = (row['arm'], row['family'], row['map_seed'], tuple(row['starts']))
        groups.setdefault(key, []).append(row)
    cases = []
    for (arm, family, seed, starts), values in groups.items():
        scores = [row['result']['median_arrivals'] for row in values]
        counts = {name: sum(bounds[0] <= score <= bounds[1] for score in scores)
                  for name, bounds in bands.items()}
        cases.append({'arm': arm, 'family': family, 'seed': seed, 'starts': list(starts),
                      'observed_recipes': len(values), 'complete_menu': len(values) == 81,
                      'zero': scores.count(0), 'passing_recipes': sum(score >= target for score in scores),
                      'bands': counts, 'best': max(scores),
                      'median_request_ms': statistics.median(row['request_ms'] for row in values),
                      'maximum_request_ms': max(row['request_ms'] for row in values),
                      'hard_run_limit_exceeded': sum(row['request_ms'] > 10_000 for row in values)})
    return {'records': len(rows), 'cases': cases, 'outcomes_verified': False,
            'scope': 'Observed finite cases; partial menus do not certify classroom default/grade guarantees.'}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--binary', required=True, type=Path)
    parser.add_argument('--app-root', required=True, type=Path)
    parser.add_argument('--plan', required=True, type=Path)
    parser.add_argument('--output', required=True, type=Path)
    parser.add_argument('--max-cases', type=int, default=24, help='Deliberate work bound; default 24 actual three-repeat calculations')
    parser.add_argument('--timeout', type=float, default=30, help='Per-request transport timeout; not classroom latency acceptance')
    parser.add_argument('--freeze', type=Path, help='Coordinator-approved frozen metadata; mandatory outside development')
    args = parser.parse_args()
    plan = json.loads(args.plan.read_text())
    phase = plan['phase']
    if phase not in ('development', 'qualification', 'evaluation'):
        parser.error('Unknown measurement phase')
    freeze = json.loads(args.freeze.read_text()) if args.freeze else None
    if plan.get('template_only'):
        parser.error('A preregistration template cannot launch measurements')
    if phase != 'development' and (not freeze or freeze.get('freeze_generation') != 2 or plan.get('freeze_generation') != 2):
        parser.error('Second-freeze measurements require a matching freeze generation 2')
    if phase != 'development' and (not freeze or not freeze.get('coordinator_freeze_reference')):
        parser.error('Non-development measurement requires the coordinator-approved freeze')
    cases = cases_for(plan)
    starts = plan['starts']
    if not starts or any(len(s) != 3 or any(type(x) is not int or not 0 <= x < 2**64 for x in s) for s in starts):
        parser.error('Starts must contain declared three-seed triplets')
    if len({tuple(s) for s in starts}) != len(starts):
        parser.error('Duplicate start triplets')
    arms = plan['arms']
    if not arms or len({arm['id'] for arm in arms}) != len(arms):
        parser.error('Arms must be present and uniquely identified')
    for arm in arms:
        if {'family', 'seed', 'recipe', 'seeds', 'replay', 'inspect_only', 'qualify', 'generation'} & arm['request'].keys():
            parser.error('Arm options cannot override case identity, starts or measurement mode')
    total = len(cases) * len(starts) * len(arms)
    if args.max_cases < 1 or total > args.max_cases:
        parser.error(f'Plan requires {total} calculations, exceeding --max-cases {args.max_cases}')
    if not 0 < args.timeout <= 600:
        parser.error('Timeout must be in (0,600] seconds')
    concurrency = plan.get('execution', {}).get('maximum_concurrency', 1)
    if type(concurrency) is not int or not 1 <= concurrency <= 6:
        parser.error('Maximum concurrency must be an integer in 1..6')
    binary = args.binary.resolve()
    binary_hash = hashlib.sha256(binary.read_bytes()).hexdigest()
    if freeze and freeze['binary_sha256'] != binary_hash:
        parser.error('Binary does not match the acknowledged freeze')
    output = args.output.resolve()
    output.mkdir(parents=True, exist_ok=False)
    manifest = {'phase': phase, 'created_at_utc': datetime.now(timezone.utc).isoformat(),
                'binary_sha256': binary_hash, 'client_sha256': hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
                'plan_sha256': hashlib.sha256(args.plan.read_bytes()).hexdigest(), 'plan': plan,
                'freeze': freeze, 'expected_records': total, 'completed_records': 0,
                'complete': False, 'outcomes_verified': False, 'server_log_local_only': True, 'signatures': {},
                'execution': {'maximum_concurrency': concurrency, 'maximum_inflight_observed': 0,
                              'timing_origin': 'Campaign-local monotonic milliseconds'}}
    save(output / 'manifest.json', manifest)
    with socket.socket() as probe:
        probe.bind(('127.0.0.1', 0))
        port = probe.getsockname()[1]
    if port == 3000:
        raise RuntimeError('Refusing the user launch port')
    base = f'http://127.0.0.1:{port}'
    rows = []
    process = None
    def interrupted(_number, _frame):
        raise KeyboardInterrupt
    signal.signal(signal.SIGTERM, interrupted)
    with (output / 'server.log').open('w') as log, gzip.open(output / 'records.jsonl.gz', 'wt', encoding='utf-8') as journal:
        try:
            process = subprocess.Popen([str(binary), '--bind', f'127.0.0.1:{port}'], cwd=args.app_root,
                                       stdin=subprocess.DEVNULL, stdout=log, stderr=log)
            def call(body=None, path='/api/bats/experiment'):
                if process.poll() is not None:
                    raise RuntimeError('Owned measurement server exited')
                request = urllib.request.Request(base + path, data=None if body is None else json.dumps(body).encode(),
                                                 headers={'Content-Type': 'application/json'},
                                                 method='GET' if body is None else 'POST')
                with urllib.request.urlopen(request, timeout=args.timeout) as response:
                    return json.load(response)
            for _attempt in range(150):
                try:
                    call(path='/api/health')
                    break
                except OSError:
                    if process.poll() is not None:
                        raise RuntimeError('Owned measurement server failed during startup')
                    time.sleep(.03)
            else:
                raise RuntimeError('Owned measurement server did not become ready')
            jobs = []
            for arm in arms:
                signature = None
                inspected_courses = {}
                for case in cases:
                    identity = (case['family'], case['seed'])
                    if identity not in inspected_courses:
                        inspected = call({**arm['request'], 'family': case['family'], 'seed': case['seed'],
                                          'recipe': dict(zip(FIELDS, case['recipe'])), 'inspect_only': True})
                        if inspected['course']['family'] != case['family'] or inspected['course']['seed'] != case['seed']:
                            raise ValueError('Inspected course changed requested family/seed')
                        current = {key: inspected.get(key) for key in ('engine_version', 'engine_fingerprint', 'budgets', 'levels', 'qualification_starts', 'search')}
                        if not current['engine_fingerprint']:
                            raise ValueError('Actual engine fingerprint is absent')
                        for path, expected in arm.get('expect', {}).items():
                            if value_at(inspected, path) != expected:
                                raise ValueError(f'Actual inspect metadata differs for {path}')
                        if signature is None:
                            signature = current
                            manifest['signatures'][arm['id']] = {'metadata': current, 'sha256': digest(current)}
                            save(output / 'manifest.json', manifest)
                            if freeze and freeze['signature_hash'] != digest(current):
                                raise ValueError('Actual metadata differs from frozen signature')
                        elif signature != current:
                            raise ValueError('Candidate metadata changed within arm')
                        inspected_courses[identity] = inspected['course']
                        save(output / f"course-{arm['id']}-{case['family']}-{case['seed']}.json", inspected['course'])
                    for seeds in starts:
                        jobs.append((arm, case, seeds, inspected_courses[identity], signature))
            campaign_start = time.perf_counter()
            inflight = {'active': 0, 'peak': 0}
            inflight_lock = threading.Lock()
            def calculate(job):
                arm, case, seeds, _course, _signature = job
                request = {**arm['request'], 'family': case['family'], 'seed': case['seed'],
                           'recipe': dict(zip(FIELDS, case['recipe'])), 'seeds': seeds, 'replay': False}
                raw = {'arm': arm['id'], 'case_id': case['id'], 'family': case['family'],
                       'map_seed': case['seed'], 'starts': seeds, 'recipe': request['recipe'], 'request': request}
                error = None
                with inflight_lock:
                    begin = time.perf_counter()
                    inflight['active'] += 1
                    inflight['peak'] = max(inflight['peak'], inflight['active'])
                try:
                    raw['result'] = call(request)['result']
                except Exception as caught:
                    error = caught
                    raw['request_error'] = {'type': type(caught).__name__}
                    if isinstance(caught, urllib.error.HTTPError):
                        raw['request_error'].update(status=caught.code,
                            body=caught.read().decode(errors='replace')[:2000])
                finally:
                    with inflight_lock:
                        finished = time.perf_counter()
                        inflight['active'] -= 1
                    raw.update(request_ms=(finished - begin) * 1000,
                               started_ms=(begin - campaign_start) * 1000,
                               finished_ms=(finished - campaign_start) * 1000)
                return raw, error
            with ThreadPoolExecutor(max_workers=concurrency) as executor:
                for offset in range(0, len(jobs), concurrency):
                    batch = {executor.submit(calculate, job): job for job in jobs[offset:offset + concurrency]}
                    failures = []
                    for future in as_completed(batch):
                        arm, case, seeds, course, signature = batch[future]
                        raw, error = future.result()
                        journal.write(json.dumps(raw, ensure_ascii=False, separators=(',', ':')) + '\n')
                        journal.flush()
                        if error is not None:
                            failures.append(error)
                            continue
                        result, request = raw['result'], raw['request']
                        try:
                            if result['controller']['kind'] != arm['request']['controller'] or result['recipe'] != request['recipe'] or result['seeds'] != seeds:
                                raise ValueError('Result changed controller/recipe/starts')
                            repeats = result['repeats']
                            if len(repeats) != 3 or [item['seed'] for item in repeats] != seeds:
                                raise ValueError('Result changed the three requested repeats')
                            counts = [item['arrivals'] for item in repeats]
                            if any(type(count) is not int or not 0 <= count <= 80 for count in counts) or statistics.median(counts) != result['median_arrivals']:
                                raise ValueError('Counts/median do not describe three real 80-bat repeats')
                            if result['budgets']['population'] != 80 or result['budgets'] != signature['budgets'] or result['engine_fingerprint'] != signature['engine_fingerprint'] or result['engine_version'] != signature['engine_version']:
                                raise ValueError('Result changed actual engine/budgets')
                            progress = result['progress']
                            observed = {(item['repeat'], item['generation']): item['arrivals'] for item in progress}
                            required = {(repeat, generation) for repeat in range(3) for generation in range(1, result['budgets']['generations'] + 1)}
                            if len(progress) != len(required) or set(observed) != required:
                                raise ValueError('Progress does not contain every actual repeat/generation')
                            if any(observed[(repeat, result['budgets']['generations'])] != counts[repeat] for repeat in range(3)):
                                raise ValueError('Final progress and actual repeat counts disagree')
                            if digest({key: result['course'][key] for key in PHYSICAL}) != digest({key: course[key] for key in PHYSICAL}):
                                raise ValueError('Result changed physical course')
                            if phase == 'development':
                                if 'expected_median' in case and case['expected_median'] != result['median_arrivals']:
                                    raise ValueError('Historical reference median was not reproduced')
                                if 'expected_repeats' in case and case['expected_repeats'] != counts:
                                    raise ValueError('Historical reference repeats were not reproduced')
                            rows.append(raw)
                            manifest['completed_records'] = len(rows)
                            save(output / 'summary.json', summarize(rows, plan['bands'], plan['target']))
                            save(output / 'manifest.json', manifest)
                            print(json.dumps({'phase': phase, 'arm': arm['id'], 'case': case['id'],
                                              'median': result['median_arrivals'], 'completed': len(rows), 'total': total}), flush=True)
                        except Exception as error:
                            failures.append(error)
                    manifest['execution']['maximum_inflight_observed'] = inflight['peak']
                    save(output / 'manifest.json', manifest)
                    if failures:
                        raise failures[0]
            manifest['complete'] = len(rows) == total
        except BaseException as error:
            manifest['failure_type'] = type(error).__name__
            if isinstance(error, urllib.error.HTTPError):
                manifest['http_status'] = error.code
                manifest['http_error'] = error.read().decode(errors='replace')[:2000]
            save(output / 'manifest.json', manifest)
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
            save(output / 'manifest.json', manifest)
    print(json.dumps({'complete': manifest['complete'], 'records': len(rows), 'outcomes_verified': False}), flush=True)


if __name__ == '__main__':
    main()
