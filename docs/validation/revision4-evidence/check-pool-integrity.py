#!/usr/bin/env python3
"""Exercise stale/empty starter packages through the real HTTP application boundary.

The live checkout and its starter data are never changed. Rust/model dependencies
must already be cached; no network, model inference or listening server is needed.
"""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--target-dir', help='Optional existing Cargo build cache')
    parser.add_argument('--output', help='Optional JSON result artifact')
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[3]
    original = json.loads((root / 'assets/bats/qualified-pool.json').read_text())
    if len(original.get('maps', [])) < 12:
        raise SystemExit('Run this package-variant check after building the real twelve-map starter asset.')
    results = []
    with tempfile.TemporaryDirectory(prefix='ec-games-pool-integrity-') as work:
        temporary = Path(work)
        for filename in ['Cargo.toml', 'Cargo.lock']:
            shutil.copy2(root / filename, temporary / filename)
        for directory in ['src', 'assets']:
            shutil.copytree(root / directory, temporary / directory)
        (temporary / 'tests').mkdir()
        shutil.copy2(root / 'tests/stale_pool_http.rs', temporary / 'tests/stale_pool_http.rs')
        env = dict(os.environ)
        env['CARGO_TARGET_DIR'] = str(Path(args.target_dir).resolve()) if args.target_dir else str(temporary / 'target')
        for variant in ['stale', 'empty']:
            data = dict(original)
            if variant == 'stale':
                data['fingerprint'] = 'invalid-package-fingerprint'
            else:
                data['maps'] = []
            (temporary / 'assets/bats/qualified-pool.json').write_text(json.dumps(data))
            process = subprocess.run(
                ['cargo', '+1.90.0', 'test', '--offline', '--test', 'stale_pool_http', '--', '--ignored', '--nocapture'],
                cwd=temporary, env=env, text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
            )
            print(f'{variant} package: HTTP integrity check exit {process.returncode}', flush=True)
            print(process.stdout[-2500:], flush=True)
            if process.returncode:
                raise SystemExit(process.returncode)
            results.append({'variant': variant, 'http_check_passed': True, 'start_status': 409, 'error': 'maps_not_ready', 'draft_preserved': True})
    report = {'engine_fingerprint': original['fingerprint'], 'classroom_checkout_unchanged': True, 'checks': results}
    if args.output:
        Path(args.output).write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps(report, indent=2))


if __name__ == '__main__':
    main()
