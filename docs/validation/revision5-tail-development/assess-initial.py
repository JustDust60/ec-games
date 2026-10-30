#!/usr/bin/env python3
"""Assess every original-six B-only menu against the authorized grade requirements."""
import argparse
from collections import defaultdict
import gzip
import hashlib
import itertools
import json
from pathlib import Path
import statistics

FIELDS = ('mutation', 'selection', 'echo', 'pace')
ORIGINAL = [('corridors',100), ('branches',2), ('foraging',100), ('corridors',107), ('branches',5), ('foraging',103)]
STARTS = [314159,271828,161803]
BANDS = {'passing': [30,44], 'middle': [45,64], 'very_good': [65,80]}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--measurement', type=Path, required=True)
    args = parser.parse_args()
    folder = args.measurement
    manifest = json.loads((folder/'manifest.json').read_text())
    plan = manifest['plan']
    assert manifest['complete'] and manifest['owned_server_stopped']
    assert manifest['completed_records'] == manifest['expected_records'] == 486
    assert plan['phase'] == 'development' and plan['bands'] == BANDS and plan['starts'] == [STARTS]
    assert [(m['family'],m['seed']) for m in plan['matrix']['maps']] == ORIGINAL
    assert plan['minimum_passing_per_case'] == 3 and plan['target'] == 30
    with gzip.open(folder/'records.jsonl.gz', 'rt') as stream:
        rows = [json.loads(line) for line in stream]
    assert len(rows) == 486
    menus = defaultdict(dict)
    for row in rows:
        result = row['result']
        identity = row['family'],row['map_seed']
        recipe = tuple(row['recipe'][f] for f in FIELDS)
        assert identity in ORIGINAL and row['starts'] == result['seeds'] == STARTS
        assert recipe not in menus[identity]
        assert row['arm'] == result['breeding']['profile'] == 'late_m1_gentle'
        assert row['request']['generator'] == 'regular_foraging'
        assert row['request']['search'] == {'generations':128,'horizon':192,'breeding':'late_m1_gentle','breeding_proof':False}
        assert result['engine_fingerprint'] == plan['candidate']['engine_fingerprint']
        assert result['engine_version'] == plan['candidate']['version']
        assert result['budgets']['generations'] == 128 and result['budgets']['horizon'] == 192 and result['budgets']['population'] == 80
        assert result['course']['hunger']['limit'] == 180 and result['target_arrivals'] == 30
        counts = [r['arrivals'] for r in result['repeats']]
        assert len(counts) == 3 and all(type(n) is int and 0 <= n <= 80 for n in counts)
        assert statistics.median(counts) == result['median_arrivals']
        assert [r['seed'] for r in result['repeats']] == STARTS
        progress = result['progress']
        assert len(progress) == 384 and {(p['repeat'],p['generation']) for p in progress} == set(itertools.product(range(3),range(1,129)))
        assert all(next(p['arrivals'] for p in progress if p['repeat'] == i and p['generation'] == 128) == counts[i] for i in range(3))
        menus[identity][recipe] = {'recipe':list(recipe),'median_arrivals':result['median_arrivals'],'repeats':counts}
    recipes = set(itertools.product((1,2,3),repeat=4))
    assert set(menus) == set(ORIGINAL) and all(set(m) == recipes for m in menus.values())
    cases = []
    for family,seed in ORIGINAL:
        menu = menus[(family,seed)]
        bands = {name:[menu[r] for r in sorted(menu) if low <= menu[r]['median_arrivals'] <= high] for name,(low,high) in BANDS.items()}
        passing = sum(v['median_arrivals'] >= 30 for v in menu.values())
        cases.append({'family':family,'seed':seed,'starts':STARTS,'observed_recipes':81,
                      'passing_recipes':passing,'minimum_passing_requirement_met':passing>=3,
                      'grade_band_counts':{name:len(values) for name,values in bands.items()},
                      'all_grade_bands_present':all(bands.values()),'grade_recipes':bands,
                      'zero_medians':sum(v['median_arrivals']==0 for v in menu.values()),
                      'nonpassing_recipes':sum(v['median_arrivals']<30 for v in menu.values()),
                      'raw_repeat_threshold_disagreement':sum(min(v['repeats'])<30<=max(v['repeats']) for v in menu.values())})
    coverage = all(c['minimum_passing_requirement_met'] for c in cases)
    grades = all(c['all_grade_bands_present'] for c in cases)
    result = {'phase':'development','scope':'Original6/default declared triplet only, all81 actual recipes. No new cohort, source selection, native qualification or independent acceptance.',
              'records':486,'candidate':plan['candidate'],'cases':cases,
              'minimum_passing_requirement_met':coverage,'all_original_grade_bands_present':grades,
              'development_predicates_pass':coverage and grades,'journal_sha256':hashlib.sha256((folder/'records.jsonl.gz').read_bytes()).hexdigest(),
              'client_sha256':hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
              'outcomes_verified':False}
    (folder/'grade-assessment.json').write_text(json.dumps(result,indent=2)+'\n')
    print(json.dumps({k:result[k] for k in ('records','minimum_passing_requirement_met','all_original_grade_bands_present','development_predicates_pass')}))
    for case in cases:
        print(json.dumps({k:case[k] for k in ('family','seed','passing_recipes','grade_band_counts','zero_medians')}))


if __name__ == '__main__':
    main()
