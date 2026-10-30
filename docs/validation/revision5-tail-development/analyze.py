#!/usr/bin/env python3
"""Check the fixed factorial's RNG/prefix provenance before descriptive outcomes."""
import argparse
from collections import defaultdict
import gzip
import hashlib
import json
from pathlib import Path
import statistics

HERE = Path(__file__).resolve().parent
FIELDS = ('mutation', 'selection', 'echo', 'pace')
PROFILES = ('standard', 'late_parent_a', 'late_m1_gentle', 'late_parent_a_gentle')


def key(row):
    return (row['family'], row['map_seed'], tuple(row['starts']), tuple(row['recipe'][f] for f in FIELDS))


def load(folder, expected):
    manifest = json.loads((folder/'manifest.json').read_text())
    assert manifest['complete'] and manifest['owned_server_stopped'] and manifest['completed_records'] == expected
    rows = [json.loads(line) for line in gzip.open(folder/'records.jsonl.gz', 'rt')]
    assert len(rows) == expected
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--main', required=True, type=Path)
    parser.add_argument('--controls', required=True, type=Path)
    args = parser.parse_args()
    rows = load(args.main, 144)
    controls = load(args.controls, 8)
    by_case = defaultdict(dict)
    for row in rows:
        assert row['arm'] in PROFILES
        assert row['arm'] not in by_case[key(row)]
        by_case[key(row)][row['arm']] = row
    assert len(by_case) == 36 and all(set(v) == set(PROFILES) for v in by_case.values())
    historical, provenance = {}, {}
    for relative, family in [('revision5-evidence/freeze2/evaluation/records.jsonl.gz', 'corridors'),
                             ('revision5-resource-development/full-menu/records.jsonl.gz', 'foraging')]:
        path = HERE.parent/relative
        provenance[family] = {'journal_sha256': hashlib.sha256(path.read_bytes()).hexdigest()}
        for line in gzip.open(path, 'rt'):
            row = json.loads(line)
            if row['family'] == family:
                historical[key(row)] = row['result']
    standard_matches = 0
    for row in rows+controls:
        result = row['result']
        assert result['breeding']['profile'] == row['arm']
        assert result['breeding']['late_start_generation'] == 96 and result['breeding']['final_breeding_generation'] == 127
        assert result['budgets']['population'] == 80 and result['budgets']['generations'] == 128 and result['budgets']['horizon'] == 192
        assert result['course']['hunger']['limit'] == 180 and result['target_arrivals'] == 30
        proof = result['breeding_proof']
        assert proof['prefix_generations'] == 96 and len(proof['repeats']) == 3
        for repeat in proof['repeats']:
            for field in ('prefix_population_hash', 'prefix_rng_hash', 'final_population_hash', 'final_rng_hash'):
                assert len(repeat[field]) == 64 and all(c in '0123456789abcdef' for c in repeat[field])
        origins = result['final_origins']
        expected_origin = 'single_parent' if row['arm'] in ('late_parent_a', 'late_parent_a_gentle') else 'crossover'
        assert all(o['counts'] == {'elite': 1, expected_origin: 79} for o in origins)
        schedule = result['breeding']['schedule']
        assert [s['generation'] for s in schedule] == [1, 96, 127]
        assert all(s['original_chance'] == s['effective_chance'] for s in schedule[:2])
        if row['recipe']['mutation'] == 1 and row['arm'] in ('late_m1_gentle', 'late_parent_a_gentle'):
            assert abs(schedule[-1]['effective_chance']-.03) < 1e-6
        else:
            assert all(s['original_chance'] == s['effective_chance'] for s in schedule)
        if row['arm'] == 'standard':
            original = historical[key(row)]
            for field in ('repeats', 'progress', 'budgets', 'traits'):
                assert result[field] == original[field]
            provenance[row['family']]['native_fingerprint'] = original['engine_fingerprint']
            standard_matches += 1
    prefix_comparisons = 0
    for case in by_case.values():
        standard = case['standard']['result']
        early = [p for p in standard['progress'] if p['generation'] <= 96]
        for arm in PROFILES[1:]:
            result = case[arm]['result']
            assert result['course'] == standard['course'] and result['traits'] == standard['traits'] and result['budgets'] == standard['budgets']
            assert [p for p in result['progress'] if p['generation'] <= 96] == early
            for a, b in zip(standard['breeding_proof']['repeats'], result['breeding_proof']['repeats']):
                assert a['repeat'] == b['repeat']
                for field in ('prefix_population_hash', 'prefix_rng_hash', 'final_rng_hash'):
                    assert a[field] == b[field]
                prefix_comparisons += 1
    assert prefix_comparisons == 324
    control_cases = defaultdict(dict)
    for row in controls:
        control_cases[key(row)][row['arm']] = row['result']
    assert len(control_cases) == 4
    for case in control_cases.values():
        assert set(case) == {'standard', 'late_m1_gentle'}
        for field in ('repeats', 'progress', 'budgets', 'traits', 'course', 'final_origins', 'breeding_proof'):
            assert case['standard'][field] == case['late_m1_gentle'][field]
        assert case['standard']['breeding']['schedule'] == case['late_m1_gentle']['breeding']['schedule']
    assert standard_matches == 40
    arms = {}
    for arm in PROFILES:
        rr = [row for row in rows if row['arm'] == arm]
        changes = [row['result']['median_arrivals']-by_case[key(row)]['standard']['result']['median_arrivals'] for row in rr]
        arms[arm] = {'cases': 36, 'passing_cases': sum(row['result']['median_arrivals'] >= 30 for row in rr),
                     'zero_medians': sum(row['result']['median_arrivals'] == 0 for row in rr),
                     'raw_repeat_disagreement': sum(min(v['arrivals'] for v in row['result']['repeats']) < 30 <= max(v['arrivals'] for v in row['result']['repeats']) for row in rr),
                     'mean_median_change_vs_standard': statistics.mean(changes),
                     'improved_cases': sum(delta > 0 for delta in changes), 'worse_cases': sum(delta < 0 for delta in changes)}
    cases = []
    for identity in sorted({(row['family'], row['map_seed']) for row in rows}):
        for recipe in ((1, 1, 2, 1), (1, 2, 3, 2)):
            case = {'family': identity[0], 'seed': identity[1], 'recipe': list(recipe), 'arms': {}}
            for arm in PROFILES:
                rr = sorted([r for r in rows if r['arm'] == arm and (r['family'], r['map_seed']) == identity and tuple(r['recipe'][f] for f in FIELDS) == recipe], key=lambda r: r['starts'])
                assert len(rr) == 3
                case['arms'][arm] = {'medians': [r['result']['median_arrivals'] for r in rr], 'raw_repeats': [[v['arrivals'] for v in r['result']['repeats']] for r in rr]}
            cases.append(case)
    analysis = {'phase': 'development', 'scope': 'Fixed two-recipe factorial only; no full-menu near-best, grade, final-default or acceptance claim.',
                'actual_calculations': 144, 'm2_m3_controls': 8, 'literal_standard_historical_matches': standard_matches,
                'all_prefix96_progress_genotype_and_rng_checks': True, 'prefix_and_final_rng_comparisons': prefix_comparisons,
                'm2_m3_B_only_full_numeric_result_and_final_genotype_rng_equal': True, 'historical_source_identities_preserved': provenance,
                'case_table_arm_filter_validated': True,
                'analysis_correction_note': 'Initial uncommitted case-table view pooled all four arms; arm filter corrected before reporting. Aggregate/proof calculations and all raw records were unaffected.',
                'arms': arms, 'cases': cases, 'outcomes_verified': False}
    (args.main/'analysis.json').write_text(json.dumps(analysis, indent=2)+'\n')
    print(json.dumps({'proofs_pass': True, 'arms': arms}, indent=2))


if __name__ == '__main__':
    main()
