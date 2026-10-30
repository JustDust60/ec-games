#!/usr/bin/env python3
"""Measure real bats experiments through the public HTTP interface.

Development sweeps never certify the final prototype. Evaluation requires a
separate freeze manifest and disjoint map/start sets. The process started here
is owned, uses an ephemeral loopback port and is stopped even after a failure.
"""
import argparse
import hashlib
import itertools
import json
import math
from pathlib import Path
import socket
import statistics
import subprocess
import tempfile
import time
import urllib.request
from datetime import datetime, timezone

FAMILIES = ('corridors', 'branches', 'foraging')
FIELDS = ('mutation', 'selection', 'echo', 'pace')
DEFAULT_STARTS = (314159, 271828, 161803)


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def geometry(course):
    return {key: course[key] for key in ('width', 'height', 'start', 'target', 'target_radius', 'walls', 'runes', 'food', 'hunger', 'target_arrivals')}


def atomic_json(path, value):
    temporary = path.with_suffix(path.suffix + '.tmp')
    temporary.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n')
    temporary.replace(path)


def summarize(records):
    groups = {}
    for record in records:
        key = (record['controller'], record['family'], record['map_seed'], tuple(record['starts']))
        groups.setdefault(key, []).append(record)
    cases = []
    for key, rows in groups.items():
        best = max(row['median'] for row in rows)
        cases.append({
            'controller': key[0], 'family': key[1], 'map_seed': key[2], 'starts': list(key[3]),
            'runs': len(rows), 'best': best, 'zero': sum(row['median'] == 0 for row in rows),
            'passing': sum(row['median'] >= 30 for row in rows),
            'weak': sum(row['median'] < 30 for row in rows),
            'best_recipes': [row['recipe'] for row in rows if row['median'] == best],
            'near_best_recipes': [row['recipe'] for row in rows if row['median'] >= best - 5],
            'median_calculation_ms': statistics.median(row['calculation_ms'] for row in rows),
        })
    controllers = {}
    for controller in sorted({row['controller'] for row in records}):
        rows = [row for row in records if row['controller'] == controller]
        controllers[controller] = {
            'runs': len(rows), 'zero': sum(row['median'] == 0 for row in rows),
            'passing': sum(row['median'] >= 30 for row in rows),
            'median_score': statistics.median(row['median'] for row in rows),
            'median_calculation_ms': statistics.median(row['calculation_ms'] for row in rows),
            'median_initial_score': statistics.median(row['initial_median'] for row in rows),
            'median_gain': statistics.median(row['median'] - row['initial_median'] for row in rows),
            'by_choice': {
                field: {
                    str(level): {
                        'runs': sum(row['recipe'][field] == level for row in rows),
                        'passing': sum(row['recipe'][field] == level and row['median'] >= 30 for row in rows),
                        'maximum': max(row['median'] for row in rows if row['recipe'][field] == level),
                    }
                    for level in (1, 2, 3)
                    if any(row['recipe'][field] == level for row in rows)
                }
                for field in FIELDS
            },
        }
    return {'runs': len(records), 'cases': cases, 'controllers': controllers}


def assess(records, phase):
    """Apply the published sample/count rules to observed results, not source flags."""
    by_map = {}
    index = {}
    for row in records:
        recipe = tuple(row['recipe'][field] for field in FIELDS)
        case = (row['controller'], row['family'], row['map_seed'], tuple(row['starts']))
        if recipe in index.setdefault(case, {}):
            raise ValueError('Duplicate recipe in an observed map/start case')
        index[case][recipe] = row['median']
        by_map.setdefault(case[:3], {})[case[3]] = index[case]
    minimum = 8 if phase == 'qualification' else 4
    stable_minimum = 12 if phase == 'qualification' else 8
    maps = []
    all_recipes = set(itertools.product(range(1, 4), repeat=4))
    for (controller, family, seed), triplets in by_map.items():
        complete = len(triplets) == 3 and all(set(scores) == all_recipes for scores in triplets.values())
        successes = {recipe: sum(scores.get(recipe, -1) >= 30 for scores in triplets.values()) for recipe in all_recipes}
        weak = sum(any(scores.get(recipe, 80) < 30 for scores in triplets.values()) for recipe in all_recipes)
        per_triplet = [{'starts': list(starts), 'passing': sum(score >= 30 for score in scores.values())} for starts, scores in triplets.items()]
        stable = sum(count >= 2 for count in successes.values())
        passed = complete and stable >= stable_minimum and all(row['passing'] >= minimum for row in per_triplet)
        if phase == 'qualification':
            passed = passed and weak >= 6
        maps.append({'controller': controller, 'family': family, 'seed': seed, 'complete': complete,
                     'stable_passing_recipes': stable, 'weak_recipes': weak,
                     'per_triplet': per_triplet, 'passed': passed})
    families = {family: sum(row['family'] == family for row in maps) for family in FAMILIES}
    controllers = {row['controller'] for row in records}
    reverse = []
    universal = []
    universal_near = []
    dominance = {}
    if len(controllers) == 1 and index and all(set(scores) == all_recipes for scores in index.values()):
        best = {case: max(scores.values()) for case, scores in index.items()}
        universal = [list(recipe) for recipe in sorted(all_recipes) if all(scores[recipe] == best[case] for case, scores in index.items())]
        universal_near = [list(recipe) for recipe in sorted(all_recipes) if all(scores[recipe] >= best[case] - 5 for case, scores in index.items())]
        for field_index, field in enumerate(FIELDS[:2]):
            envelopes = {case: {level: max(score for recipe, score in scores.items() if recipe[field_index] == level)
                                for level in (1, 2, 3)} for case, scores in index.items()}
            dominance[field] = [level for level in (1, 2, 3)
                                if all(values[level] == max(values.values()) for values in envelopes.values())
                                and any(values[level] > min(values.values()) for values in envelopes.values())]
        def support(a, b, family):
            supported = []
            for (controller, case_family, seed), triplets in by_map.items():
                if case_family != family:
                    continue
                successful = []
                for starts, scores in triplets.items():
                    if scores[a] - scores[b] >= 5 and scores[a] >= max(scores.values()) - 5:
                        successful.append(list(starts))
                if len(successful) >= 2:
                    supported.append({'seed': seed, 'starts': successful})
            return supported
        # The finite search reports candidate reversals; it makes no p-value claim.
        for left, right in itertools.combinations(FAMILIES, 2):
            found = None
            for a, b in itertools.permutations(sorted(all_recipes), 2):
                # A third recipe that is never worse than either selected recipe
                # across the two families makes this an inferior-pair example.
                compared = [scores for case, scores in index.items() if case[1] in (left, right)]
                pair_dominators = [other for other in all_recipes if other not in (a, b)
                                   and all(scores[other] >= max(scores[a], scores[b]) for scores in compared)]
                if pair_dominators:
                    continue
                first = support(a, b, left)
                if len(first) < max(2, math.ceil(families[left] * 2 / 3)):
                    continue
                second = support(b, a, right)
                if len(second) >= max(2, math.ceil(families[right] * 2 / 3)):
                    found = {'family_a': left, 'recipe_a': list(a), 'support_a': first,
                             'family_b': right, 'recipe_b': list(b), 'support_b': second}
                    break
            if found:
                reverse.append(found)
    adequate_evaluation = all(families[family] >= 3 for family in FAMILIES)
    passed = bool(maps) and all(row['passed'] for row in maps)
    if phase == 'evaluation':
        passed = passed and adequate_evaluation and bool(reverse) and not universal_near and len(controllers) == 1
    return {'phase': phase, 'passed': passed, 'maps': maps, 'maps_by_family': families,
            'top_region_reversals': reverse, 'universal_best_recipes': universal,
            'universal_near_best_recipes': universal_near,
            'universally_best_learning_levels': dominance,
            'outcomes_verified': False}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--binary', type=Path, required=True)
    parser.add_argument('--app-root', type=Path, default=Path(__file__).resolve().parents[3])
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--controller', action='append', choices=['rules', 'recurrent'])
    parser.add_argument('--map', dest='maps', action='append', help='FAMILY:SEED; repeat for each map')
    parser.add_argument('--starts', action='append', help='three comma-separated search seeds')
    parser.add_argument('--phase', choices=['development', 'qualification', 'evaluation'], default='development')
    parser.add_argument('--freeze', type=Path)
    parser.add_argument('--omit-replay', action='store_true', help='Use the optional result-only experiment response')
    args = parser.parse_args()
    freeze = json.loads(args.freeze.read_text()) if args.freeze else None
    if args.phase != 'development' and not freeze:
        parser.error('Qualification and evaluation require a declared freeze manifest')
    controllers = args.controller or ([freeze['controller']] if freeze else ['rules', 'recurrent'])
    if freeze and controllers != [freeze['controller']]:
        parser.error('The controller does not match the single frozen candidate')
    default_maps = ([f"{item['family']}:{item['seed']}" for item in freeze['evaluation_maps']]
                    if freeze and args.phase == 'evaluation' else ['corridors:11', 'branches:17', 'foraging:23'])
    maps = []
    for value in args.maps or default_maps:
        family, seed = value.split(':', 1)
        if family not in FAMILIES or not 0 <= int(seed) <= 2**32 - 1:
            parser.error('Map must use a supported family and a 32-bit seed')
        maps.append((family, int(seed)))
    default_starts = (freeze['evaluation_starts'] if args.phase == 'evaluation' else freeze['qualification_starts']) if freeze else [DEFAULT_STARTS]
    starts = [tuple(map(int, value.split(','))) for value in args.starts] if args.starts else [tuple(values) for values in default_starts]
    if any(len(values) != 3 or any(value < 0 or value > 2**64 - 1 for value in values) for values in starts):
        parser.error('Every --starts value must contain exactly three nonnegative 64-bit seeds')
    if len(set(maps)) != len(maps) or len(set(starts)) != len(starts):
        parser.error('Maps and start triplets must not be duplicated')
    if freeze and starts != [tuple(values) for values in default_starts]:
        parser.error('Start triplets differ from the declared frozen phase')
    if freeze and len(starts) != 3:
        parser.error('A frozen phase requires exactly three declared start triplets')
    if args.phase == 'evaluation':
        development = {(item['family'], item['seed']) for item in freeze['development_maps']}
        if set(maps) & development:
            parser.error('Evaluation maps overlap declared development maps')
        declared = [(item['family'], item['seed']) for item in freeze['evaluation_maps']]
        if maps != declared:
            parser.error('Evaluation maps differ from the preregistered selection')
        prior_starts = {tuple(values) for values in freeze['qualification_starts']}
        prior_seeds = {seed for values in prior_starts for seed in values}
        if {seed for values in starts for seed in values} & prior_seeds:
            parser.error('Evaluation starts overlap qualification starts')
        qualified = {(item['family'], item['seed']): item for item in freeze['qualified_maps']}
        if any(item not in qualified for item in maps):
            parser.error('An evaluation map lacks frozen admission evidence')
        for item in maps:
            certificate = qualified[item]['qualification']
            if (certificate['fingerprint'] != freeze['engine_fingerprint']
                    or certificate['controller'] != freeze['controller']
                    or certificate['starts'] != freeze['qualification_starts']
                    or certificate['passing_recipes'] < 12
                    or min(certificate['passing_per_start']) < 8
                    or certificate['weak_recipes'] < 6):
                parser.error('A frozen admission certificate does not satisfy the declared criteria')
    output = args.output.resolve()
    output.mkdir(parents=True, exist_ok=False)
    binary = args.binary.resolve()
    binary_hash = hashlib.sha256(binary.read_bytes()).hexdigest()
    if freeze and freeze['binary_sha256'] != binary_hash:
        parser.error('Executable SHA-256 differs from the frozen artifact')
    manifest = {
        'phase': args.phase, 'created_at': datetime.now(timezone.utc).isoformat(),
        'binary_sha256': binary_hash, 'controllers': controllers,
        'client_sha256': hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
        'maps': [{'family': family, 'seed': seed} for family, seed in maps],
        'starts': starts, 'recipe_levels': [1, 2, 3], 'target': 30,
        'freeze': freeze, 'verified_outcomes': [],
    }
    atomic_json(output / 'manifest.json', manifest)
    with socket.socket() as listener:
        listener.bind(('127.0.0.1', 0))
        port = listener.getsockname()[1]
    base = f'http://127.0.0.1:{port}'
    records = []
    with (output / 'server.log').open('w') as log:
        process = subprocess.Popen([str(binary), '--bind', f'127.0.0.1:{port}'], cwd=args.app_root, stdout=log, stderr=log)
        def call(path, body=None):
            if process.poll() is not None:
                raise RuntimeError('Owned experiment process exited')
            request = urllib.request.Request(base + path, data=None if body is None else json.dumps(body).encode(), headers={'Content-Type': 'application/json'}, method='GET' if body is None else 'POST')
            with urllib.request.urlopen(request, timeout=180) as response:
                value = json.load(response)
            if process.poll() is not None:
                raise RuntimeError('Owned experiment process exited during request')
            return value
        try:
            for attempt in range(100):
                try:
                    call('/api/health')
                    break
                except OSError:
                    time.sleep(.025)
            else:
                raise RuntimeError('Owned experiment process failed to start')
            signature = None
            with (output / 'records.jsonl').open('w') as journal:
                for family, seed in maps:
                    inspected = call('/api/bats/experiment', {'controller': controllers[0], 'family': family, 'seed': seed, 'recipe': dict.fromkeys(FIELDS, 2), 'inspect_only': True})
                    course = inspected['course']
                    current_signature = {'version': course['qualification']['version'], 'fingerprint': inspected.get('engine_fingerprint'), 'budgets': inspected['budgets'], 'levels': inspected['levels'], 'qualification_starts': inspected.get('qualification_starts')}
                    if signature is None:
                        signature = current_signature
                        manifest['signature'] = signature
                        manifest['signature_hash'] = digest(signature)
                        atomic_json(output / 'manifest.json', manifest)
                        if freeze and freeze['signature_hash'] != manifest['signature_hash']:
                            raise RuntimeError('Actual public metadata does not match the frozen engine signature')
                        if freeze and not signature['fingerprint']:
                            raise RuntimeError('A real engine/configuration fingerprint is required for a frozen phase')
                        if freeze and signature['qualification_starts'] != freeze['qualification_starts']:
                            raise RuntimeError('Runtime qualification triplets differ from the declared freeze')
                    elif signature != current_signature:
                        raise RuntimeError('Engine metadata changed within the sweep')
                    if args.phase == 'evaluation' and digest(geometry(course)) in freeze.get('development_geometry_hashes', []):
                        raise RuntimeError('Evaluation course geometry duplicates development data')
                    atomic_json(output / f'course-{family}-{seed}.json', course)
                    for controller in controllers:
                        for search_starts in starts:
                            for levels in itertools.product(range(1, 4), repeat=4):
                                recipe = dict(zip(FIELDS, levels))
                                begin = time.perf_counter()
                                value = call('/api/bats/experiment', {'controller': controller, 'family': family, 'seed': seed, 'recipe': recipe, 'seeds': search_starts, 'generation': 1, **({'replay': False} if args.omit_replay else {})})
                                request_ms = (time.perf_counter() - begin) * 1000
                                result = value['result']
                                if result['controller']['kind'] != controller or result['recipe'] != recipe or result['seeds'] != list(search_starts):
                                    raise RuntimeError('Experimental result did not preserve the requested controller/recipe/starts')
                                repeats = result['repeats']
                                if len(repeats) != 3 or [row['seed'] for row in repeats] != list(search_starts):
                                    raise RuntimeError('Result does not contain the three requested independent repeats')
                                counts = [row['arrivals'] for row in repeats]
                                if any(not isinstance(count, int) or not 0 <= count <= 80 for count in counts):
                                    raise RuntimeError('A repeat count is outside the actual 80-bat population')
                                if statistics.median(counts) != result['median_arrivals']:
                                    raise RuntimeError('Reported median does not match the actual repeat counts')
                                if result['engine_version'] != signature['version'] or result['budgets'] != signature['budgets'] or digest(geometry(result['course'])) != digest(geometry(course)):
                                    raise RuntimeError('Experiment changed the course or engine within the sweep')
                                if signature['fingerprint'] and result.get('engine_fingerprint') != signature['fingerprint']:
                                    raise RuntimeError('Experiment fingerprint differs from inspected configuration')
                                checkpoints = [item for item in result['progress'] if item['generation'] in result['replay_generations']]
                                initial = [item['arrivals'] for item in result['progress'] if item['generation'] == 1]
                                record = {
                                    'controller': controller, 'family': family, 'map_seed': seed, 'starts': list(search_starts),
                                    'recipe': recipe, 'median': result['median_arrivals'],
                                    'repeats': result['repeats'], 'initial_median': statistics.median(initial),
                                    'checkpoints': checkpoints, 'traits': result['traits'],
                                    'calculation_ms': result['elapsed_ms'], 'request_ms': request_ms,
                                }
                                journal.write(json.dumps(record, ensure_ascii=False, separators=(',', ':')) + '\n')
                                journal.flush()
                                records.append(record)
                            summary = summarize(records)
                            atomic_json(output / 'summary.json', summary)
                            latest = summary['cases'][-1]
                            print(json.dumps({'phase': args.phase, 'completed': len(records), 'controller': controller, 'family': family, 'seed': seed, 'passing': latest['passing'], 'best': latest['best'], 'median_ms': latest['median_calculation_ms']}), flush=True)
                final = summarize(records)
                if args.phase != 'development':
                    final['assessment'] = assess(records, args.phase)
                atomic_json(output / 'summary.json', final)
                manifest['complete'] = len(records) == len(controllers) * len(maps) * len(starts) * 81
                atomic_json(output / 'manifest.json', manifest)
        finally:
            if process.poll() is None:
                process.terminate()
                try:
                    process.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    process.kill()
                    process.wait()
    print(json.dumps({'finished': True, 'records': len(records), 'output': str(output), 'outcomes_verified': False}), flush=True)
    if args.phase != 'development' and not final['assessment']['passed']:
        raise SystemExit(2)


if __name__ == '__main__':
    main()
