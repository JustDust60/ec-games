#!/usr/bin/env python3
"""Check every newly measured B-only row and unchanged M2/M3 numeric controls."""
import argparse
from collections import defaultdict
import gzip
import hashlib
import itertools
import json
from pathlib import Path
import statistics

FIELDS = ('mutation', 'selection', 'echo', 'pace')
PHYSICAL = ('width', 'height', 'start', 'target', 'target_radius', 'walls', 'runes', 'food', 'hunger', 'target_arrivals')


def key(row):
    return row['family'], row['map_seed'], tuple(row['starts']), tuple(row['recipe'][f] for f in FIELDS)


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def load(path):
    with gzip.open(path, 'rt') as stream:
        return [json.loads(line) for line in stream]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--measurement', required=True, type=Path)
    parser.add_argument('--historical', required=True, type=Path)
    args = parser.parse_args()
    folder = args.measurement
    manifest = json.loads((folder/'manifest.json').read_text())
    plan = manifest['plan']
    assert manifest['complete'] and manifest['owned_server_stopped']
    assert manifest['completed_records'] == manifest['expected_records'] == 2187
    assert manifest['binary_sha256'] == plan['candidate']['binary_sha256']
    assert manifest['execution']['maximum_inflight_observed'] == 4
    assert len(plan['arms']) == 1 and plan['arms'][0]['id'] == 'late_m1_gentle'
    rows = load(folder/'records.jsonl.gz')
    historical_rows = load(args.historical)
    historical = {key(row): row for row in historical_rows}
    expected = {(m['family'], m['seed'], tuple(starts), recipe)
                for m in plan['matrix']['maps'] for starts in plan['starts']
                for recipe in itertools.product((1, 2, 3), repeat=4)}
    assert len(expected) == len(rows) == len(historical) == 2187
    assert {key(row) for row in rows} == set(historical) == expected
    numeric_controls = 0
    prefix_checks = 0
    source_counts = defaultdict(int)
    courses = {}
    for row in rows:
        result = row['result']
        reference = historical[key(row)]['result']
        assert row['arm'] == result['breeding']['profile'] == 'late_m1_gentle'
        assert result['engine_fingerprint'] == plan['candidate']['engine_fingerprint']
        assert result['engine_version'] == plan['candidate']['version']
        assert result['recipe'] == row['recipe'] == row['request']['recipe']
        assert result['seeds'] == row['starts'] == row['request']['seeds']
        assert row['request']['generator'] == 'regular_foraging'
        assert row['request']['search'] == {'generations': 128, 'horizon': 192, 'breeding': 'late_m1_gentle', 'breeding_proof': False}
        assert result['target_arrivals'] == 30
        assert result['controller']['kind'] == 'recurrent' and result['controller']['hidden_units'] == 4
        budgets = result['budgets']
        assert budgets['generations'] == 128 and budgets['horizon'] == 192 and budgets['population'] == 80
        assert budgets['start_spread'] == 0 and all(abs(a-b) < 1e-6 for a,b in zip(budgets['mutation_floor'], [.05,.5,1]))
        course = result['course']
        assert course['hunger']['limit'] == 180
        assert course['qualification']['generator_profile'] == 'regular_foraging'
        identity = row['family'], row['map_seed']
        physical = {field: course[field] for field in PHYSICAL}
        assert physical == {field: reference['course'][field] for field in PHYSICAL}
        if identity in courses:
            assert courses[identity] == physical
        else:
            courses[identity] = physical
        assert result['traits'] == reference['traits'] and budgets == reference['budgets']
        counts = [repeat['arrivals'] for repeat in result['repeats']]
        assert len(counts) == 3 and all(type(n) is int and 0 <= n <= 80 for n in counts)
        assert statistics.median(counts) == result['median_arrivals']
        assert [repeat['seed'] for repeat in result['repeats']] == row['starts']
        progress = result['progress']
        assert len(progress) == 384
        assert {(p['repeat'],p['generation']) for p in progress} == set(itertools.product(range(3),range(1,129)))
        assert [p for p in progress if p['generation'] <= 96] == [p for p in reference['progress'] if p['generation'] <= 96]
        prefix_checks += 1
        assert all(next(p['arrivals'] for p in progress if p['repeat'] == i and p['generation'] == 128) == counts[i] for i in range(3))
        assert result['final_origins'] == [{'repeat': i, 'counts': {'elite': 1, 'crossover': 79}} for i in range(3)]
        breeding = result['breeding']
        assert breeding['late_start_generation'] == 96 and breeding['final_breeding_generation'] == 127
        assert breeding['late_gentle_m1_enabled'] and not breeding['late_parent_a_enabled']
        assert breeding['parent_pool_size'] == {1:40,2:20,3:8}[row['recipe']['selection']]
        assert breeding['gentle_effective_for_this_choice'] == (row['recipe']['mutation'] == 1)
        schedule = breeding['schedule']
        assert [s['generation'] for s in schedule] == [1,96,127]
        assert all(s['effective_chance'] == s['original_chance'] and not s['single_parent'] for s in schedule[:2])
        if row['recipe']['mutation'] == 1:
            assert abs(schedule[-1]['effective_chance']-.03) < 1e-6
        else:
            assert all(s['effective_chance'] == s['original_chance'] and not s['single_parent'] for s in schedule)
            for field in ('repeats','progress','budgets','traits'):
                assert result[field] == reference[field], (key(row),field)
            numeric_controls += 1
            source_counts[reference['engine_fingerprint']] += 1
    assert numeric_controls == 1458 and prefix_checks == 2187 and len(courses) == 9
    summary = {'phase':'development', 'scope':'All2187 results newly measured. Historical rows are numeric/source invariance checks only, never reused measurements or recertification.',
               'records':len(rows), 'population_evaluation_slots_in_declared_budget': len(rows)*3*128*80,
               'reused_measurement_records':0, 'prefix96_full_progress_checks':prefix_checks,
               'unchanged_M2_M3_literal_repeat_progress_budget_trait_checks':numeric_controls,
               'historical_control_sources':dict(source_counts), 'physical_course_and_trait_checks':len(rows),
               'journal_sha256':digest(folder/'records.jsonl.gz'), 'historical_journal_sha256':digest(args.historical),
               'client_sha256':digest(Path(__file__)), 'metadata_raw_counts_and_progress_valid':True,
               'outcomes_verified':False}
    (folder/'numeric-validation.json').write_text(json.dumps(summary,indent=2)+'\n')
    print(json.dumps(summary))


if __name__ == '__main__':
    main()
