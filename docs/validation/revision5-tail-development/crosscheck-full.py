#!/usr/bin/env python3
"""Independently crosscheck the complete B-only consumed-cohort ranking."""
import argparse
import gzip
import hashlib
import importlib.util
import json
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--measurement', required=True, type=Path)
parser.add_argument('--prior-analysis', required=True, type=Path)
args = parser.parse_args()
manifest = json.loads((args.measurement/'manifest.json').read_text())
assert manifest['complete'] and manifest['owned_server_stopped']
assert manifest['plan']['arms'][0]['id'] == 'late_m1_gentle'
assert len(manifest['plan']['matrix']['maps']) == 9
rows = [json.loads(line) for line in gzip.open(args.measurement/'records.jsonl.gz', 'rt')]
converted = [{'controller': row['result']['controller']['kind'], 'family': row['family'],
              'map_seed': row['map_seed'], 'starts': row['starts'], 'recipe': row['recipe'],
              'median': row['result']['median_arrivals']} for row in rows]
spec = importlib.util.spec_from_file_location('prior_published', args.prior_analysis)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
prior = module.assess(converted, 'evaluation')
current = json.loads((args.measurement/'development-assessment.json').read_text())
assert len(rows) == 2187 and set(prior['maps_by_family'].values()) == {3}
assert prior['universal_near_best_recipes'] == current['universal_near_best_complete_recipes']


def identity(entry):
    first = (entry['family_a'], tuple(entry['recipe_a']))
    second = (entry['family_b'], tuple(entry['recipe_b']))
    return tuple(sorted((first, second)))


assert {tuple(sorted((entry['family_a'], entry['family_b']))) for entry in prior['top_region_reversals']} == {
    tuple(sorted((entry['family_a'], entry['family_b']))) for entry in current['cross_family_reversals']}
assert {identity(entry) for entry in prior['top_region_reversals']} <= {identity(entry) for entry in current['cross_family_reversals']}
ranking = bool(prior['top_region_reversals']) and not prior['universal_near_best_recipes']
assert ranking == current['ranking_requirement_met']
result = {'phase': 'development', 'scope': 'Complete newly measured B-only consumed cohort, ranking-only legacy crosscheck; old overall coverage/stability predicates are not substituted. No independent acceptance.',
          'records': len(rows), 'prior_analysis_sha256': hashlib.sha256(args.prior_analysis.read_bytes()).hexdigest(),
          'crosscheck_sha256': hashlib.sha256(Path(__file__).read_bytes()).hexdigest(), 'ranking_logic_agrees': True,
          'ranking_requirement_met': ranking, 'prior_first_witness_per_family': prior['top_region_reversals'],
          'universal_near_best_recipes': prior['universal_near_best_recipes'],
          'legacy_learning_envelopes_disclosure_only': prior['universally_best_learning_levels'], 'outcomes_verified': False}
(args.measurement/'ranking-crosscheck.json').write_text(json.dumps(result, indent=2)+'\n')
print(json.dumps({'records': len(rows), 'ranking_logic_agrees': True, 'ranking_requirement_met': ranking}))
