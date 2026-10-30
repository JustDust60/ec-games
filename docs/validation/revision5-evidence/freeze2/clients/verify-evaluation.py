#!/usr/bin/env python3
"""Assess the preregistered frozen independent cohort from literal public results."""
import argparse
from collections import defaultdict
import gzip
import hashlib
import itertools
import json
from pathlib import Path

FIELDS = ('mutation', 'selection', 'echo', 'pace')
GEOMETRY = ('width', 'height', 'start', 'target', 'target_radius', 'walls', 'runes', 'food')
BANDS = {'passing': (30, 44), 'middle': (45, 64), 'very_good': (65, 80)}


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def recipe(value):
    return tuple(value[field] for field in FIELDS)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ('measurement', 'plan', 'protocol', 'admission'):
        parser.add_argument('--' + name, required=True, type=Path)
    args = parser.parse_args()
    manifest = json.loads((args.measurement / 'manifest.json').read_text())
    plan, protocol = json.loads(args.plan.read_text()), json.loads(args.protocol.read_text())
    assert plan.get('freeze_generation') == protocol.get('freeze_generation') == 2
    admission = json.loads((args.admission / 'manifest.json').read_text())
    assert manifest['complete'] and manifest['owned_server_stopped']
    assert manifest['plan'] == plan and plan['phase'] == 'evaluation'
    assert plan['evaluation_protocol_sha256'] == hashlib.sha256(args.protocol.read_bytes()).hexdigest()
    assert plan['admission_manifest_sha256'] == hashlib.sha256((args.admission / 'manifest.json').read_bytes()).hexdigest()
    assert admission['complete'] and admission['owned_server_stopped']
    assert admission['plan']['cohort_role'] == 'independent'
    assert admission['plan']['original_protocol_sha256'] == plan['evaluation_protocol_sha256']
    for field in ('families', 'first_seed', 'last_seed', 'required_per_family'):
        assert admission['plan']['admission'][field] == protocol['heldout_admission'][field]
    assert manifest['binary_sha256'] == admission['binary_sha256'] == protocol['binary_sha256']
    assert manifest['freeze'] == admission['freeze']
    assert manifest['freeze'].get('freeze_generation') == 2
    assert manifest['freeze']['source_commit'] == protocol['source_commit']
    assert manifest['freeze']['metadata']['engine_fingerprint'] == protocol['source_fingerprint']
    assert plan['starts'] == protocol['evaluation_starts'] and len(plan['starts']) == 3
    assert not set(protocol['forbidden_start_seeds']).intersection(value for starts in plan['starts'] for value in starts)
    selected = admission['selected_maps']
    declared_defaults_path = args.plan.with_name('admission-defaults.json')
    assert hashlib.sha256(declared_defaults_path.read_bytes()).hexdigest() == plan['admission_defaults_sha256']
    declared_defaults = {(item['family'], item['seed']): item
        for item in json.loads(declared_defaults_path.read_text())['defaults']}
    assert plan['matrix']['maps'] == selected and plan['matrix']['recipes'] == 'all'
    assert len(selected) == 9
    assert all(sum(item['family'] == family for item in selected) == 3 for family in ('corridors', 'branches', 'foraging'))
    with gzip.open(args.admission / 'audits.jsonl.gz', 'rt') as stream:
        audits = {(item['family'], item['map_seed']): item['response'] for item in map(json.loads, stream)}
    admitted = {(item['family'], item['seed']) for item in selected}
    assert set(declared_defaults) == admitted
    defaults = {}
    for identity in admitted:
        audit = audits[identity]
        assert audit['accepted']
        passing = [item for item in audit['evidence']['recipes'] if item['medians'][0] >= 30]
        chosen = min(passing, key=lambda item: (-item['medians'][0], recipe(item['recipe'])))
        defaults[identity] = recipe(chosen['recipe'])
        assert recipe(declared_defaults[identity]['recipe']) == defaults[identity]
        assert declared_defaults[identity]['admission_default_median'] == chosen['medians'][0]
        assert declared_defaults[identity]['admission_default_repeats'] == chosen['repeats'][0]
    with gzip.open(args.measurement / 'records.jsonl.gz', 'rt') as stream:
        rows = [json.loads(line) for line in stream]
    expected = set(itertools.product((1, 2, 3), repeat=4))
    assert len(rows) == 9 * 81 * 3
    index, by_map = defaultdict(dict), defaultdict(dict)
    for row in rows:
        identity = (row['family'], row['map_seed'])
        assert identity in admitted and row['starts'] in plan['starts']
        key = (*identity, tuple(row['starts']))
        r = recipe(row['recipe'])
        assert r not in index[key]
        assert digest({field: row['result']['course'][field] for field in GEOMETRY}) == digest({field: audits[identity]['course'][field] for field in GEOMETRY})
        counts = [item['arrivals'] for item in row['result']['repeats']]
        assert len(counts) == 3 and sorted(counts)[1] == row['result']['median_arrivals']
        index[key][r] = row
        by_map[identity][tuple(row['starts'])] = index[key]
    assert len(index) == 27 and all(set(menu) == expected for menu in index.values())
    scores = {key: {r: row['result']['median_arrivals'] for r, row in menu.items()} for key, menu in index.items()}
    best = {key: max(menu.values()) for key, menu in scores.items()}
    cases = []
    for key, menu in index.items():
        values = scores[key]
        default = menu[defaults[key[:2]]]
        band_counts = {label: sum(lo <= score <= hi for score in values.values()) for label, (lo, hi) in BANDS.items()}
        cases.append({'family': key[0], 'seed': key[1], 'starts': list(key[2]),
            'passing_recipes': sum(score >= 30 for score in values.values()),
            'zero_recipes': sum(score == 0 for score in values.values()), 'bands': band_counts,
            'missing_bands': [label for label, count in band_counts.items() if count == 0],
            'admission_default': default['recipe'], 'default_median': default['result']['median_arrivals'],
            'default_repeats': [item['arrivals'] for item in default['result']['repeats']],
            'default_passed': default['result']['median_arrivals'] >= 30})
    ranking = protocol['ranking']
    advantage, gap = ranking['minimum_advantage'], ranking['maximum_gap_from_case_best']
    universal = [list(r) for r in sorted(expected) if all(menu[r] == best[key] for key, menu in scores.items())]
    near = [list(r) for r in sorted(expected) if all(menu[r] >= best[key] - gap for key, menu in scores.items())]
    def support(a, b, family):
        examples = []
        for identity, profiles in by_map.items():
            if identity[0] != family:
                continue
            checked = []
            for starts in profiles:
                key = (*identity, starts)
                if scores[key][a] - scores[key][b] >= advantage and scores[key][a] >= best[key] - gap:
                    checked.append(list(starts))
            if len(checked) >= ranking['support_triplets_per_map']:
                examples.append({'seed': identity[1], 'starts': checked})
        return examples
    reversals = []
    for left, right in itertools.combinations(('corridors', 'branches', 'foraging'), 2):
        compared = [menu for key, menu in scores.items() if key[0] in (left, right)]
        found = None
        for a, b in itertools.permutations(sorted(expected), 2):
            forward, reverse = support(a, b, left), support(b, a, right)
            if min(len(forward), len(reverse)) < ranking['support_maps_per_family']:
                continue
            dominators = [other for other in expected if other not in (a, b)
                and all(menu[other] >= max(menu[a], menu[b]) for menu in compared)]
            if dominators:
                continue
            found = {'family_a': left, 'recipe_a': list(a), 'support_a': forward,
                     'family_b': right, 'recipe_b': list(b), 'support_b': reverse}
            break
        if found:
            reversals.append(found)
    coverage = all(case['passing_recipes'] >= protocol['minimum_passing_per_case'] for case in cases)
    ranking_pass = (bool(reversals) or not ranking['require_some_cross_family_reversal']) and (
        not near or not ranking['exclude_universal_near_best_complete_recipe'])
    result = {'artifact_integrity_verified': True, 'outcomes_verified': False,
        'scope': 'Finite preregistered independent cases; default failures on these new starts are reported, not hidden.',
        'records': len(rows), 'maps': len(selected), 'map_start_cases': len(cases), 'cases': cases,
        'minimum_passing_requirement_met': coverage, 'ranking_requirement_met': ranking_pass,
        'independent_evaluation_predicates_pass': coverage and ranking_pass,
        'default_passed_cases': sum(case['default_passed'] for case in cases),
        'default_failed_cases': [case for case in cases if not case['default_passed']],
        'missing_band_cases': [case for case in cases if case['missing_bands']],
        'top_region_cross_family_reversals': reversals, 'universal_exact_best_recipes': universal,
        'universal_near_best_recipes': near}
    (args.measurement / 'assessment.json').write_text(json.dumps(result, indent=2) + '\n')
    print(json.dumps({key: result[key] for key in ('records', 'maps', 'minimum_passing_requirement_met',
        'ranking_requirement_met', 'default_passed_cases', 'independent_evaluation_predicates_pass', 'outcomes_verified')}))


if __name__ == '__main__':
    main()
