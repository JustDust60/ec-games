#!/usr/bin/env python3
"""Crosscheck only frozen ranking predicates against the prior published implementation."""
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
with gzip.open(args.measurement / 'records.jsonl.gz', 'rt') as stream:
    rows = [json.loads(line) for line in stream]
converted = [{'controller': row['result']['controller']['kind'], 'family': row['family'],
              'map_seed': row['map_seed'], 'starts': row['starts'], 'recipe': row['recipe'],
              'median': row['result']['median_arrivals']} for row in rows]
spec = importlib.util.spec_from_file_location('prior_published_analysis', args.prior_analysis)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
prior = module.assess(converted, 'evaluation')
current = json.loads((args.measurement / 'assessment.json').read_text())
assert prior['universal_near_best_recipes'] == current['universal_near_best_recipes']
assert prior['universal_best_recipes'] == current['universal_exact_best_recipes']
def identities(entry):
    return (entry['family_a'], tuple(entry['recipe_a']), entry['family_b'], tuple(entry['recipe_b']))
assert {identities(entry) for entry in prior['top_region_reversals']} == {
    identities(entry) for entry in current['top_region_cross_family_reversals']}
result = {'records': len(rows), 'ranking_logic_agrees': True,
    'prior_analysis_source_sha256': hashlib.sha256(args.prior_analysis.read_bytes()).hexdigest(),
    'crosscheck_source_sha256': hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
    'top_region_reversals': prior['top_region_reversals'],
    'universal_near_best_recipes': prior['universal_near_best_recipes'],
    'universally_best_learning_levels': prior['universally_best_learning_levels'],
    'scope': 'Independent ranking crosscheck only; legacy coverage/stability thresholds are not substituted for the revised minimum three.',
    'outcomes_verified': False}
(args.measurement / 'ranking-crosscheck.json').write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps(result))
