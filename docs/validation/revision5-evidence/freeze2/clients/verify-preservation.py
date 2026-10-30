#!/usr/bin/env python3
"""Check that the first-freeze study retains its recorded bytes."""
import argparse
import hashlib
import json
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--repository', type=Path, default=Path.cwd())
parser.add_argument('--inventory', type=Path, required=True)
args = parser.parse_args()
record = json.loads(args.inventory.read_text())
for relative, expected in record['files'].items():
    assert hashlib.sha256((args.repository / relative).read_bytes()).hexdigest() == expected, relative
print(json.dumps({'first_freeze_files_unchanged': len(record['files']), 'outcomes_verified': False}))
