#!/usr/bin/env python3
"""Package literal native audits; never construct or relabel a certificate."""
import argparse
import gzip
import hashlib
import json
from pathlib import Path

INITIAL_IDS = [
    "corridors-100", "branches-2", "foraging-100",
    "corridors-107", "branches-5", "foraging-103",
]


def read_audits(path):
    opener = gzip.open if path.suffix == ".gz" else open
    with opener(path, "rt", encoding="utf-8") as stream:
        return [json.loads(line)["response"] for line in stream if line.strip()]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--initial", required=True, type=Path)
    parser.add_argument("--additional", type=Path)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    fingerprint = hashlib.sha256(
        (root / "src/bats_v4.rs").read_bytes()
        + (root / "src/bats_maps.rs").read_bytes()
    ).hexdigest()
    initial = read_audits(args.initial)
    if {r["course"]["id"] for r in initial} != set(INITIAL_IDS):
        raise ValueError("Initial audits must retain the six declared maps")
    if any(not r["initial_bands_complete"] for r in initial):
        raise ValueError("Every initial map must have all three measured bands")
    rows = initial + (read_audits(args.additional) if args.additional else [])
    maps = []
    seen = set()
    for audit in rows:
        course = audit["course"]
        if not audit["accepted"]:
            raise ValueError(f"Rejected native audit: {course['id']}")
        if audit["engine_fingerprint"] != fingerprint or course["qualification"]["fingerprint"] != fingerprint:
            raise ValueError("Native audit source does not match the critical engine files")
        if course["id"] in seen:
            raise ValueError(f"Duplicate native course: {course['id']}")
        seen.add(course["id"])
        # Course and evidence are copied verbatim from the native response.
        maps.append({"course": course, "evidence": audit["evidence"]})
    maps.sort(key=lambda m: INITIAL_IDS.index(m["course"]["id"]) if m["course"]["id"] in INITIAL_IDS else len(INITIAL_IDS))
    package = {"fingerprint": fingerprint, "initial_ids": INITIAL_IDS, "maps": maps}
    args.output.write_text(json.dumps(package, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(json.dumps({"maps": len(maps), "initial_ids": INITIAL_IDS, "fingerprint": fingerprint}))


if __name__ == "__main__":
    main()
