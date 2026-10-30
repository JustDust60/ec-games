#!/usr/bin/env python3
"""Independently recompute native qualification matrices and certificate predicates.

Artifact integrity and finite qualification predicates are distinct from classroom
or user acceptance. No engine helpers or stored genomes are used.
"""
import argparse
import gzip
import hashlib
import itertools
import json
import math
from pathlib import Path
import statistics
from geometry import inspect_geometry, slow_arrival_proof

FIELDS = ('mutation', 'selection', 'echo', 'pace')
PHYSICAL = ('width', 'height', 'start', 'target', 'target_radius', 'walls', 'runes', 'food', 'hunger', 'target_arrivals')
GEOMETRY = PHYSICAL[:-2]
BANDS = {'passing': (30, 44), 'middle': (45, 64), 'very_good': (65, 80)}


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--measurement', required=True, type=Path)
    parser.add_argument('--plan', required=True, type=Path)
    parser.add_argument('--check-client-sources', action='store_true')
    args = parser.parse_args()
    directory = args.measurement
    manifest = json.loads((directory / 'manifest.json').read_text())
    plan = json.loads(args.plan.read_text())
    assert manifest['plan'] == plan
    assert manifest['plan_sha256'] == hashlib.sha256(args.plan.read_bytes()).hexdigest()
    assert manifest['complete'] and manifest['owned_server_stopped']
    freeze = manifest['freeze']
    assert freeze.get('freeze_generation') == plan.get('freeze_generation') == 2
    assert freeze['coordinator_freeze_reference'] and freeze['binary_sha256'] == manifest['binary_sha256']
    assert freeze['signature_hash'] == digest(freeze['metadata']) == manifest['metadata_signature']
    if args.check_client_sources:
        for name, expected in manifest['client_sources'].items():
            assert hashlib.sha256(Path(__file__).with_name(name).read_bytes()).hexdigest() == expected
    with gzip.open(directory / 'audits.jsonl.gz', 'rt') as stream:
        rows = [json.loads(line) for line in stream]
    assert len(rows) == manifest['completed_audits']
    starts = freeze['metadata']['qualification_starts']
    assert starts == plan['starts'] and len(starts) == 3
    seen = set()
    physical = set()
    summaries = []
    expected_recipes = set(itertools.product((1, 2, 3), repeat=4))
    calculations = 0
    timing_events = []
    for row in rows:
        assert 'request_error' not in row
        identity = (row['family'], row['map_seed'])
        assert identity not in seen
        seen.add(identity)
        if plan['phase'] == 'admission':
            assert identity not in {(item['family'], item['seed']) for item in plan['forbidden_map_ids']}
        assert 0 <= row['started_ms'] < row['finished_ms']
        assert math.isclose(row['finished_ms'] - row['started_ms'], row['request_ms'], abs_tol=1e-5)
        timing_events.extend([(row['started_ms'], 1), (row['finished_ms'], -1)])
        request, response = row['request'], row['response']
        assert type(response['accepted']) is bool and type(response['initial_bands_complete']) is bool
        assert request['family'] == row['family'] and request['seed'] == row['map_seed']
        assert request['controller'] == plan['controller'] and request['qualify'] and not request['replay']
        assert response['engine_fingerprint'] == freeze['metadata']['engine_fingerprint']
        assert response['engine_version'] == freeze['metadata']['engine_version']
        assert response['budgets'] == freeze['metadata']['budgets'] and response['budgets']['population'] == 80
        assert response['controller']['kind'] == plan['controller']
        course = response['course']
        assert course['family'] == row['family'] and course['seed'] == row['map_seed']
        inspected = json.loads((directory / f"course-{row['family']}-{row['map_seed']}.json").read_text())
        assert digest({key: inspected[key] for key in PHYSICAL}) == digest({key: course[key] for key in PHYSICAL})
        geometry_hash = digest({key: course[key] for key in GEOMETRY})
        actual_geometry = inspect_geometry(course)
        geometry_predicate = (actual_geometry['connected']
            and actual_geometry['physical_shortest'] <= freeze['metadata']['budgets']['horizon']
            and actual_geometry['dead_ends'] >= 3)
        if plan['phase'] == 'qualification':
            assert geometry_hash not in physical, 'Duplicate physical problem within fixed cohort'
            physical.add(geometry_hash)
        evidence = response['evidence']
        unscored_geometry_rejection = 'development_starts' not in evidence
        if unscored_geometry_rejection:
            assert not geometry_predicate and not response['accepted'] and evidence['recipes'] == []
            assert course['qualification']['starts_tested'] == 0
        else:
            assert evidence['development_starts'] == starts
        assert evidence['geometry']['connected'] == actual_geometry['connected']
        assert evidence['geometry']['shortest'] == actual_geometry['physical_shortest']
        observed = set()
        profiles = [dict() for _ in starts]
        for entry in evidence['recipes']:
            recipe = tuple(entry['recipe'][field] for field in FIELDS)
            assert recipe in expected_recipes and recipe not in observed
            observed.add(recipe)
            assert len(entry['medians']) == len(entry['repeats']) == 3
            for index, counts in enumerate(entry['repeats']):
                assert len(counts) == 3 and all(type(count) is int and 0 <= count <= 80 for count in counts)
                assert sorted(counts)[1] == entry['medians'][index]
                profiles[index][recipe] = sorted(counts)[1]
        if request['full_menu'] and not unscored_geometry_rejection:
            assert observed == expected_recipes
        counts = [sum(score >= 30 for score in profile.values()) for profile in profiles]
        count_predicate = all(count >= 3 for count in counts)
        slow_proof = slow_arrival_proof(evidence)
        native_predicate = count_predicate and slow_proof['slow_feasible'] and geometry_predicate
        assert response['accepted'] == native_predicate, 'Native acceptance disagrees with independent counts/geometry/slow proof'
        band_counts = [{label: sum(lo <= score <= hi for score in profile.values())
                        for label, (lo, hi) in BANDS.items()} for profile in profiles]
        default_bands = all(band_counts[0].values())
        assert response['initial_bands_complete'] == default_bands
        if response['accepted']:
            certificate = course['qualification']
            assert certificate['status'] == 'qualified'
            assert certificate['fingerprint'] == freeze['metadata']['engine_fingerprint']
            assert certificate['version'] == freeze['metadata']['engine_version']
            assert certificate['controller'] == plan['controller']
            assert certificate['hunger'] == 'normal' and certificate['target'] == 30
            assert certificate['starts'] == starts and certificate['starts_tested'] == 3
            assert certificate['required_passing'] == 3
            assert certificate['audited_recipes'] == len(observed)
            assert certificate['passing_per_start'] == counts
            assert certificate['minimum_passing'] == min(counts)
            assert certificate['passing_recipes'] == min(counts)
            assert certificate['stable_recipes'] == sum(sum(profile[recipe] >= 30 for profile in profiles) >= 2 for recipe in observed)
            assert certificate['weak_recipes'] == sum(any(profile[recipe] < 30 for profile in profiles) for recipe in observed)
            assert certificate['budgets'] == freeze['metadata']['budgets']
            assert type(certificate['slow_feasible']) is bool
            assert certificate['slow_feasible'] == slow_proof['slow_feasible'] is True
            assert certificate['generator_profile'] == freeze['selected_generator_profile']
            for field in ('physical_shortest', 'dead_ends', 'room_edges', 'room_route'):
                assert certificate[field] == actual_geometry[field]
            assert evidence['geometry']['connected'] == actual_geometry['connected']
            assert evidence['geometry']['shortest'] == actual_geometry['physical_shortest']
        requirement = next((item for item in plan.get('maps', [])
                            if (item['family'], item['seed']) == identity), {})
        requirements_pass = native_predicate and (default_bands or not requirement.get('requires_default_bands', False))
        calculations += len(observed) * 3
        summaries.append({'family': row['family'], 'seed': row['map_seed'], 'accepted': response['accepted'],
            'reason': response['reason'], 'recipes_audited': len(observed),
            'profiles_evaluated': 0 if unscored_geometry_rejection else 3,
            'unscored_geometry_rejection': unscored_geometry_rejection,
            'passing_per_start': [] if unscored_geometry_rejection else counts,
            'bands_per_start': [] if unscored_geometry_rejection else band_counts, 'default_bands_complete': default_bands,
            'required_predicates_pass': requirements_pass, 'geometry_sha256': geometry_hash,
            'independent_geometry': actual_geometry, 'retained_slow_arrival_proof': slow_proof,
            'preparation_request_ms': row['request_ms']})
    if plan['phase'] == 'qualification':
        assert seen == {(item['family'], item['seed']) for item in plan['maps']}
    else:
        admission = plan['admission']
        required = admission['required_per_family']
        targets = ({family: required for family in admission['families']} if type(required) is int else required)
        selected = []
        forbidden = set(plan['forbidden_geometry_hashes'])
        decisions = {(item['family'], item['seed']): item for item in manifest['admission_decisions']}
        assert set(decisions) == seen
        for family in admission['families']:
            candidates = sorted((row for row in summaries if row['family'] == family), key=lambda row: row['seed'])
            if targets[family] == 0:
                assert not candidates
                continue
            assert [row['seed'] for row in candidates] == list(range(admission['first_seed'], max(row['seed'] for row in candidates) + 1))
            accepted = []
            for row in candidates:
                decision = decisions[(family, row['seed'])]
                admitted = row['accepted'] and row['geometry_sha256'] not in forbidden
                assert decision['admitted'] == admitted and decision['geometry_sha256'] == row['geometry_sha256']
                if admitted:
                    forbidden.add(row['geometry_sha256'])
                    accepted.append(row)
            assert len(accepted) == targets[family]
            selected.extend({'family': family, 'seed': row['seed']} for row in accepted)
        assert manifest['selected_maps'] == selected
    active = peak = 0
    for _at, change in sorted(timing_events):
        active += change
        peak = max(peak, active)
    assert active == 0 and 1 <= peak <= plan['maximum_concurrency'] <= 6
    result = {'phase': plan['phase'], 'artifact_integrity_verified': True, 'outcomes_verified': False,
        'verifier_source_sha256': {name: hashlib.sha256(Path(__file__).with_name(name).read_bytes()).hexdigest()
            for name in ('verify-audits.py', 'geometry.py')},
        'audits': len(rows), 'actual_three_repeat_calculations': calculations,
        'actual_repeat_evolutions': calculations * 3, 'cases': summaries,
        'maximum_concurrent_audits': peak,
        'median_preparation_request_ms': statistics.median(row['request_ms'] for row in rows),
        'maximum_preparation_request_ms': max(row['request_ms'] for row in rows),
        'fixed_cohort_predicates_pass': all(row['required_predicates_pass'] for row in summaries)
            if plan['phase'] == 'qualification' else None,
        'native_rejections': sum(not row['accepted'] for row in summaries)}
    (directory / 'verified-summary.json').write_text(json.dumps(result, indent=2) + '\n')
    print(json.dumps({key: result[key] for key in ('artifact_integrity_verified', 'audits', 'actual_three_repeat_calculations',
        'fixed_cohort_predicates_pass', 'native_rejections', 'outcomes_verified')}))


if __name__ == '__main__':
    main()
