#!/usr/bin/env python3
"""Retain frozen native qualification audits through the approved public HTTP seam.

Fixed initial/resident lists or a bounded ascending admission stream are supported.
Every completed response in a batch is retained, including native rejections.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
import gzip
import hashlib
import json
from pathlib import Path
import signal
import time
import urllib.error

from owned_server import OwnedServer

FAMILIES = ('corridors', 'branches', 'foraging')
SIGNATURE = ('engine_version', 'engine_fingerprint', 'budgets', 'levels', 'qualification_starts', 'search')
PHYSICAL = ('width', 'height', 'start', 'target', 'target_radius', 'walls', 'runes', 'food', 'hunger', 'target_arrivals')
GEOMETRY = PHYSICAL[:-2]


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def save(path, value):
    temporary = path.with_suffix(path.suffix + '.tmp')
    temporary.write_text(json.dumps(value, indent=2) + '\n')
    temporary.replace(path)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ('binary', 'app-root', 'plan', 'output', 'freeze'):
        parser.add_argument('--' + name, required=True, type=Path)
    parser.add_argument('--max-audits', type=int, default=12)
    args = parser.parse_args()
    plan, freeze = json.loads(args.plan.read_text()), json.loads(args.freeze.read_text())
    assert freeze.get('freeze_generation') == plan.get('freeze_generation') == 2
    assert not plan.get('template_only'), 'A preregistration template cannot launch audits'
    assert freeze['coordinator_freeze_reference'], 'Coordinator freeze is required'
    assert plan['phase'] in ('qualification', 'admission')
    assert plan['controller'] == freeze['controller']
    executable_hash = hashlib.sha256(args.binary.read_bytes()).hexdigest()
    assert executable_hash == freeze['binary_sha256']
    concurrency = plan['maximum_concurrency']
    assert type(concurrency) is int and 1 <= concurrency <= 6
    assert plan['starts'] == freeze['metadata']['qualification_starts']
    if plan['phase'] == 'qualification':
        fixed = plan['maps']
        assert 1 <= len(fixed) <= args.max_audits
        identities = {(item['family'], item['seed']) for item in fixed}
        assert len(identities) == len(fixed)
    else:
        admission = plan['admission']
        assert admission['families'] == list(FAMILIES)
        required = admission['required_per_family']
        targets = ({family: required for family in FAMILIES} if type(required) is int else required)
        assert set(targets) == set(FAMILIES)
        assert all(type(count) is int and 0 <= count <= 3 for count in targets.values()) and sum(targets.values()) > 0
        if plan.get('cohort_role') == 'independent':
            assert all(count == 3 for count in targets.values())
        assert 0 <= admission['first_seed'] <= admission['last_seed'] < 2**32
        assert (admission['last_seed'] - admission['first_seed'] + 1) * 3 <= args.max_audits
    args.output.mkdir(parents=True, exist_ok=False)
    sources = {name: hashlib.sha256(Path(__file__).with_name(name).read_bytes()).hexdigest()
               for name in ('audit.py', 'owned_server.py')}
    manifest = {'phase': plan['phase'], 'created_at_utc': datetime.now(timezone.utc).isoformat(),
                'plan': plan, 'plan_sha256': hashlib.sha256(args.plan.read_bytes()).hexdigest(),
                'freeze': freeze, 'binary_sha256': executable_hash, 'client_sources': sources,
                'complete': False, 'completed_audits': 0, 'outcomes_verified': False,
                'selected_maps': [], 'admission_decisions': [], 'maximum_concurrency': concurrency}
    save(args.output / 'manifest.json', manifest)
    server = OwnedServer(args.binary, args.app_root, args.output / 'server.log')
    rows = []
    def interrupted(_number, _frame):
        raise KeyboardInterrupt
    signal.signal(signal.SIGTERM, interrupted)
    try:
        with server, gzip.open(args.output / 'audits.jsonl.gz', 'wt') as journal:
            sample = (plan['maps'][0] if plan['phase'] == 'qualification' else
                      {'family': 'corridors', 'seed': plan['admission']['first_seed']})
            inspected = server.call({'controller': plan['controller'], **{key: sample[key] for key in ('family', 'seed')},
                'recipe': dict(mutation=2, selection=2, echo=2, pace=2), 'inspect_only': True})
            metadata = {key: inspected.get(key) for key in SIGNATURE}
            assert digest(metadata) == freeze['signature_hash']
            assert metadata == freeze['metadata']
            manifest['metadata_signature'] = digest(metadata)
            save(args.output / 'manifest.json', manifest)
            inspected_courses = {(sample['family'], sample['seed']): inspected['course']}
            save(args.output / f"course-{sample['family']}-{sample['seed']}.json", inspected['course'])
            campaign_start = time.perf_counter()
            def calculate(item):
                request = {'controller': plan['controller'], 'family': item['family'], 'seed': item['seed'],
                    'recipe': dict(mutation=2, selection=2, echo=2, pace=2),
                    'qualify': True, 'full_menu': item.get('full_menu', False), 'replay': False}
                begin = time.perf_counter()
                row = {'family': item['family'], 'map_seed': item['seed'], 'request': request}
                error = None
                try:
                    row['response'] = server.call(request)
                except Exception as caught:
                    error = caught
                    row['request_error'] = {'type': type(caught).__name__}
                    if isinstance(caught, urllib.error.HTTPError):
                        row['request_error'].update(status=caught.code, body=caught.read().decode(errors='replace')[:2000])
                finished = time.perf_counter()
                row.update(request_ms=(finished - begin) * 1000,
                    started_ms=(begin - campaign_start) * 1000, finished_ms=(finished - campaign_start) * 1000)
                return row, error
            next_seed = {family: plan.get('admission', {}).get('first_seed') for family in FAMILIES}
            accepted = {family: [] for family in FAMILIES}
            selected_geometry = set(plan.get('forbidden_geometry_hashes', []))
            cursor = 0
            with ThreadPoolExecutor(max_workers=concurrency) as executor:
                while True:
                    if plan['phase'] == 'qualification':
                        batch = fixed[cursor:cursor + concurrency]
                        cursor += len(batch)
                    else:
                        batch = []
                        for family in FAMILIES:
                            remaining = targets[family] - len(accepted[family])
                            take = min(remaining, concurrency - len(batch))
                            for _ in range(take):
                                if next_seed[family] > plan['admission']['last_seed']:
                                    break
                                batch.append({'family': family, 'seed': next_seed[family]})
                                next_seed[family] += 1
                            if batch:
                                break
                    if not batch:
                        break
                    assert len(rows) + len(batch) <= args.max_audits
                    for item in batch:
                        identity = (item['family'], item['seed'])
                        if identity not in inspected_courses:
                            inspected = server.call({'controller': plan['controller'], 'family': item['family'],
                                'seed': item['seed'], 'recipe': dict(mutation=2, selection=2, echo=2, pace=2),
                                'inspect_only': True})
                            assert {key: inspected.get(key) for key in SIGNATURE} == metadata
                            inspected_courses[identity] = inspected['course']
                            save(args.output / f"course-{item['family']}-{item['seed']}.json", inspected['course'])
                    failures = []
                    batch_rows = []
                    for future in as_completed([executor.submit(calculate, item) for item in batch]):
                        row, error = future.result()
                        journal.write(json.dumps(row, separators=(',', ':')) + '\n')
                        journal.flush()
                        if error:
                            failures.append(error)
                            continue
                        response = row['response']
                        try:
                            assert response['engine_fingerprint'] == freeze['metadata']['engine_fingerprint']
                            assert response['engine_version'] == freeze['metadata']['engine_version']
                            assert response['budgets'] == freeze['metadata']['budgets']
                            assert response['controller']['kind'] == plan['controller']
                            assert response['course']['family'] == row['family'] and response['course']['seed'] == row['map_seed']
                            inspected_course = inspected_courses[(row['family'], row['map_seed'])]
                            assert digest({key: response['course'][key] for key in PHYSICAL}) == digest({key: inspected_course[key] for key in PHYSICAL})
                            rows.append(row)
                            batch_rows.append(row)
                            manifest['completed_audits'] = len(rows)
                            save(args.output / 'manifest.json', manifest)
                            print(json.dumps({'phase': plan['phase'], 'family': row['family'], 'seed': row['map_seed'],
                                'accepted': response['accepted'], 'reason': response['reason'],
                                'audits_completed': len(rows)}), flush=True)
                        except Exception as caught:
                            failures.append(caught)
                    if failures:
                        raise failures[0]
                    if plan['phase'] == 'admission':
                        for row in sorted(batch_rows, key=lambda row: (row['family'], row['map_seed'])):
                            response = row['response']
                            geometry = digest({key: response['course'][key] for key in GEOMETRY})
                            admitted = response['accepted'] and geometry not in selected_geometry
                            reason = response['reason'] if not response['accepted'] else (
                                'qualified_distinct' if admitted else 'physical_geometry_collision')
                            manifest['admission_decisions'].append({'family': row['family'], 'seed': row['map_seed'],
                                'admitted': admitted, 'reason': reason, 'geometry_sha256': geometry})
                            if admitted:
                                accepted[row['family']].append(row['map_seed'])
                                selected_geometry.add(geometry)
                        save(args.output / 'manifest.json', manifest)
            if plan['phase'] == 'admission':
                assert all(len(accepted[family]) == targets[family] for family in FAMILIES), 'Bounded admission stream exhausted'
                manifest['selected_maps'] = [{'family': family, 'seed': seed}
                    for family in FAMILIES for seed in sorted(accepted[family])]
            else:
                assert len(rows) == len(fixed)
            manifest['complete'] = True
    except BaseException as error:
        manifest['failure_type'] = type(error).__name__
        raise
    finally:
        manifest['owned_server_stopped'] = server.stopped
        save(args.output / 'manifest.json', manifest)
    print(json.dumps({'complete': manifest['complete'], 'audits': len(rows),
                      'owned_server_stopped': manifest['owned_server_stopped'], 'outcomes_verified': False}))


if __name__ == '__main__':
    main()
