#!/usr/bin/env python3
"""Small offline fixtures for exclusion completeness and registration guards; no app calls."""
import copy
import gzip
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

SPEC = importlib.util.spec_from_file_location('freeze3_exclusions', Path(__file__).with_name('build-exclusions.py'))
EXCLUSIONS = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(EXCLUSIONS)


def course():
    return {'family': 'foraging', 'seed': 7, 'width': 100, 'height': 80,
            'start': [1, 1], 'target': [90, 70], 'target_radius': 3,
            'walls': [[10, 10, 2, 5]], 'runes': [],
            'food': [{'position': [20, 20], 'radius': 2}],
            'hunger': {'limit': 180}, 'target_arrivals': 30,
            'qualification': {'generator_profile': 'fixture_profile', 'status': 'experimental',
                              'version': 'fixture-version'}}


def freeze():
    metadata = {'engine_fingerprint': 'b' * 64, 'engine_version': 'fixture-version',
                'budgets': {'population': 80}}
    return {'freeze_generation': 3, 'source_commit': 'a' * 40, 'binary_sha256': 'c' * 64,
            'coordinator_freeze_reference': 'fixture-only-not-a-real-ACK',
            'controller': 'fixture-controller', 'selected_generator_profile': 'fixture_profile',
            'metadata': metadata, 'signature_hash': EXCLUSIONS.digest(metadata)}


class ExclusionTests(unittest.TestCase):
    def test_resource_inspection_and_rejected_course_keep_identity_geometry_and_profile(self):
        c = course()
        inventory = EXCLUSIONS.Inventory()
        inventory.visit({'request': {'generator': 'fixture_profile', 'controller': 'recurrent',
                                    'search': {'generations': 128}},
                         'response': {'course': c, 'engine_fingerprint': 'b' * 64,
                                      'engine_version': 'fixture-version', 'budgets': {'horizon': 192},
                                      'search': None},
                         'accepted': False})
        self.assertEqual(inventory.identities, {('foraging', 7)})
        expected = EXCLUSIONS.digest({field: c[field] for field in EXCLUSIONS.GEOMETRY})
        self.assertEqual(inventory.geometries, {expected})
        descriptor, = inventory.profiles.values()
        self.assertEqual(descriptor['engine_fingerprint'], 'b' * 64)
        self.assertEqual(descriptor['generator_profile'], 'fixture_profile')
        self.assertEqual(descriptor['request_search'], {'generations': 128})
        self.assertIsNone(descriptor['response_search'])
        self.assertEqual(descriptor['hunger'], {'limit': 180})

    def test_result_metadata_and_actual_seeds_survive_nested_full_replay(self):
        inventory = EXCLUSIONS.Inventory()
        inventory.visit({'request': {'family': 'foraging', 'seed': 7, 'seeds': [11, 13, 17]},
                         'response': {'result': {'course': course(), 'engine_fingerprint': 'b' * 64,
                                                'engine_version': 'fixture-version',
                                                'controller': {'kind': 'recurrent', 'hidden_units': 4}},
                                      'replay': {'course': course(), 'seeds': [11, 13, 17]}}})
        self.assertTrue({11, 13, 17} <= inventory.starts)
        self.assertTrue(any(p['engine_fingerprint'] == 'b' * 64 and p['controller'] == 'recurrent'
                            for p in inventory.profiles.values()))

    def test_old_exclusion_supersets_are_inherited_without_reconstructing_raws(self):
        inventory = EXCLUSIONS.Inventory()
        inventory.visit({'forbidden_map_ids': [{'family': 'branches', 'seed': 9}],
                         'forbidden_geometry_hashes': ['d' * 64],
                         'forbidden_start_seeds': [19, 23, 29, 31],
                         'passing_per_start': [2, 4, 2]})
        self.assertEqual(inventory.identities, {('branches', 9)})
        self.assertEqual(inventory.geometries, {'d' * 64})
        self.assertTrue({19, 23, 29, 31, 2, 4} <= inventory.starts)
        inventory.visit({'family': 'corridors', 'seed': None, 'map_seed': 6})
        self.assertIn(('corridors', 6), inventory.identities)
        with self.assertRaises(ValueError):
            inventory.visit({'forbidden_start_seeds': [19, 'malformed']})

    def test_food_variants_have_distinct_hashes_even_with_identical_walls(self):
        other = course()
        other['food'].append({'position': [30, 20], 'radius': 2})
        inventory = EXCLUSIONS.Inventory()
        inventory.visit([course(), other])
        self.assertEqual(len(inventory.geometries), 2)

    def test_all_supported_journal_formats_and_partial_gzip_are_observed(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / 'course.json').write_text(json.dumps(course()))
            with gzip.open(root / 'records.jsonl.gz', 'wt') as stream:
                stream.write(json.dumps({'family': 'branches', 'map_seed': 9, 'starts': [11, 13, 17]}) + '\n')
            with gzip.open(root / 'replay.json.gz', 'wt') as stream:
                json.dump({'family': 'corridors', 'seed': 8}, stream)
            result = EXCLUSIONS.collect([('fixture', root)], root / 'output.json', True)
            self.assertEqual(len(result['forbidden_map_ids']), 3)
            self.assertEqual(result['partial_or_changing_sources'], [])
            self.assertFalse(result['valid_for_registration'])
            (root / 'records.jsonl.gz').write_bytes((root / 'records.jsonl.gz').read_bytes()[:-5])
            partial = EXCLUSIONS.collect([('fixture', root)], root / 'output.json', False, freeze())
            self.assertFalse(partial['valid_for_registration'])
            self.assertTrue(partial['partial_or_changing_sources'])

    def test_stable_open_dataset_refuses_registration_but_closed_failure_is_retained(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            manifest = root / 'manifest.json'
            manifest.write_text(json.dumps({'complete': False, 'owned_server_stopped': False}))
            result = EXCLUSIONS.collect([('fixture', root)], root / 'output.json', False, freeze())
            self.assertFalse(result['valid_for_registration'])
            self.assertEqual(result['partial_or_changing_sources'][0]['reason'], 'dataset_not_closed')
            manifest.write_text(json.dumps({'complete': False, 'owned_server_stopped': True,
                                             'request_error': 'retained closed fixture failure'}))
            result = EXCLUSIONS.collect([('fixture', root)], root / 'output.json', False, freeze())
            self.assertTrue(result['valid_for_registration'])

    def test_missing_old_or_template_ack_and_tampered_metadata_fail_closed(self):
        invalid = [None, {}, {'freeze_generation': 2},
                   json.loads(Path(__file__).parents[1].joinpath('frozen-source.template.json').read_text())]
        modified = copy.deepcopy(freeze())
        modified['metadata']['engine_version'] = 'changed-after-ACK'
        invalid.append(modified)
        for source in invalid:
            with self.subTest(source=source), self.assertRaises(ValueError):
                EXCLUSIONS.validate_freeze(source)
        EXCLUSIONS.validate_freeze(freeze())

    def test_missing_or_empty_evidence_root_cannot_be_a_valid_inventory(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for evidence in (root / 'missing', root):
                with self.subTest(root=evidence), self.assertRaises(ValueError):
                    EXCLUSIONS.collect([('fixture', evidence)], root / 'output.json', False, freeze())

    def test_only_same_ack_unscored_protocol_can_be_ignored(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            declaration = root / 'protocol.json'
            declaration.write_text(json.dumps({'phase': 'preregistered_evaluation_protocol',
                                               'freeze_generation': 3,
                                               'coordinator_freeze_reference': freeze()['coordinator_freeze_reference'],
                                               'evaluation_starts': [[11, 13, 17]]}))
            result = EXCLUSIONS.collect([('fixture', root)], root / 'output.json', False, freeze(), [declaration])
            self.assertEqual(result['forbidden_start_seeds'], [])
            self.assertEqual(result['ignored_unscored_declarations'], ['fixture/protocol.json'])
            declaration.write_text(json.dumps({'phase': 'evaluation', 'freeze_generation': 3}))
            with self.assertRaises(ValueError):
                EXCLUSIONS.collect([('fixture', root)], root / 'output.json', False, freeze(), [declaration])


if __name__ == '__main__':
    unittest.main()
