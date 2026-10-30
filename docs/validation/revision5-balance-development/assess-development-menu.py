#!/usr/bin/env python3
"""Apply the unchanged frozen ranking rules to a declared DEVELOPMENT menu."""
import argparse
from collections import defaultdict
from functools import lru_cache
import gzip
import hashlib
import itertools
import json
from pathlib import Path

FIELDS = ('mutation', 'selection', 'echo', 'pace')
BANDS = {'passing': (30, 44), 'middle': (45, 64), 'very_good': (65, 80)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--measurement', type=Path, required=True)
    parser.add_argument('--protocol', type=Path, required=True)
    args = parser.parse_args()
    manifest = json.loads((args.measurement / 'manifest.json').read_text())
    plan = manifest['plan']
    protocol = json.loads(args.protocol.read_text())
    assert manifest['complete'] and manifest['owned_server_stopped']
    assert plan['phase'] == 'development'
    assert plan['ranking_rules'] == protocol['ranking']
    assert plan['original_protocol_sha256'] == hashlib.sha256(args.protocol.read_bytes()).hexdigest()
    rules = protocol['ranking']
    with gzip.open(args.measurement / 'records.jsonl.gz', 'rt') as stream:
        rows = [json.loads(line) for line in stream]
    identities = {(m['family'], m['seed']) for m in plan['matrix']['maps']}
    recipes = set(itertools.product((1, 2, 3), repeat=4))
    menus = defaultdict(dict)
    for row in rows:
        identity = (row['family'], row['map_seed'])
        assert identity in identities and row['starts'] in plan['starts']
        key = (*identity, tuple(row['starts']))
        recipe = tuple(row['recipe'][f] for f in FIELDS)
        assert recipe not in menus[key]
        counts = [r['arrivals'] for r in row['result']['repeats']]
        assert len(counts) == 3 and all(type(n) is int and 0 <= n <= 80 for n in counts)
        assert sorted(counts)[1] == row['result']['median_arrivals']
        menus[key][recipe] = sorted(counts)[1]
    assert len(rows) == len(identities) * len(plan['starts']) * 81
    assert len(menus) == len(identities) * len(plan['starts'])
    assert all(set(menu) == recipes for menu in menus.values())
    best = {key: max(menu.values()) for key, menu in menus.items()}

    @lru_cache(None)
    def support(a, b, family):
        by_map = defaultdict(list)
        for key, menu in menus.items():
            if key[0] == family and menu[a] - menu[b] >= rules['minimum_advantage'] and menu[a] >= best[key] - rules['maximum_gap_from_case_best']:
                by_map[key[1]].append({'starts': list(key[2]), 'winner': menu[a], 'other': menu[b], 'case_best': best[key]})
        return [{'seed': seed, 'triplets': cases} for seed, cases in sorted(by_map.items()) if len(cases) >= rules['support_triplets_per_map']]

    reversals = []
    strongest = []
    for left, right in itertools.combinations(sorted({i[0] for i in identities}), 2):
        compared = [menu for key, menu in menus.items() if key[0] in (left, right)]
        candidates = []
        for a, b in itertools.permutations(sorted(recipes), 2):
            forward, reverse = support(a, b, left), support(b, a, right)
            if forward and reverse:
                candidates.append((min(len(forward), len(reverse)), len(forward) + len(reverse), a, b))
            if min(len(forward), len(reverse)) < rules['support_maps_per_family']:
                continue
            dominators = [other for other in recipes if other not in (a, b) and all(menu[other] >= max(menu[a], menu[b]) for menu in compared)]
            if dominators and rules['exclude_third_recipe_pair_dominators']:
                continue
            reversals.append({'family_a': left, 'recipe_a': list(a), 'support_a': forward, 'family_b': right, 'recipe_b': list(b), 'support_b': reverse})
        candidates.sort(key=lambda x: (-x[0], -x[1], x[2], x[3]))
        strongest.append({'families': [left, right], 'best_support': [{'recipe_a': list(a), 'recipe_b': list(b), 'support_counts': [len(support(a,b,left)), len(support(b,a,right))]} for _, _, a, b in candidates[:3]]})
    near = [list(r) for r in sorted(recipes) if all(menu[r] >= best[key] - rules['maximum_gap_from_case_best'] for key, menu in menus.items())]
    cases = [{'family': key[0], 'seed': key[1], 'starts': list(key[2]), 'passing_recipes': sum(n >= 30 for n in menu.values()), 'bands': {name: sum(lo <= n <= hi for n in menu.values()) for name, (lo, hi) in BANDS.items()}, 'case_best': best[key]} for key, menu in sorted(menus.items())]
    coverage = all(c['passing_recipes'] >= plan['minimum_passing_per_case'] for c in cases)
    ranking = (bool(reversals) or not rules['require_some_cross_family_reversal']) and (not near or not rules['exclude_universal_near_best_complete_recipe'])
    result = {'phase': 'development', 'scope': 'Fixed consumed maps; unchanged original clauses; never held-out acceptance or a certificate.', 'outcomes_verified': False, 'ranking_rules': rules, 'records': len(rows), 'cases': cases, 'minimum_passing_requirement_met': coverage, 'ranking_requirement_met': ranking, 'development_predicates_pass': coverage and ranking, 'cross_family_reversals': reversals, 'strongest_support': strongest, 'universal_near_best_complete_recipes': near, 'case_best_learning_envelopes': {field: [level for level in (1,2,3) if all(any(r[index] == level and score == best[key] for r, score in menu.items()) for key, menu in menus.items())] for index, field in enumerate(FIELDS[:2])}}
    (args.measurement / 'development-assessment.json').write_text(json.dumps(result, indent=2)+'\n')
    print(json.dumps({k: result[k] for k in ('records','minimum_passing_requirement_met','ranking_requirement_met','development_predicates_pass')}))


if __name__ == '__main__':
    main()
