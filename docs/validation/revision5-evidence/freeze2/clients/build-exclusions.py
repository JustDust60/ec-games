#!/usr/bin/env python3
"""Inventory consumed map identities, physical geometries and starts without choosing new ones."""
import argparse
import gzip
import hashlib
import json
from pathlib import Path

GEOMETRY = ('width', 'height', 'start', 'target', 'target_radius', 'walls', 'runes', 'food')
FAMILIES = ('corridors', 'branches', 'foraging')


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--evidence-root', required=True, type=Path)
    parser.add_argument('--extra-evidence', action='append', default=[], type=Path)
    parser.add_argument('--output', required=True, type=Path)
    parser.add_argument('--provisional', action='store_true')
    parser.add_argument('--freeze', type=Path)
    parser.add_argument('--ignore-unscored-declaration', action='append', default=[], type=Path,
                        help='Exclude only this freeze\'s unscored protocol declaration; never raw data')
    args = parser.parse_args()
    freeze = json.loads(args.freeze.read_text()) if args.freeze else None
    if not args.provisional:
        assert freeze and freeze.get('freeze_generation') == 2 and freeze.get('coordinator_freeze_reference')
    ignored = set()
    for path in args.ignore_unscored_declaration:
        declaration = json.loads(path.read_text())
        assert freeze and declaration.get('phase') == 'preregistered_evaluation_protocol'
        assert declaration.get('freeze_generation') == 2
        assert declaration.get('coordinator_freeze_reference') == freeze['coordinator_freeze_reference']
        ignored.add(path.resolve())
    identities, geometries, starts = set(), set(), set()
    sources, partial, ignored_sources = {}, [], []
    def visit(value, key=''):
        if isinstance(value, dict):
            if value.get('family') in FAMILIES and type(value.get('seed')) is int:
                identities.add((value['family'], value['seed']))
            if value.get('family') in FAMILIES and type(value.get('map_seed')) is int:
                identities.add((value['family'], value['map_seed']))
            if all(field in value for field in GEOMETRY):
                geometries.add(digest({field: value[field] for field in GEOMETRY}))
            for field, item in value.items():
                visit(item, field)
        elif isinstance(value, list):
            if ('start' in key or key == 'seeds') and len(value) == 3 and all(type(item) is int for item in value):
                starts.update(value)
            for item in value:
                visit(item, key)
    roots = [('main', args.evidence_root), *[(f'extra{index}', root) for index, root in enumerate(args.extra_evidence)]]
    for label, root in roots:
        for path in sorted(root.rglob('*')):
            if not path.is_file() or path.resolve() == args.output.resolve():
                continue
            if path.suffix != '.json' and not path.name.endswith(('.jsonl.gz', '.json.gz')):
                continue
            name = f'{label}/{path.relative_to(root)}'
            before = hashlib.sha256(path.read_bytes()).hexdigest()
            if path.resolve() in ignored:
                sources[name] = before
                ignored_sources.append(name)
                continue
            try:
                if path.suffix == '.json':
                    visit(json.loads(path.read_text()))
                elif path.name.endswith('.jsonl.gz'):
                    with gzip.open(path, 'rt') as stream:
                        for line in stream:
                            visit(json.loads(line))
                else:
                    with gzip.open(path, 'rt') as stream:
                        visit(json.load(stream))
            except (EOFError, json.JSONDecodeError, OSError) as error:
                partial.append({'source': name, 'reason': type(error).__name__})
            after = hashlib.sha256(path.read_bytes()).hexdigest()
            if before != after:
                partial.append({'source': name, 'reason': 'changed_during_read'})
            sources[name] = after
    output = {'scope': 'Exclusions only; no new map seeds or evaluation starts are selected.',
        'freeze_generation': 2, 'provisional': args.provisional,
        'valid_for_registration': not args.provisional and not partial,
        'freeze_source_commit': freeze.get('source_commit') if freeze else None,
        'forbidden_map_ids': [{'family': family, 'seed': seed} for family, seed in sorted(identities)],
        'forbidden_geometry_hashes': sorted(geometries), 'forbidden_start_seeds': sorted(starts),
        'source_sha256': sources, 'partial_or_changing_sources': partial, 'outcomes_verified': False}
    output['ignored_unscored_declarations'] = ignored_sources
    args.output.write_text(json.dumps(output, indent=2) + '\n')
    print(json.dumps({'prior_map_ids': len(identities), 'prior_geometries': len(geometries),
        'prior_start_seeds': len(starts), 'partial_sources': len(partial),
        'valid_for_registration': output['valid_for_registration'], 'no_new_cohort_selected': True}))


if __name__ == '__main__':
    main()
