#!/usr/bin/env python3
"""Collect the fixed observational cases; preserve every returned native object."""
import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
import gzip
import hashlib
import itertools
import json
from pathlib import Path
import sys
import time

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent/'revision5-evidence'))
from owned_server import OwnedServer

FIELDS = ('mutation', 'selection', 'echo', 'pace')


def save(path, value):
    path.write_text(json.dumps(value, indent=2)+'\n')


def key(request):
    return (request['family'], request['seed'], tuple(request['seeds']), tuple(request['recipe'][k] for k in FIELDS))


def validate(row, plan):
    request, response = row['request'], row['response']
    result = response['result']
    assert result['engine_fingerprint'] == plan['candidate']['engine_fingerprint']
    assert result['engine_version'] == plan['candidate']['version']
    assert result['budgets']['generations'] == 128 and result['budgets']['population'] == 80 and result['budgets']['horizon'] == 192
    assert result['course']['qualification']['generator_profile'] == 'regular_foraging'
    assert result['course']['hunger']['limit'] == 180 and result['target_arrivals'] == 30
    assert result['seeds'] == request['seeds'] and result['recipe'] == request['recipe']
    counts = [r['arrivals'] for r in result['repeats']]
    assert len(counts) == 3 and all(type(n) is int and 0 <= n <= 80 for n in counts)
    assert sorted(counts)[1] == result['median_arrivals'] and len(result['progress']) == 384
    if not request['breeding_diagnostics']:
        assert 'breeding_diagnostics' not in response
        return
    diagnostic = response['breeding_diagnostics']
    assert diagnostic['schema'] == 'db2-breeding-diagnostic-v1'
    assert diagnostic['normal_flight_evaluations'] == 80*128*3
    assert diagnostic['extra_flight_evaluations'] == 1476 and diagnostic['normal_progress_matches']
    assert diagnostic['checkpoint_generations'] == plan['fixed_capture']['breeding_generations']
    assert diagnostic['child_indices'] == plan['fixed_capture']['child_indices']
    assert len(diagnostic['checkpoint_checks']) == 9 and all(c['matches'] for c in diagnostic['checkpoint_checks'])
    for check in diagnostic['checkpoint_checks']:
        for label, generation in (('current', check['generation']), ('next', check['next_generation'])):
            normal = next(p for p in result['progress'] if p['repeat'] == check['repeat'] and p['generation'] == generation)
            expected = {k: normal[k] for k in ('arrivals', 'best_distance')}
            assert check['actual_'+label] == check['saved_'+label] == expected
    samples = diagnostic['samples']
    expected = set(itertools.product(range(3), (32, 64, 96), (1, 20, 40, 79)))
    assert {(s['repeat'], s['generation'], s['child_index']) for s in samples} == expected and len(samples) == 36
    for sample in samples:
        assert sample['child_generation'] == sample['generation']+1
        a, b = [p['genome']['values'] for p in sample['parents']]
        crossed = sample['crossed']['genome']['values']
        child = sample['child']['genome']['values']
        split = sample['crossover_at']
        assert all(len(g) == 57 for g in (a, b, crossed, child))
        assert crossed == a[:split]+b[split:]
        changed = [i for i, (x, y) in enumerate(zip(crossed, child)) if x != y]
        assert changed == sample['changed_indices']
        assert sample['self_mating'] == (sample['parent_indices'][0] == sample['parent_indices'][1])
        assert sample['same_genome_parents'] == (a == b)
        assert all(rank < 20 for rank in sample['parent_ranks'])
        if a == b:
            assert sample['crossed']['flight'] == sample['parents'][0]['flight'] == sample['parents'][1]['flight']
        if not changed:
            assert sample['crossed']['flight'] == sample['child']['flight']


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ('binary', 'app-root', 'plan', 'output'):
        parser.add_argument('--'+name, required=True, type=Path)
    args = parser.parse_args()
    plan = json.loads(args.plan.read_text())
    assert plan['phase'] == 'development' and plan['candidate']
    assert hashlib.sha256(args.binary.read_bytes()).hexdigest() == plan['candidate']['binary_sha256']
    jobs = list(itertools.product(plan['maps'], plan['recipes'], plan['starts'], plan['arms']))
    assert len(jobs) == 36 and plan['execution']['maximum_concurrency'] == 4
    args.output.mkdir(exist_ok=False, parents=True)
    manifest = {'phase': 'development', 'plan': plan, 'plan_sha256': hashlib.sha256(args.plan.read_bytes()).hexdigest(),
                'client_sha256': hashlib.sha256(Path(__file__).read_bytes()).hexdigest(), 'complete': False,
                'completed_records': 0, 'outcomes_verified': False, 'server_log_local_only': True}
    save(args.output/'manifest.json', manifest)
    server = OwnedServer(args.binary, args.app_root, args.output/'server.log', request_timeout=60)
    rows, failures = [], []
    try:
        with server, gzip.open(args.output/'records.jsonl.gz', 'wt') as journal:
            def calculate(job):
                identity, recipe, starts, arm = job
                request = {**plan['common_request'], **identity, 'recipe': dict(zip(FIELDS, recipe)),
                           'seeds': starts, 'breeding_diagnostics': arm['breeding_diagnostics']}
                begin = time.perf_counter()
                try:
                    row = {'request': request, 'response': server.call(request)}
                except Exception as error:
                    row = {'request': request, 'error': {'type': type(error).__name__, 'http_status': getattr(error, 'code', None)}}
                row['request_ms'] = (time.perf_counter()-begin)*1000
                return row
            with ThreadPoolExecutor(max_workers=4) as workers:
                for future in as_completed([workers.submit(calculate, job) for job in jobs]):
                    row = future.result()
                    journal.write(json.dumps(row, separators=(',', ':'))+'\n');journal.flush()
                    rows.append(row)
                    manifest['completed_records'] += 1
                    try:
                        assert 'error' not in row
                        validate(row, plan)
                    except Exception as error:
                        failures.append({'request': row['request'], 'validation_error': type(error).__name__})
            by_case = {}
            for row in rows:
                by_case.setdefault(key(row['request']), {})[row['request']['breeding_diagnostics']] = row
            for case, arms in by_case.items():
                try:
                    assert set(arms) == {False, True}
                    for field in ('repeats', 'median_arrivals', 'progress', 'budgets', 'traits', 'course'):
                        assert arms[False]['response']['result'][field] == arms[True]['response']['result'][field]
                except Exception as error:
                    failures.append({'case': case, 'paired_error': type(error).__name__})
            manifest['validation_failures'] = failures
            assert not failures
            assert len(by_case) == 18
            manifest['plain_diagnostic_literal_result_pairs_match'] = 18
            manifest['complete'] = True
    finally:
        manifest['owned_server_stopped'] = server.stopped
        save(args.output/'manifest.json', manifest)
    print(json.dumps({'records': manifest['completed_records'], 'paired_matches': 18, 'complete': manifest['complete'], 'owned_server_stopped': server.stopped}))


if __name__ == '__main__':
    main()
