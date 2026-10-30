#!/usr/bin/env python3
"""Audit generated candidates through the real public qualification endpoint.

A candidate flag is independently checked against all raw repeats. Early geometry
rejections are recorded without inventing recipe outcomes. A bounded ascending
seed stream selects the first accepted maps, never favorable evaluation scores.
"""
import argparse
import concurrent.futures
import hashlib
import itertools
import json
from pathlib import Path
import socket
import statistics
import subprocess
import time
import urllib.request
from calibrate import FAMILIES, FIELDS, atomic_json, digest, geometry


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--binary', type=Path, required=True)
    parser.add_argument('--app-root', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--fingerprint', required=True)
    parser.add_argument('--controller', choices=['rules', 'recurrent'], default='rules')
    parser.add_argument('--map', action='append', dest='maps', help='FAMILY:SEED; audit every declared map')
    parser.add_argument('--family', action='append', choices=FAMILIES)
    parser.add_argument('--seed-begin', type=int)
    parser.add_argument('--seed-end', type=int)
    parser.add_argument('--accept-per-family', type=int)
    parser.add_argument('--workers', type=int, choices=[1, 2, 3], default=2)
    parser.add_argument('--phase', choices=['development', 'frozen-admission'], default='development')
    parser.add_argument('--freeze', type=Path)
    args = parser.parse_args()
    freeze = json.loads(args.freeze.read_text()) if args.freeze else None
    if args.phase != 'development' and not freeze:
        parser.error('Frozen admission requires the recorded freeze manifest')
    binary_hash = hashlib.sha256(args.binary.read_bytes()).hexdigest()
    if freeze and (freeze['controller'] != args.controller
                   or freeze['engine_fingerprint'] != args.fingerprint
                   or freeze['binary_sha256'] != binary_hash):
        parser.error('Controller, fingerprint or executable differ from the frozen artifact')
    if bool(args.maps) == bool(args.family):
        parser.error('Declare either explicit maps or a bounded family/seed stream')
    if args.family and (args.seed_begin is None or args.seed_end is None or not args.accept_per_family
                        or not 0 <= args.seed_begin <= args.seed_end <= 2**32 - 1):
        parser.error('A seed stream needs valid inclusive bounds and an acceptance count')
    maps = []
    for value in args.maps or []:
        family, seed = value.split(':', 1)
        if family not in FAMILIES or not 0 <= int(seed) <= 2**32 - 1:
            parser.error('Invalid explicit map')
        maps.append((family, int(seed)))
    if len(maps) != len(set(maps)):
        parser.error('Duplicate explicit map')
    output = args.output.resolve()
    output.mkdir(parents=True, exist_ok=False)
    manifest = {'phase': args.phase, 'controller': args.controller,
                'binary_sha256': binary_hash,
                'client_sha256': hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
                'engine_fingerprint': args.fingerprint, 'workers': args.workers,
                'timing': 'Contended preparation requests; not standalone run latency.',
                'maps': [{'family': f, 'seed': s} for f, s in maps],
                'families': args.family, 'seed_bounds_inclusive': [args.seed_begin, args.seed_end],
                'accept_per_family': args.accept_per_family,
                'selection': 'First accepted seeds in ascending order; concurrent extras retained.',
                'complete': False, 'outcomes_verified': False}
    atomic_json(output / 'manifest.json', manifest)
    with socket.socket() as listener:
        listener.bind(('127.0.0.1', 0))
        port = listener.getsockname()[1]
    base = f'http://127.0.0.1:{port}'
    summaries = []
    with (output / 'server.log').open('w') as log:
        process = subprocess.Popen([str(args.binary.resolve()), '--bind', f'127.0.0.1:{port}'],
                                   cwd=args.app_root, stdout=log, stderr=log)
        def call(path, body=None):
            if process.poll() is not None:
                raise RuntimeError('Owned server exited')
            request = urllib.request.Request(base + path,
                data=None if body is None else json.dumps(body).encode(),
                headers={'Content-Type': 'application/json'}, method='GET' if body is None else 'POST')
            with urllib.request.urlopen(request, timeout=300) as response:
                return json.load(response)
        def audit(family, seed):
            inspected = call('/api/bats/experiment', {'controller': args.controller, 'family': family,
                'seed': seed, 'recipe': dict.fromkeys(FIELDS, 2), 'inspect_only': True})
            if inspected['engine_fingerprint'] != args.fingerprint:
                raise RuntimeError('Candidate engine fingerprint changed')
            if freeze:
                signature = {'version': inspected['engine_version'], 'fingerprint': inspected['engine_fingerprint'],
                    'budgets': inspected['budgets'], 'levels': inspected['levels'],
                    'qualification_starts': inspected['qualification_starts']}
                if digest(signature) != freeze['signature_hash']:
                    raise RuntimeError('Actual candidate metadata differs from the freeze')
            begin = time.perf_counter()
            value = call('/api/bats/experiment', {'controller': args.controller, 'family': family,
                'seed': seed, 'recipe': dict.fromkeys(FIELDS, 2), 'qualify': True})
            atomic_json(output / f'{family}-{seed}.json', value)
            if digest(geometry(value['course'])) != digest(geometry(inspected['course'])):
                raise RuntimeError('Course geometry changed during qualification')
            evidence = value['evidence']
            recipes = evidence['recipes']
            row = {'family': family, 'seed': seed, 'accepted': value['accepted'],
                   'request_seconds': time.perf_counter() - begin,
                   'geometry_hash': digest(geometry(value['course']))}
            if recipes:
                expected_recipes = set(itertools.product(range(1, 4), repeat=4))
                actual = [tuple(item['recipe'][field] for field in FIELDS) for item in recipes]
                if len(actual) != 81 or set(actual) != expected_recipes:
                    raise RuntimeError('Incomplete or duplicate recipe matrix')
                if evidence['development_starts'] != inspected['qualification_starts']:
                    raise RuntimeError('Qualification starts changed')
                for item in recipes:
                    if len(item['medians']) != 3 or len(item['repeats']) != 3:
                        raise RuntimeError('Incomplete triplet evidence')
                    for median, repeats in zip(item['medians'], item['repeats']):
                        if len(repeats) != 3 or any(type(count) is not int or not 0 <= count <= 80 for count in repeats):
                            raise RuntimeError('Incomplete or invalid repeat counts')
                        if statistics.median(repeats) != median:
                            raise RuntimeError('Reported median differs from raw repeats')
                per = [sum(item['medians'][i] >= 30 for item in recipes) for i in range(3)]
                stable = sum(sum(score >= 30 for score in item['medians']) >= 2 for item in recipes)
                weak = sum(any(score < 30 for score in item['medians']) for item in recipes)
                qualified = stable >= 12 and min(per) >= 8 and weak >= 6
                if qualified != value['accepted']:
                    raise RuntimeError('Server admission flag differs from independently measured criteria')
                if value['course']['qualification']['fingerprint'] != args.fingerprint:
                    raise RuntimeError('Audit certificate fingerprint changed')
                row.update(stable=stable, passing_per_triplet=per, weak=weak)
            else:
                if value['accepted']:
                    raise RuntimeError('Accepted map has no measured recipe evidence')
                row.update(rejection_stage='geometry', reason=value['reason'], geometry=evidence['geometry'])
            print(json.dumps(row), flush=True)
            return row
        pool = None
        try:
            for _ in range(100):
                try:
                    call('/api/health')
                    break
                except OSError:
                    time.sleep(.025)
            else:
                raise RuntimeError('Owned server failed to start')
            pool = concurrent.futures.ThreadPoolExecutor(max_workers=args.workers)
            groups = [(None, maps)] if maps else [(family, [(family, seed) for seed in range(args.seed_begin, args.seed_end + 1)]) for family in args.family]
            selected = {}
            for family, candidates in groups:
                accepted = []
                for offset in range(0, len(candidates), args.workers):
                    jobs = [pool.submit(audit, *item) for item in candidates[offset:offset + args.workers]]
                    for job in jobs:
                        row = job.result()
                        summaries.append(row)
                        if row['accepted']:
                            accepted.append(row['seed'])
                    atomic_json(output / 'summary.json', {'records': summaries, 'selected': selected})
                    if family and len(accepted) >= args.accept_per_family:
                        break
                if family:
                    selected[family] = accepted[:args.accept_per_family]
                    if len(accepted) < args.accept_per_family:
                        raise RuntimeError(f'Bounded seed stream exhausted for {family}')
            atomic_json(output / 'summary.json', {'records': summaries, 'selected': selected})
            manifest.update(complete=True, audits=len(summaries), selected=selected)
            atomic_json(output / 'manifest.json', manifest)
        finally:
            if pool:
                pool.shutdown(wait=True, cancel_futures=True)
            if process.poll() is None:
                process.terminate()
                try:
                    process.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    process.kill()
                    process.wait()


if __name__ == '__main__':
    main()
