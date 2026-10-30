#!/usr/bin/env python3
"""Third-freeze exclusion inventory only; never choose a new cohort or start stream."""
import argparse
import gzip
import hashlib
import json
from pathlib import Path

GEOMETRY = ('width', 'height', 'start', 'target', 'target_radius', 'walls', 'runes', 'food')
FAMILIES = ('corridors', 'branches', 'foraging')
GENERATION = 3


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def require(condition, message):
    if not condition:
        raise ValueError(message)


def hex_string(value, length):
    return isinstance(value, str) and len(value) == length and all(c in '0123456789abcdef' for c in value)


def validate_freeze(freeze):
    """A blank template or an earlier ACK cannot authorize registration."""
    require(isinstance(freeze, dict), 'A new coordinator source freeze is required')
    require(freeze.get('freeze_generation') == GENERATION, 'Expected third-freeze ACK')
    require(not freeze.get('template_only', False), 'Source template is not a freeze ACK')
    for field in ('coordinator_freeze_reference', 'controller', 'selected_generator_profile'):
        require(isinstance(freeze.get(field), str) and freeze[field].strip(), f'Missing {field}')
    require(hex_string(freeze.get('source_commit'), 40), 'Missing exact source commit')
    require(hex_string(freeze.get('binary_sha256'), 64), 'Missing exact binary SHA256')
    metadata = freeze.get('metadata')
    require(isinstance(metadata, dict), 'Missing inspected source metadata')
    require(hex_string(metadata.get('engine_fingerprint'), 64), 'Missing critical fingerprint')
    require(isinstance(metadata.get('engine_version'), str) and metadata['engine_version'].strip(),
            'Missing engine version')
    require(isinstance(metadata.get('budgets'), dict) and metadata['budgets'], 'Missing actual budgets')
    require(freeze.get('signature_hash') == digest(metadata), 'Inspected metadata signature mismatch')


class Inventory:
    def __init__(self):
        self.identities, self.geometries, self.starts = set(), set(), set()
        self.profiles = {}

    def visit(self, value, key='', context=None):
        context = dict(context or {})
        if isinstance(value, dict):
            # Request descriptors live beside response/result objects in the new resource journal.
            request = value.get('request')
            if isinstance(request, dict):
                for field in ('generator', 'controller'):
                    if field in request:
                        context[field] = request[field]
                if 'search' in request:
                    context['request_search'] = request['search']
            for field in ('engine_fingerprint', 'engine_version', 'budgets', 'controller', 'search'):
                if field in value:
                    context[field] = value[field]
            family = value.get('family')
            seed = value.get('seed')
            if type(seed) is not int:
                seed = value.get('map_seed')
            for field in ('seed', 'map_seed'):
                if family in FAMILIES and type(value.get(field)) is int:
                    self.identities.add((family, value[field]))
            # Preserve every earlier inventory entry, including its conservative start superset.
            for field, destination in (('forbidden_geometry_hashes', self.geometries),
                                       ('forbidden_start_seeds', self.starts)):
                if field in value:
                    items = value[field]
                    require(isinstance(items, list), f'Malformed inherited {field}')
                    require(all(type(item) is int if field.endswith('seeds') else hex_string(item, 64)
                                for item in items), f'Malformed inherited {field}')
                    destination.update(items)
            if all(field in value for field in GEOMETRY):
                geometry_hash = digest({field: value[field] for field in GEOMETRY})
                self.geometries.add(geometry_hash)
                q = value.get('qualification', {})
                descriptor = {
                    'family': family, 'seed': seed, 'geometry_hash': geometry_hash,
                    'generator_profile': q.get('generator_profile', context.get('generator')),
                    'engine_fingerprint': context.get('engine_fingerprint', q.get('engine_fingerprint')),
                    'engine_version': context.get('engine_version', q.get('version')),
                    'controller': context.get('controller', q.get('controller')),
                    'budgets': context.get('budgets', q.get('budgets')),
                    'request_search': context.get('request_search'),
                    'response_search': context.get('search'),
                    'hunger': value.get('hunger'), 'target_arrivals': value.get('target_arrivals'),
                }
                controller = descriptor['controller']
                if isinstance(controller, dict):
                    descriptor['controller'] = controller.get('kind')
                self.profiles[digest(descriptor)] = descriptor
            # An inherited descriptor is provenance, never an acceptance certificate.
            inherited_profiles = value.get('consumed_course_profiles', [])
            require(isinstance(inherited_profiles, list), 'Malformed inherited course profiles')
            for descriptor in inherited_profiles:
                if isinstance(descriptor, dict):
                    self.profiles[digest(descriptor)] = descriptor
            for field, item in value.items():
                self.visit(item, field, context)
        elif isinstance(value, list):
            # Keep the previous conservative convention so no consumed start can fall out.
            # This intentionally also catches a few three-element start-related statistics.
            if ('start' in key or key == 'seeds') and len(value) == 3 and all(type(item) is int for item in value):
                self.starts.update(value)
            for item in value:
                self.visit(item, key, context)


def collect(roots, output, provisional, freeze=None, ignored_paths=()):
    if not provisional:
        validate_freeze(freeze)
    ignored = set()
    for path in ignored_paths:
        validate_freeze(freeze)
        declaration = json.loads(path.read_text())
        require(declaration.get('phase') == 'preregistered_evaluation_protocol', 'Only an unscored protocol may be ignored')
        require(declaration.get('freeze_generation') == GENERATION, 'Wrong protocol generation')
        require(declaration.get('coordinator_freeze_reference') == freeze['coordinator_freeze_reference'], 'Wrong protocol ACK')
        require(not declaration.get('template_only', False), 'A template is not a registered protocol')
        ignored.add(path.resolve())
    inventory = Inventory()
    sources, partial, ignored_sources = {}, [], []
    for label, root in roots:
        require(root.is_dir(), f'Missing evidence root: {label}')
        found = 0
        for path in sorted(root.rglob('*')):
            if not path.is_file() or path.resolve() == output.resolve():
                continue
            if path.suffix != '.json' and not path.name.endswith(('.jsonl.gz', '.json.gz')):
                continue
            found += 1
            name = f'{label}/{path.relative_to(root)}'
            before = hashlib.sha256(path.read_bytes()).hexdigest()
            if path.resolve() in ignored:
                sources[name] = before
                ignored_sources.append(name)
                continue
            try:
                if path.suffix == '.json':
                    value = json.loads(path.read_text())
                    # A stable but still-running gzip is not a completed development dataset.
                    if path.name == 'manifest.json' and value.get('complete') is False and value.get('owned_server_stopped') is not True:
                        partial.append({'source': name, 'reason': 'dataset_not_closed'})
                    inventory.visit(value)
                elif path.name.endswith('.jsonl.gz'):
                    with gzip.open(path, 'rt') as stream:
                        for line in stream:
                            inventory.visit(json.loads(line))
                else:
                    with gzip.open(path, 'rt') as stream:
                        inventory.visit(json.load(stream))
            except (EOFError, json.JSONDecodeError, OSError) as error:
                partial.append({'source': name, 'reason': type(error).__name__})
            after = hashlib.sha256(path.read_bytes()).hexdigest()
            if before != after:
                partial.append({'source': name, 'reason': 'changed_during_read'})
            sources[name] = after
        require(found > 0, f'Empty evidence root: {label}')
    return {
        'scope': 'Exclusions/provenance only; no new map seeds or evaluation starts are selected.',
        'freeze_generation': GENERATION, 'provisional': provisional,
        'valid_for_registration': not provisional and not partial,
        'freeze_source_commit': freeze.get('source_commit') if freeze else None,
        'coordinator_freeze_reference': freeze.get('coordinator_freeze_reference') if freeze else None,
        'forbidden_map_ids': [{'family': family, 'seed': seed} for family, seed in sorted(inventory.identities)],
        'forbidden_geometry_hashes': sorted(inventory.geometries),
        'forbidden_start_seeds': sorted(inventory.starts),
        'consumed_course_profiles': [inventory.profiles[key] for key in sorted(inventory.profiles)],
        'source_sha256': sources, 'partial_or_changing_sources': partial,
        'collector_sha256': hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
        'ignored_unscored_declarations': ignored_sources, 'outcomes_verified': False,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--evidence-root', required=True, type=Path)
    parser.add_argument('--extra-evidence', action='append', default=[], type=Path)
    parser.add_argument('--output', required=True, type=Path)
    parser.add_argument('--provisional', action='store_true')
    parser.add_argument('--freeze', type=Path)
    parser.add_argument('--ignore-unscored-declaration', action='append', default=[], type=Path)
    args = parser.parse_args()
    require(not args.output.exists(), 'Refuse to overwrite an earlier exclusion snapshot')
    freeze = json.loads(args.freeze.read_text()) if args.freeze else None
    roots = [('main', args.evidence_root), *[(f'extra{index}', root) for index, root in enumerate(args.extra_evidence)]]
    output = collect(roots, args.output, args.provisional, freeze, args.ignore_unscored_declaration)
    args.output.write_text(json.dumps(output, indent=2) + '\n')
    print(json.dumps({field: len(output[field]) for field in
                      ('forbidden_map_ids', 'forbidden_geometry_hashes', 'forbidden_start_seeds', 'consumed_course_profiles')} |
                     {'partial_sources': len(output['partial_or_changing_sources']),
                      'valid_for_registration': output['valid_for_registration'], 'no_new_cohort_selected': True}))


if __name__ == '__main__':
    main()
