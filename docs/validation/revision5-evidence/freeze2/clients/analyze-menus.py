#!/usr/bin/env python3
"""Describe complete observed menus without importing engine code or issuing certificates."""
import argparse
from collections import defaultdict
import gzip
import itertools
import json
from pathlib import Path
import statistics

FIELDS = ('mutation', 'selection', 'echo', 'pace')
BANDS = {'passing': (30, 44), 'middle': (45, 64), 'very_good': (65, 80)}


def recipe(row):
    return tuple(row['recipe'][field] for field in FIELDS)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--measurement', required=True, type=Path)
    args = parser.parse_args()
    manifest = json.loads((args.measurement / 'manifest.json').read_text())
    assert manifest['complete'] and manifest['owned_server_stopped']
    with gzip.open(args.measurement / 'records.jsonl.gz', 'rt') as stream:
        rows = [json.loads(line) for line in stream]
    expected = set(itertools.product((1, 2, 3), repeat=4))
    groups = defaultdict(dict)
    for row in rows:
        key = (row['arm'], row['family'], row['map_seed'], tuple(row['starts']))
        assert recipe(row) not in groups[key]
        groups[key][recipe(row)] = row
    cases = []
    for (arm, family, seed, starts), menu in groups.items():
        assert set(menu) == expected
        values = list(menu.values())
        initial = {r: statistics.median(item['arrivals'] for item in row['result']['progress']
                                       if item['generation'] == 1) for r, row in menu.items()}
        scores = {r: row['result']['median_arrivals'] for r, row in menu.items()}
        benchmarks = {}
        for label, (lo, hi) in BANDS.items():
            choices = [r for r, score in scores.items() if lo <= score <= hi]
            if not choices:
                benchmarks[label] = None
                continue
            midpoint = (lo + hi) / 2
            chosen = min(choices, key=lambda r: (-scores[r] if label == 'very_good'
                                                else abs(scores[r] - midpoint), r))
            row = menu[chosen]
            benchmarks[label] = {'recipe': row['recipe'], 'median': scores[chosen],
                'repeats': [item['arrivals'] for item in row['result']['repeats']],
                'initial_repeats': [item['arrivals'] for item in row['result']['progress'] if item['generation'] == 1]}
        cases.append({'arm': arm, 'family': family, 'seed': seed, 'starts': list(starts),
            'recipes': len(menu), 'passing_recipes': sum(score >= 30 for score in scores.values()),
            'bands': {name: sum(lo <= score <= hi for score in scores.values()) for name, (lo, hi) in BANDS.items()},
            'benchmarks': benchmarks, 'median_initial_score': statistics.median(initial.values()),
            'median_final_score': statistics.median(scores.values()),
            'median_gain': statistics.median(scores[r] - initial[r] for r in menu),
            'improved_by_at_least_ten': sum(scores[r] - initial[r] >= 10 for r in menu),
            'median_calculation_ms': statistics.median(row['result']['elapsed_ms'] for row in values),
            'maximum_calculation_ms': max(row['result']['elapsed_ms'] for row in values),
            'by_choice': {field: {level: {'mean_median': statistics.mean(scores[r] for r in menu if r[i] == level),
                                         'passing': sum(scores[r] >= 30 for r in menu if r[i] == level),
                                         'best': max(scores[r] for r in menu if r[i] == level)}
                                  for level in (1, 2, 3)} for i, field in enumerate(FIELDS)}})
    # Descriptive matched single-choice reversals: the other three choices are identical.
    # Only the same arm and starts are compared; this is not a held-out acceptance predicate.
    reversals = {}
    for arm, starts in sorted({(key[0], key[3]) for key in groups}):
        cohort = {key: menu for key, menu in groups.items() if key[0] == arm and key[3] == starts}
        for i, field in enumerate(FIELDS):
            found = None
            for left, right in itertools.combinations(sorted(expected), 2):
                if left[i] == right[i] or any(left[j] != right[j] for j in range(4) if j != i):
                    continue
                positive, negative = [], []
                for key, menu in cohort.items():
                    a, b = menu[left]['result']['median_arrivals'], menu[right]['result']['median_arrivals']
                    best = max(row['result']['median_arrivals'] for row in menu.values())
                    entry = {'family': key[1], 'seed': key[2], 'left': a, 'right': b, 'case_best': best}
                    if a - b >= 5 and a >= best - 5:
                        positive.append(entry)
                    if b - a >= 5 and b >= best - 5:
                        negative.append(entry)
                if positive and negative:
                    found = {'left_recipe': dict(zip(FIELDS, left)), 'right_recipe': dict(zip(FIELDS, right)),
                             'left_near_best_wins': positive, 'right_near_best_wins': negative}
                    break
            reversals[f'{arm}:{starts}:{field}'] = found
    output = {'phase': manifest['phase'], 'binary_sha256': manifest['binary_sha256'], 'outcomes_verified': False,
              'scope': 'Descriptive finite measured menus; benchmarks are teacher-only and not native certificates.',
              'records': len(rows), 'cases': cases, 'matched_near_best_reversals': reversals}
    (args.measurement / 'menu-analysis.json').write_text(json.dumps(output, indent=2) + '\n')
    print(json.dumps({'records': len(rows), 'complete_menus': len(cases),
                      'matched_choice_reversals_found': sum(bool(value) for value in reversals.values()),
                      'outcomes_verified': False}))


if __name__ == '__main__':
    main()
