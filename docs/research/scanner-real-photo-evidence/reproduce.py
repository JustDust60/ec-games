#!/usr/bin/env python3
"""Check IMG_3794's manually read Life marks through the public scanner CLI.

This reference requires exact marks and no unresolved review on clear ink. The
photo stays local; this script does not upload it or modify classroom state.
"""
import argparse
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[3]
EXPECTED = {(2, 2), (5, 2), (1, 3), (1, 4), (5, 4),
            (1, 5), (2, 5), (3, 5), (4, 5)}


def label(cell):
    x, y = cell
    return f"{chr(65 + y)}{x + 1}"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--image', required=True, type=Path)
    parser.add_argument('--binary', type=Path,
                        default=ROOT / 'target/release/ec-games-scan')
    args = parser.parse_args()
    process = subprocess.run([str(args.binary.resolve()), '--image',
                              str(args.image.expanduser().resolve())],
                             cwd=ROOT, text=True, capture_output=True)
    if process.returncode:
        print(process.stdout or process.stderr)
        return 1
    result = json.loads(process.stdout)
    draft = result['draft']
    actual = set(map(tuple, draft['cells']))
    matches = (draft['team'] == 1 and draft['game'] == 'life'
               and actual == EXPECTED and not draft['warnings']
               and not draft.get('unresolved_fields', []))
    print(json.dumps({
        'matches_reference': matches,
        'team': draft['team'], 'expected_team': 1,
        'expected_cells': sorted(map(label, EXPECTED)),
        'actual_cells': sorted(map(label, actual)),
        'extra_cells': sorted(map(label, actual - EXPECTED)),
        'missing_cells': sorted(map(label, EXPECTED - actual)),
        'warnings': len(draft['warnings']), 'stats': result['stats'],
    }, indent=2))
    return 0 if matches else 1


if __name__ == '__main__':
    raise SystemExit(main())
