#!/usr/bin/env python3
"""Explain a frozen ranking result without changing its preregistered thresholds."""
import argparse
from collections import defaultdict
import functools
import gzip
import itertools
import json
from pathlib import Path

FIELDS = ('mutation', 'selection', 'echo', 'pace')
FAMILIES = ('corridors', 'branches', 'foraging')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--measurement', required=True, type=Path)
    parser.add_argument('--protocol', required=True, type=Path)
    args = parser.parse_args()
    protocol = json.loads(args.protocol.read_text())
    rules = protocol['ranking']
    with gzip.open(args.measurement / 'records.jsonl.gz', 'rt') as stream:
        rows = [json.loads(line) for line in stream]
    menus = defaultdict(dict)
    for row in rows:
        key = (row['family'], row['map_seed'], tuple(row['starts']))
        r = tuple(row['recipe'][field] for field in FIELDS)
        menus[key][r] = row['result']['median_arrivals']
    recipes = sorted(itertools.product((1, 2, 3), repeat=4))
    assert len(menus) == 27 and all(set(menu) == set(recipes) for menu in menus.values())
    best = {key: max(menu.values()) for key, menu in menus.items()}
    @functools.lru_cache(None)
    def support(a, b, family):
        by_map = defaultdict(list)
        for key, menu in menus.items():
            if key[0] != family:
                continue
            advantage = menu[a] - menu[b]
            gap = best[key] - menu[a]
            if advantage >= rules['minimum_advantage'] and gap <= rules['maximum_gap_from_case_best']:
                by_map[key[1]].append({'starts': list(key[2]), 'winner': menu[a], 'other': menu[b],
                    'case_best': best[key], 'advantage': advantage, 'gap_from_best': gap})
        return [{'seed': seed, 'supporting_triplets': cases} for seed, cases in sorted(by_map.items())
                if len(cases) >= rules['support_triplets_per_map']]
    def explain(left, right, a, b):
        forward, reverse = support(a, b, left), support(b, a, right)
        compared = [menu for key, menu in menus.items() if key[0] in (left, right)]
        dominators = [other for other in recipes if other not in (a, b)
            and all(menu[other] >= max(menu[a], menu[b]) for menu in compared)]
        excluded = []
        for family, witnesses in [(left, forward), (right, reverse)]:
            if len(witnesses) < rules['support_maps_per_family']:
                excluded.append(f'{family}: {len(witnesses)} supported maps; requires {rules["support_maps_per_family"]}')
        if dominators:
            excluded.append('A third complete recipe is never worse than either selected recipe across both families')
        return {'family_a': left, 'recipe_a': dict(zip(FIELDS, a)), 'support_a': forward,
            'family_b': right, 'recipe_b': dict(zip(FIELDS, b)), 'support_b': reverse,
            'support_counts': [len(forward), len(reverse)],
            'third_recipe_dominators': [dict(zip(FIELDS, r)) for r in dominators],
            'excluded_by': excluded, 'passes_original_gate': not excluded}
    results = []
    for left, right in itertools.combinations(FAMILIES, 2):
        candidates = []
        for a, b in itertools.permutations(recipes, 2):
            first, second = len(support(a, b, left)), len(support(b, a, right))
            if first and second:
                candidates.append((a, b, first, second))
        candidates.sort(key=lambda item: (-min(item[2:]), -sum(item[2:]), item[0], item[1]))
        supported = [item for item in candidates if min(item[2:]) >= rules['support_maps_per_family']]
        supported_explanations = [explain(left, right, item[0], item[1]) for item in supported]
        matched = {}
        for index, field in enumerate(FIELDS):
            choice = next((item for item in candidates if item[0][index] != item[1][index]
                           and all(item[0][other] == item[1][other] for other in range(4) if other != index)), None)
            matched[field] = explain(left, right, choice[0], choice[1]) if choice else None
        results.append({'family_a': left, 'family_b': right,
            'pairs_with_some_two_triplet_support_in_both_directions': len(candidates),
            'pairs_meeting_two_maps_each_before_dominator_filter': len(supported),
            'pairs_meeting_all_original_clauses': sum(item['passes_original_gate'] for item in supported_explanations),
            'strongest_complete_recipe_witnesses': [explain(left, right, item[0], item[1]) for item in candidates[:3]],
            'all_pairs_meeting_support_before_dominator_filter': supported_explanations,
            'strongest_matched_single_choice_witnesses': matched})
    output = {'scope': 'Diagnostics on the unchanged frozen cohort; thresholds are not relaxed and no new acceptance is claimed.',
        'outcomes_verified': False, 'ranking_rules': rules, 'family_pairs': results}
    (args.measurement / 'ranking-diagnostics.json').write_text(json.dumps(output, indent=2) + '\n')
    print(json.dumps({'family_pairs': [{key: pair[key] for key in ('family_a', 'family_b',
        'pairs_with_some_two_triplet_support_in_both_directions', 'pairs_meeting_two_maps_each_before_dominator_filter',
        'pairs_meeting_all_original_clauses')} for pair in results], 'thresholds_unchanged': True}))


if __name__ == '__main__':
    main()
