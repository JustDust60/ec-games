#!/usr/bin/env python3
"""Bounded public-HTTP resource pilot; all partial records and failures survive."""
import argparse
from collections import Counter, deque
from concurrent.futures import ThreadPoolExecutor, as_completed
import gzip
import hashlib
import itertools
import json
from pathlib import Path
import statistics
import sys
import time

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'revision5-evidence'))
from owned_server import OwnedServer
sys.path.insert(0, str(HERE.parent / 'revision5-evidence/freeze2/clients'))
from geometry import inspect_geometry

PHYSICAL = ('width', 'height', 'start', 'target', 'target_radius', 'walls', 'runes', 'food', 'hunger', 'target_arrivals')
FIELDS = ('mutation', 'selection', 'echo', 'pace')
DIRS = ((1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1), (0, -1), (1, -1))


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def save(path, value):
    path.write_text(json.dumps(value, indent=2) + '\n')


def in_rect(point, rectangle):
    x, y = point
    left, top, width, height = rectangle
    return left <= x <= left + width and top <= y <= top + height


def shortest_witness(course):
    """Independent legal unit path; never passed to a controller or qualification."""
    walkable = {(x, y) for x in range(course['width'] + 1) for y in range(course['height'] + 1)
                if not any(in_rect((x, y), wall) for wall in course['walls'])}
    start = tuple(course['start'])
    queue, parent, end = deque([start]), {start: None}, None
    while queue:
        point = queue.popleft()
        if sum((a-b)**2 for a, b in zip(point, course['target'])) <= course['target_radius']**2:
            end = point
            break
        for dx, dy in DIRS:
            other = (point[0]+dx, point[1]+dy)
            if other in walkable and other not in parent:
                parent[other] = point
                queue.append(other)
    path = []
    while end is not None:
        path.append(end)
        end = parent[end]
    path.reverse()
    hunger = peak = course['hunger']['initial']
    eaten, rune_cells = set(), 0
    for point in path[1:]:
        rune = any(in_rect(point, r) for r in course['runes'])
        rune_cells += rune
        hunger += .1 + .5 + course['hunger']['rune_cost'] * rune
        peak = max(peak, hunger)
        for index, food in enumerate(course['food']):
            if index not in eaten and sum((a-b)**2 for a, b in zip(point, food['position'])) <= food['radius']**2:
                eaten.add(index)
                hunger = max(0, hunger-course['hunger']['food_relief'])
    return {'unit_steps': len(path)-1, 'decision_slack': 192-(len(path)-1),
            'rune_cells': rune_cells, 'food_pickups': len(eaten), 'paid_peak_hunger': round(peak, 3),
            'necessary_budget_witness': bool(path) and len(path)-1 <= 192 and peak <= course['hunger']['limit']}


def flight_summary(result, replay):
    assert replay['repeat'] == 0 and replay['generation'] == 128
    assert replay['engine_fingerprint'] == result['engine_fingerprint']
    assert replay['budgets'] == result['budgets']
    bats, course, traits = replay['individuals'], result['course'], result['traits']
    assert len(bats) == 80 and sum(b['arrived'] for b in bats) == result['repeats'][0]['arrivals']
    peaks = []
    for bat in bats:
        points, hunger = bat['points'], bat['hunger']
        assert len(points) == len(hunger) and points
        peak = hunger[0]
        for index, (before, after) in enumerate(zip(points, points[1:])):
            distance = max(abs(a-b) for a, b in zip(before, after))
            cost = traits['echo_cost']
            if not distance:
                cost += traits['bump_cost']
            else:
                dx, dy = ((b-a)//distance for a, b in zip(before, after))
                cells = [(before[0]+dx*s, before[1]+dy*s) for s in range(1, distance+1)]
                cost += distance*traits['move_cost_per_unit'] + course['hunger']['rune_cost']*sum(
                    any(in_rect(p, r) for r in course['runes']) for p in cells)
            peak = max(peak, hunger[index]+cost)
        assert peak <= course['hunger']['limit'] + .002
        peaks.append(peak)
    return {'repeat': 0, 'arrivals': sum(b['arrived'] for b in bats),
            'stop_reasons': dict(Counter(b['stop_reason'] for b in bats)),
            'median_decisions': statistics.median(len(b['points'])-1 for b in bats),
            'median_food_pickups': statistics.median(len(b['pickups']) for b in bats),
            'median_bumps': statistics.median(len(b['bumps']) for b in bats),
            'median_paid_peak_hunger': round(statistics.median(peaks), 3),
            'maximum_paid_peak_hunger': round(max(peaks), 3)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ('binary', 'app-root', 'plan', 'output'):
        parser.add_argument('--'+name, type=Path, required=True)
    parser.add_argument('--geometry', action='store_true')
    args = parser.parse_args()
    plan = json.loads(args.plan.read_text())
    assert plan['phase'] == 'development' and plan['candidate']
    binary_sha = hashlib.sha256(args.binary.read_bytes()).hexdigest()
    assert binary_sha == plan['candidate']['binary_sha256']
    assert plan['execution']['maximum_concurrency'] == 2
    args.output.mkdir(exist_ok=False, parents=True)
    manifest = {'phase': 'development', 'plan': plan, 'plan_sha256': hashlib.sha256(args.plan.read_bytes()).hexdigest(),
                'client_sha256': hashlib.sha256(Path(__file__).read_bytes()).hexdigest(), 'binary_sha256': binary_sha,
                'complete': False, 'completed_records': 0, 'outcomes_verified': False, 'server_log_local_only': True}
    save(args.output/'manifest.json', manifest)
    server = OwnedServer(args.binary, args.app_root, args.output/'server.log', request_timeout=60)
    summaries = []
    gold = {}
    for line in gzip.open(HERE.parent/'revision5-evidence/freeze2/evaluation/records.jsonl.gz', 'rt'):
        row = json.loads(line)
        gold[(row['family'], row['map_seed'], tuple(row['starts']), tuple(row['recipe'][f] for f in FIELDS))] = row['result']
    try:
        with server, gzip.open(args.output/'records.jsonl.gz', 'wt') as journal:
            if args.geometry:
                courses = {}
                for arm, identity in itertools.product(plan['arms'], plan['maps']):
                    request = {**arm['request'], **{k: identity[k] for k in ('family', 'seed')},
                               'recipe': dict(zip(FIELDS, plan['recipes'][0])), 'inspect_only': True}
                    response = server.call(request)
                    journal.write(json.dumps({'request': request, 'response': response}, separators=(',', ':'))+'\n');journal.flush()
                    assert response['engine_fingerprint'] == plan['candidate']['engine_fingerprint']
                    assert response['engine_version'] == plan['candidate']['version']
                    course = response['course'];geometry = inspect_geometry(course)
                    assert course['qualification']['generator_profile'] == request['generator']
                    assert geometry['dead_ends'] == course['qualification']['dead_ends']
                    assert geometry['room_route'] == course['qualification']['room_route']
                    witness = shortest_witness(course)
                    assert witness['unit_steps'] == geometry['physical_shortest']
                    physical = {k: course[k] for k in PHYSICAL}
                    key = (identity['family'], identity['seed'])
                    if arm['id'] == 'balanced_castle':
                        courses[key] = physical
                    else:
                        assert all(physical[k] == courses[key][k] for k in PHYSICAL if k != 'food')
                        if identity['family'] != 'foraging': assert physical == courses[key]
                    summaries.append({'arm': arm['id'], **identity, 'foods': len(course['food']), 'geometry': geometry,
                                      'cheap_slow_shortest_witness': witness,
                                      'necessary_geometry_pass': geometry['connected'] and geometry['physical_shortest'] <= 192 and geometry['dead_ends'] >= 3})
                    manifest['completed_records'] += 1
            else:
                jobs = list(itertools.product(plan['arms'], plan['maps'], plan['recipes'], plan['starts']))
                assert len(jobs) == plan['execution']['maximum_calculations']
                def calculate(job):
                    arm, identity, recipe, starts = job
                    request = {**arm['request'], **identity, 'recipe': dict(zip(FIELDS, recipe)), 'seeds': starts, 'replay': True}
                    begin = time.perf_counter()
                    try:
                        response = server.call(request)
                        row = {'request': request, 'response': response}
                    except Exception as error:
                        row = {'request': request, 'request_error': {'type': type(error).__name__, 'http_status': getattr(error, 'code', None)}}
                    row['request_ms'] = (time.perf_counter()-begin)*1000
                    return row, arm['id']
                failures = []
                with ThreadPoolExecutor(max_workers=2) as workers:
                    for future in as_completed([workers.submit(calculate, job) for job in jobs]):
                        row, arm = future.result()
                        journal.write(json.dumps(row, separators=(',', ':'))+'\n');journal.flush()
                        manifest['completed_records'] += 1
                        if 'request_error' in row:
                            failures.append(row['request_error'])
                            continue
                        try:
                            summaries.append(validate_calculation(row, arm, plan, gold))
                        except Exception as error:
                            failures.append({'request': row['request'], 'type': type(error).__name__, 'message': str(error)})
                manifest['validation_failures'] = failures
                if failures:
                    raise RuntimeError(f'{len(failures)} retained request/validation failures')
            manifest['complete'] = True
    finally:
        manifest['owned_server_stopped'] = server.stopped
        save(args.output/'summary.json', {'phase': 'development', 'records': summaries, 'outcomes_verified': False})
        save(args.output/'manifest.json', manifest)
    print(json.dumps({'records': manifest['completed_records'], 'complete': manifest['complete'], 'owned_server_stopped': server.stopped}))


def validate_calculation(row, arm, plan, gold):
    result = row['response']['result'];request = row['request']
    assert result['engine_fingerprint'] == plan['candidate']['engine_fingerprint']
    assert result['engine_version'] == plan['candidate']['version']
    assert result['course']['qualification']['generator_profile'] == request['generator']
    assert result['course']['hunger']['limit'] == 180 and result['target_arrivals'] == 30
    assert result['budgets']['generations'] == 128 and result['budgets']['horizon'] == 192 and result['budgets']['population'] == 80
    assert result['seeds'] == request['seeds'] and result['recipe'] == request['recipe']
    assert len(result['progress']) == 384
    counts = [r['arrivals'] for r in result['repeats']]
    assert len(counts) == 3 and all(0 <= n <= 80 for n in counts) and sorted(counts)[1] == result['median_arrivals']
    for repeat in range(3):
        progress = [p for p in result['progress'] if p['repeat'] == repeat]
        assert [p['generation'] for p in progress] == list(range(1, 129)) and progress[-1]['arrivals'] == counts[repeat]
    key = (request['family'], request['seed'], tuple(request['seeds']), tuple(request['recipe'][f] for f in FIELDS))
    matches = None
    if arm == 'balanced_castle' and key in gold:
        matches = counts == [r['arrivals'] for r in gold[key]['repeats']] and result['progress'] == gold[key]['progress']
        assert matches
    return {'arm': arm, 'family': request['family'], 'seed': request['seed'], 'recipe': request['recipe'],
                      'starts': request['seeds'], 'repeats': counts, 'median': result['median_arrivals'],
                      'frozen_control_match': matches, 'actual_flight': flight_summary(result, row['response']['replay'])}


if __name__ == '__main__':
    main()
