#!/usr/bin/env python3
"""Finite event damage/gain counts with the preregistered explicit denominators."""
import argparse
from collections import Counter, defaultdict
import gzip
import hashlib
import json
from pathlib import Path
import statistics

HERE = Path(__file__).resolve().parent
FIELDS = ('mutation', 'selection', 'echo', 'pace')


def key(request):
    return (request['family'], request['seed'], tuple(request['seeds']), tuple(request['recipe'][k] for k in FIELDS))


def rate(n, eligible):
    return {'events': n, 'eligible': eligible, 'rate': n/eligible if eligible else None}


def fitness(flight):
    return (not flight['arrived'], flight['steps'] if flight['arrived'] else flight['best_distance'],
            flight['final_distance'], flight['bumps'], flight['hunger_end'])


def summarize(samples):
    groups = {n: [s for s in samples if sum(p['flight']['arrived'] for p in s['parents']) == n] for n in (0, 1, 2)}
    crossed_arrive = [s for s in samples if s['crossed']['flight']['arrived']]
    crossed_fail = [s for s in samples if not s['crossed']['flight']['arrived']]
    any_parent = groups[1]+groups[2]
    distinct_both = [s for s in groups[2] if not s['same_genome_parents']]
    return {'events': len(samples), 'parent_arrival_strata': {str(n): len(v) for n, v in groups.items()},
            'crossover_loss_BOTH_parents_arrive': rate(sum(not s['crossed']['flight']['arrived'] for s in groups[2]), len(groups[2])),
            'crossover_loss_BOTH_distinct_parents_arrive': rate(sum(not s['crossed']['flight']['arrived'] for s in distinct_both), len(distinct_both)),
            'crossover_loss_any_parent_secondary_better_of_two_selection_bias': rate(sum(not s['crossed']['flight']['arrived'] for s in any_parent), len(any_parent)),
            'crossover_gain_neither_parent_arrives': rate(sum(s['crossed']['flight']['arrived'] for s in groups[0]), len(groups[0])),
            'mutation_loss_crossed_arrives': rate(sum(not s['child']['flight']['arrived'] for s in crossed_arrive), len(crossed_arrive)),
            'mutation_gain_crossed_fails': rate(sum(s['child']['flight']['arrived'] for s in crossed_fail), len(crossed_fail)),
            'crossed_fitness_worse_than_BOTH_parents': sum(fitness(s['crossed']['flight']) > max(fitness(p['flight']) for p in s['parents']) for s in samples),
            'crossed_fitness_better_than_BOTH_parents': sum(fitness(s['crossed']['flight']) < min(fitness(p['flight']) for p in s['parents']) for s in samples),
            'mutation_fitness_worse': sum(fitness(s['child']['flight']) > fitness(s['crossed']['flight']) for s in samples),
            'mutation_fitness_better': sum(fitness(s['child']['flight']) < fitness(s['crossed']['flight']) for s in samples),
            'self_matings': sum(s['self_mating'] for s in samples),
            'same_genome_parent_pairs': sum(s['same_genome_parents'] for s in samples),
            'crossed_equal_to_at_least_one_parent': sum(any(s['crossed']['genome']['values'] == p['genome']['values'] for p in s['parents']) for s in samples),
            'mean_actual_changed_genes': statistics.mean(len(s['changed_indices']) for s in samples),
            'actual_operator_chance_values': sorted({s['mutation_chance'] for s in samples}),
            'actual_operator_sigma_values': sorted({s['mutation_sigma'] for s in samples}),
            'zero_actual_changed_genes': sum(not s['changed_indices'] for s in samples),
            'stop_reasons': {stage: dict(Counter(s[stage]['flight']['stop_reason'] for s in samples)) for stage in ('crossed', 'child')}}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--measurement', required=True, type=Path)
    args = parser.parse_args()
    manifest = json.loads((args.measurement/'manifest.json').read_text())
    assert manifest['complete'] and manifest['owned_server_stopped'] and manifest['plain_diagnostic_literal_result_pairs_match'] == 18
    rows = [json.loads(line) for line in gzip.open(args.measurement/'records.jsonl.gz', 'rt')]
    assert len(rows) == 36
    gold, sources = {}, {}
    for relative, family in [('revision5-evidence/freeze2/evaluation/records.jsonl.gz', 'corridors'),
                             ('revision5-resource-development/full-menu/records.jsonl.gz', 'foraging')]:
        path = HERE.parent/relative
        sources[family] = {'journal_sha256': hashlib.sha256(path.read_bytes()).hexdigest()}
        for line in gzip.open(path, 'rt'):
            row = json.loads(line)
            if row['family'] == family:
                k = (row['family'], row['map_seed'], tuple(row['starts']), tuple(row['recipe'][f] for f in FIELDS))
                gold[k] = row['result']
    samples, groups = [], defaultdict(list)
    extra, normal_checks, plain_matches = 0, 0, 0
    diagnostic_times = []
    for row in rows:
        request, response = row['request'], row['response']
        if not request['breeding_diagnostics']:
            original = gold[key(request)]
            for field in ('repeats', 'progress', 'budgets', 'traits'):
                assert response['result'][field] == original[field]
            sources[request['family']]['native_fingerprint'] = original['engine_fingerprint']
            plain_matches += 1
            continue
        diagnostic = response['breeding_diagnostics']
        assert diagnostic['normal_progress_matches'] and diagnostic['extra_flight_evaluations'] == 1476
        extra += diagnostic['extra_flight_evaluations']
        diagnostic_times.append(diagnostic['elapsed_ms'])
        normal_checks += len(diagnostic['checkpoint_checks'])
        for sample in diagnostic['samples']:
            samples.append(sample)
            recipe = ''.join(str(request['recipe'][f]) for f in FIELDS)
            groups[(request['family'], request['seed'], recipe, sample['generation'])].append(sample)
    assert len(samples) == 648 and extra == 26568 and normal_checks == 162 and plain_matches == 18
    result = {'phase': 'development', 'scope': 'All648 fixed, dependent actual events; no universal operator or final-population improvement claim. Better-parent comparisons are not substituted for the both-parent baseline.',
              'actual_calculations': 36, 'actual_extra_diagnostic_flights': extra, 'actual_current_and_next_checkpoint_checks': normal_checks,
              'diagnostic_timing_only_not_release_latency': {'median_extra_ms': statistics.median(diagnostic_times), 'maximum_extra_ms': max(diagnostic_times)},
              'plain_diagnostic_pairs_match': 18, 'literal_historical_plain_matches': plain_matches, 'historical_sources_preserved': sources,
              'all_events': summarize(samples), 'by_generation': {str(g): summarize([s for s in samples if s['generation'] == g]) for g in (32, 64, 96)},
              'by_case_and_generation': [{'family': k[0], 'seed': k[1], 'recipe': k[2], 'generation': k[3], **summarize(v)} for k, v in sorted(groups.items())],
              'outcomes_verified': False}
    (args.measurement/'analysis.json').write_text(json.dumps(result, indent=2)+'\n')
    print(json.dumps({'all_events': result['all_events'], 'by_generation': result['by_generation']}, indent=2))


if __name__ == '__main__':
    main()
