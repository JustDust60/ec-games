#!/usr/bin/env python3
"""Recompute frozen admission/evaluation predicates from committed raw evidence."""
import gzip
import hashlib
import itertools
import json
from pathlib import Path
import statistics
from calibrate import FAMILIES, FIELDS, assess, digest, geometry


def read_json(path):
    return json.loads(path.read_text())


def read_rows(path):
    with gzip.open(path, 'rt', encoding='utf-8') as stream:
        return [json.loads(line) for line in stream]


def main():
    root = Path(__file__).resolve().parent
    plan_path = root / 'evaluation-plan.json'
    plan = read_json(plan_path)
    freeze = read_json(root / 'frozen-evaluation-manifest.json')
    assert freeze['preregistered_plan_sha256'] == hashlib.sha256(plan_path.read_bytes()).hexdigest()
    assert freeze['engine_fingerprint'] == plan['semantic_source_fingerprint']
    assert freeze['binary_sha256'] == plan['executable_sha256']
    assert freeze['evaluation_starts'] == plan['evaluation_start_triplets']
    assert digest(freeze['signature']) == freeze['signature_hash']
    assert not {seed for starts in freeze['qualification_starts'] for seed in starts} & {
        seed for starts in freeze['evaluation_starts'] for seed in starts}
    audit_path = root / 'frozen-admission/audits.jsonl.gz'
    assert freeze['admission_evidence_sha256'] == hashlib.sha256(audit_path.read_bytes()).hexdigest()
    audits = read_rows(audit_path)
    expected_recipes = set(itertools.product(range(1, 4), repeat=4))
    by_map = {}
    for audit in audits:
        course = audit['course']
        key = (course['family'], course['seed'])
        assert key not in by_map
        by_map[key] = audit
        recipes = audit['evidence']['recipes']
        if not recipes:
            assert audit['accepted'] is False
            continue
        assert len(recipes) == 81
        assert {tuple(row['recipe'][field] for field in FIELDS) for row in recipes} == expected_recipes
        assert audit['evidence']['development_starts'] == freeze['qualification_starts']
        for row in recipes:
            assert len(row['repeats']) == len(row['medians']) == 3
            assert all(len(repeats) == 3 and statistics.median(repeats) == median
                       for repeats, median in zip(row['repeats'], row['medians']))
        passing = [sum(row['medians'][i] >= 30 for row in recipes) for i in range(3)]
        stable = sum(sum(score >= 30 for score in row['medians']) >= 2 for row in recipes)
        weak = sum(any(score < 30 for score in row['medians']) for row in recipes)
        assert audit['accepted'] == (min(passing) >= 8 and stable >= 12 and weak >= 6)
        assert course['qualification']['fingerprint'] == freeze['engine_fingerprint']
    selected = []
    for family in FAMILIES:
        seeds = sorted(seed for f, seed in by_map if f == family)
        assert seeds == list(range(plan['admission']['first_seed'], max(seeds) + 1))
        assert max(seeds) <= plan['admission']['last_seed']
        first = [seed for seed in seeds if by_map[(family, seed)]['accepted']][:3]
        assert len(first) == 3
        selected.extend({'family': family, 'seed': seed} for seed in first)
    assert freeze['evaluation_maps'] == selected
    qualified = {(row['family'], row['seed']): row['qualification'] for row in freeze['qualified_maps']}
    for item in selected:
        key = (item['family'], item['seed'])
        assert qualified[key] == by_map[key]['course']['qualification']
    evaluation = root / 'frozen-evaluation'
    manifest = read_json(evaluation / 'manifest.json')
    assert manifest['complete'] and manifest['maps'] == selected
    assert manifest['freeze'] == freeze and manifest['signature_hash'] == freeze['signature_hash']
    records = read_rows(evaluation / 'records.jsonl.gz')
    assert len(records) == 9 * 81 * 3
    observed_cases = set()
    for row in records:
        assert row['controller'] == freeze['controller']
        assert len(row['repeats']) == 3
        assert [repeat['seed'] for repeat in row['repeats']] == row['starts']
        assert statistics.median(repeat['arrivals'] for repeat in row['repeats']) == row['median']
        assert row['starts'] in freeze['evaluation_starts']
        observed_cases.add((row['family'], row['map_seed'], tuple(row['starts'])))
    assert len(observed_cases) == 27
    new_geometry = []
    for item in selected:
        course = read_json(evaluation / f"course-{item['family']}-{item['seed']}.json")
        new_geometry.append(digest(geometry(course)))
    assert len(set(new_geometry)) == 9
    assert not set(new_geometry) & set(freeze['development_geometry_hashes'])
    assessment = assess(records, 'evaluation')
    assert assessment == read_json(evaluation / 'summary.json')['assessment']
    assert assessment['passed']
    print(json.dumps({'raw_admission_audits': len(audits), 'selected_maps': len(selected),
                      'actual_runs': len(records), 'repeat_evolutions': len(records) * 3,
                      'registered_predicates_passed': assessment['passed'],
                      'global_product_and_teacher_trial_outcomes_verified': False}))


if __name__ == '__main__':
    main()
