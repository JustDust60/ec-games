#!/usr/bin/env python3
"""Recompute a complete measurement's provenance and counts from its raw journal.

This verifies a measurement artifact, not classroom readiness or teacher outcomes.
"""
import argparse
from collections import defaultdict
import gzip
import hashlib
import itertools
import json
import math
from pathlib import Path
import statistics

FIELDS = ('mutation', 'selection', 'echo', 'pace')
PHYSICAL = ('width', 'height', 'start', 'target', 'target_radius', 'walls', 'runes', 'food', 'hunger', 'target_arrivals')


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--measurement', required=True, type=Path)
    parser.add_argument('--plan', required=True, type=Path)
    parser.add_argument('--client', type=Path, help='Optional exact measured client source version')
    args = parser.parse_args()
    directory = args.measurement
    manifest = json.loads((directory / 'manifest.json').read_text())
    plan = json.loads(args.plan.read_text())
    if plan['phase'] != 'development':
        assert plan.get('freeze_generation') == manifest['freeze'].get('freeze_generation') == 2
    assert manifest['plan'] == plan
    assert manifest['plan_sha256'] == hashlib.sha256(args.plan.read_bytes()).hexdigest()
    if 'candidate' in plan:
        assert manifest['binary_sha256'] == plan['candidate']['binary_sha256']
    if args.client:
        assert manifest['client_sha256'] == hashlib.sha256(args.client.read_bytes()).hexdigest()
    assert manifest['complete'] and manifest['owned_server_stopped']
    with gzip.open(directory / 'records.jsonl.gz', 'rt') as stream:
        rows = [json.loads(line) for line in stream]
    assert len(rows) == manifest['expected_records'] == manifest['completed_records']
    arms = {arm['id']: arm for arm in plan['arms']}
    cases = list(plan.get('cases', []))
    if 'matrix' in plan:
        matrix = plan['matrix']
        recipes = (itertools.product((1, 2, 3), repeat=4)
                   if matrix['recipes'] == 'all' else matrix['recipes'])
        recipes = list(recipes)
        cases.extend({**course, 'recipe': recipe}
                     for course in matrix['maps'] for recipe in recipes)
    expected_cases = {(arm, case['family'], case['seed'], tuple(starts), tuple(case['recipe']))
                      for arm in arms for case in cases for starts in plan['starts']}
    declared_cases = {(case['family'], case['seed'], tuple(case['recipe'])): case for case in cases}
    assert len(expected_cases) == manifest['expected_records']
    observed = set()
    grouped = defaultdict(list)
    for row in rows:
        arm = arms[row['arm']]
        signature = manifest['signatures'][row['arm']]
        assert signature['sha256'] == digest(signature['metadata'])
        key = (row['arm'], row['family'], row['map_seed'], tuple(row['starts']),
               tuple(row['recipe'][field] for field in FIELDS))
        assert key not in observed
        observed.add(key)
        request = row['request']
        assert request['controller'] == arm['request']['controller']
        assert request['family'] == row['family'] and request['seed'] == row['map_seed']
        assert request['recipe'] == row['recipe'] and request['seeds'] == row['starts']
        assert row['starts'] in plan['starts']
        for field, expected in arm['request'].items():
            assert request[field] == expected
        result = row['result']
        assert result['controller']['kind'] == request['controller']
        assert result['recipe'] == row['recipe'] and result['seeds'] == row['starts']
        repeats = result['repeats']
        assert len(repeats) == 3 and [item['seed'] for item in repeats] == row['starts']
        counts = [item['arrivals'] for item in repeats]
        assert all(type(value) is int and 0 <= value <= 80 for value in counts)
        assert sorted(counts)[1] == result['median_arrivals']
        declared_case = declared_cases[(row['family'], row['map_seed'], tuple(row['recipe'][field] for field in FIELDS))]
        if 'expected_repeats' in declared_case:
            assert counts == declared_case['expected_repeats']
        if 'expected_median' in declared_case:
            assert result['median_arrivals'] == declared_case['expected_median']
        metadata = signature['metadata']
        assert result['engine_fingerprint'] == metadata['engine_fingerprint']
        assert result['engine_version'] == metadata['engine_version']
        assert result['budgets'] == metadata['budgets'] and result['budgets']['population'] == 80
        for path, expected in arm.get('expect', {}).items():
            actual = {**metadata, **result}
            for part in path.split('.'):
                actual = actual[part]
            assert actual == expected, f'Observed metadata differs for {path}'
        course = json.loads((directory / f"course-{row['arm']}-{row['family']}-{row['map_seed']}.json").read_text())
        assert course['family'] == row['family'] and course['seed'] == row['map_seed']
        assert digest({key: course[key] for key in PHYSICAL}) == digest({key: result['course'][key] for key in PHYSICAL})
        generations = result['budgets']['generations']
        progress = {(item['repeat'], item['generation']): item['arrivals'] for item in result['progress']}
        assert len(progress) == len(result['progress']) == generations * 3
        assert set(progress) == {(repeat, generation) for repeat in range(3) for generation in range(1, generations + 1)}
        assert [progress[(repeat, generations)] for repeat in range(3)] == counts
        grouped[(row['arm'], row['family'], row['map_seed'], tuple(row['starts']))].append(row)
    assert observed == expected_cases, 'Journal does not contain the exact declared cases'
    if 'execution' in manifest:
        execution = manifest['execution']
        assert execution['maximum_concurrency'] == plan.get('execution', {}).get('maximum_concurrency', 1)
        events = []
        for row in rows:
            assert 0 <= row['started_ms'] < row['finished_ms']
            assert math.isclose(row['finished_ms'] - row['started_ms'], row['request_ms'], abs_tol=1e-5)
            events.extend([(row['started_ms'], 1), (row['finished_ms'], -1)])
        active = peak = 0
        for _at, change in sorted(events):
            active += change
            peak = max(peak, active)
        assert active == 0 and peak == execution['maximum_inflight_observed']
        assert 1 <= peak <= execution['maximum_concurrency'] <= 6
    summary = json.loads((directory / 'summary.json').read_text())
    assert summary['records'] == len(rows) and not summary['outcomes_verified']
    assert len(summary['cases']) == len(grouped)
    for case in summary['cases']:
        group = grouped[(case['arm'], case['family'], case['seed'], tuple(case['starts']))]
        scores = [row['result']['median_arrivals'] for row in group]
        assert case['observed_recipes'] == len(group)
        assert case['complete_menu'] == (len(group) == 81)
        assert case['zero'] == scores.count(0)
        assert case['passing_recipes'] == sum(score >= plan['target'] for score in scores)
        assert case['best'] == max(scores)
        assert case['median_request_ms'] == statistics.median(row['request_ms'] for row in group)
        assert case['maximum_request_ms'] == max(row['request_ms'] for row in group)
        assert case['hard_run_limit_exceeded'] == sum(row['request_ms'] > 10_000 for row in group)
        assert case['bands'] == {name: len([score for score in scores if bounds[0] <= score <= bounds[1]]) for name, bounds in plan['bands'].items()}
    print(json.dumps({'records_verified': len(rows), 'repeat_evolutions': len(rows) * 3,
                      'metadata_and_actual_progress_verified': True,
                      'exact_client_hash_checked': bool(args.client),
                      'classroom_and_teacher_outcomes_verified': False}))


if __name__ == '__main__':
    main()
