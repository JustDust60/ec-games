#!/usr/bin/env python3
"""Independently compare consumed development medians with prior published ranking code."""
import argparse
from collections import defaultdict
import gzip
import hashlib
import importlib.util
import itertools
import json
from pathlib import Path

FIELDS = ('mutation', 'selection', 'echo', 'pace')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--measurement', required=True, type=Path)
    parser.add_argument('--prior-analysis', required=True, type=Path)
    parser.add_argument('--protocol', required=True, type=Path)
    args = parser.parse_args()
    manifest = json.loads((args.measurement / 'manifest.json').read_text())
    plan = manifest['plan']
    claimed = json.loads((args.measurement / 'development-assessment.json').read_text())
    protocol = json.loads(args.protocol.read_text())
    assert manifest['complete'] and manifest['owned_server_stopped'] and plan['phase'] == 'development'
    assert plan['ranking_rules'] == protocol['ranking']
    assert plan['original_protocol_sha256'] == hashlib.sha256(args.protocol.read_bytes()).hexdigest()
    with gzip.open(args.measurement / 'records.jsonl.gz', 'rt') as stream:
        rows = [json.loads(line) for line in stream]
    menus = defaultdict(dict)
    converted = []
    for row in rows:
        counts = [item['arrivals'] for item in row['result']['repeats']]
        assert len(counts) == 3 and all(type(count) is int and 0 <= count <= 80 for count in counts)
        assert sorted(counts)[1] == row['result']['median_arrivals']
        key = (row['family'], row['map_seed'], tuple(row['starts']))
        recipe = tuple(row['recipe'][field] for field in FIELDS)
        assert recipe not in menus[key]
        menus[key][recipe] = sorted(counts)[1]
        converted.append({'controller': row['result']['controller']['kind'], 'family': row['family'],
            'map_seed': row['map_seed'], 'starts': row['starts'], 'recipe': row['recipe'], 'median': sorted(counts)[1]})
    expected = set(itertools.product((1, 2, 3), repeat=4))
    assert len(rows) == 972 and len(menus) == 12 and all(set(menu) == expected for menu in menus.values())
    spec = importlib.util.spec_from_file_location('prior_published_analysis', args.prior_analysis)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    prior = module.assess(converted, 'evaluation')
    assert prior['universal_near_best_recipes'] == claimed['universal_near_best_complete_recipes']
    assert prior['universally_best_learning_levels'] == claimed['case_best_learning_envelopes']
    def identities(item):
        return (item['family_a'], tuple(item['recipe_a']), item['family_b'], tuple(item['recipe_b']))
    assert {identities(item) for item in prior['top_region_reversals']} == {identities(item) for item in claimed['cross_family_reversals']}
    minimum = min(sum(score >= 30 for score in menu.values()) for menu in menus.values())
    coverage = minimum >= 3
    ranking = bool(prior['top_region_reversals']) and not prior['universal_near_best_recipes']
    assert coverage == claimed['minimum_passing_requirement_met']
    assert ranking == claimed['ranking_requirement_met']
    output = {'phase': 'development', 'scope': 'Consumed development only; no new freeze, held-out acceptance or certificate.',
        'records': len(rows), 'repeat_evolutions': len(rows) * 3, 'complete_map_start_menus': len(menus),
        'minimum_passing_recipes': minimum, 'coverage_requirement_met': coverage, 'ranking_requirement_met': ranking,
        'development_predicates_pass': coverage and ranking, 'prior_ranking_implementation_agrees': True,
        'prior_analysis_sha256': hashlib.sha256(args.prior_analysis.read_bytes()).hexdigest(),
        'raw_records_sha256': hashlib.sha256((args.measurement / 'records.jsonl.gz').read_bytes()).hexdigest(),
        'cross_family_reversals': prior['top_region_reversals'],
        'universal_near_best_complete_recipes': prior['universal_near_best_recipes'],
        'case_best_learning_envelopes': prior['universally_best_learning_levels'],
        'prior_global_evaluation_boolean_not_applied': 'This development set has only two maps in two families; the old full-cohort coverage requirement is inapplicable.',
        'outcomes_verified': False}
    (args.measurement / 'independent-crosscheck.json').write_text(json.dumps(output, indent=2) + '\n')
    print(json.dumps({key: output[key] for key in ('records', 'minimum_passing_recipes', 'ranking_requirement_met',
        'prior_ranking_implementation_agrees', 'development_predicates_pass', 'outcomes_verified')}))


if __name__ == '__main__':
    main()
