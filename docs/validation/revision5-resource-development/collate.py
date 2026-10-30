#!/usr/bin/env python3
"""Collate source-preserved native rows for the preregistered development gates."""
import argparse
import gzip
import hashlib
import json
from pathlib import Path


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def save(path, value):
    path.write_text(json.dumps(value, indent=2)+'\n')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--registration', required=True, type=Path)
    parser.add_argument('--candidate', required=True, type=Path)
    parser.add_argument('--repository', required=True, type=Path)
    args = parser.parse_args()
    registration = json.loads(args.registration.read_text())
    assert registration['phase'] == 'development' and registration['first_freeze_G64_data_not_reused']
    declared = args.registration.parent/registration['candidate_plan']
    assert sha(declared) == registration['candidate_plan_sha256']
    proof = args.registration.parent/registration['required_invariance_proof']
    assert sha(proof) == registration['required_invariance_proof_sha256']
    proof_data = json.loads(proof.read_text())
    assert len(proof_data['actual_paired_controls']) == 12 and len(proof_data['full_other_family_descriptors']) == 6
    candidate_manifest = json.loads((args.candidate/'manifest.json').read_text())
    assert candidate_manifest['complete'] and candidate_manifest['owned_server_stopped']
    assert candidate_manifest['completed_records'] == 1458 and candidate_manifest['plan_sha256'] == sha(declared)
    control = args.repository/registration['literal_control_journal']
    assert sha(control) == registration['literal_control_journal_sha256']
    candidate_file = args.candidate/'records.jsonl.gz'
    outputs = {}
    for name, roster_key, count_key in [('main-consumed', 'main_roster', 'main_expected_records'),
                                       ('expanded-consumed', 'expanded_roster', 'expanded_expected_records')]:
        folder = args.registration.parent/name
        folder.mkdir(exist_ok=False)
        plan = {'phase': 'development', 'scope': 'Source-preserved counterfactual analysis only; never held-out acceptance or qualification.',
                'matrix': {'maps': registration[roster_key], 'recipes': 'all'},
                'starts': registration['starts'], 'minimum_passing_per_case': registration['minimum_passing_per_case'],
                'ranking_rules': registration['ranking_rules'], 'original_protocol_sha256': registration['original_protocol_sha256']}
        outputs[name] = {'folder': folder, 'plan': plan, 'roster': {(m['family'], m['seed']) for m in registration[roster_key]},
                         'expected': registration[count_key], 'rows': [], 'source_counts': {}}
    for path, source, fingerprint in [(control, 'literal_frozen_other_family', registration['literal_control_fingerprint']),
                                      (candidate_file, 'new_regular_food_calculation', registration['candidate_fingerprint'])]:
        for line in gzip.open(path, 'rt'):
            row = json.loads(line)
            result = row['result']
            assert result['engine_fingerprint'] == fingerprint
            if source == 'literal_frozen_other_family' and row['family'] == 'foraging':
                continue
            assert result['budgets']['generations'] == 128 and result['budgets']['horizon'] == 192
            assert result['budgets']['population'] == 80 and result['course']['hunger']['limit'] == 180
            assert result['target_arrivals'] == 30 and row['starts'] in registration['starts']
            expected_profile = 'balanced_castle' if source == 'literal_frozen_other_family' else 'regular_foraging'
            assert result['course']['qualification']['generator_profile'] == expected_profile
            counts = [r['arrivals'] for r in result['repeats']]
            assert len(counts) == 3 and all(type(n) is int and 0 <= n <= 80 for n in counts)
            assert sorted(counts)[1] == result['median_arrivals']
            for value in outputs.values():
                if (row['family'], row['map_seed']) in value['roster']:
                    # Preserve the complete original native row string, including source version and fingerprint.
                    value['rows'].append(line)
                    value['source_counts'][source] = value['source_counts'].get(source, 0)+1
    for name, value in outputs.items():
        assert len(value['rows']) == value['expected']
        journal = value['folder']/'records.jsonl.gz'
        with gzip.open(journal, 'wt') as stream:
            stream.writelines(value['rows'])
        manifest = {'phase': 'development', 'analysis_collation_only': True,
                    'scope': 'No requests made; native old/new rows retain their original source identity. Main is the balanced gate; expanded is sensitivity only.',
                    'plan': value['plan'], 'registration_sha256': sha(args.registration), 'client_sha256': sha(Path(__file__)),
                    'source_journals': {'literal_frozen_other_family_sha256': sha(control), 'new_regular_food_sha256': sha(candidate_file)},
                    'source_counts': value['source_counts'], 'native_row_strings_preserved': True,
                    'records_sha256': sha(journal), 'complete': True, 'owned_server_stopped': True,
                    'completed_records': len(value['rows']), 'outcomes_verified': False}
        save(value['folder']/'manifest.json', manifest)
        print(json.dumps({'collation': name, 'records': len(value['rows']), 'source_counts': value['source_counts']}))


if __name__ == '__main__':
    main()
