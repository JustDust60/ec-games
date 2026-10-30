# Frozen revision 4 starter pool

The bundled [derived artifact](../../assets/bats/qualified-pool.json) contains twelve genuinely generated maps and full raw qualification evidence. Every row was recomputed through the public `/api/bats/experiment` HTTP route on the acknowledged `db2-reactive-v4-1` rules engine, fingerprint `cffa67f1e0bc3e4cd406a0b7624f2569a50398bc0cfaf28ac0624d3488c825e9`. The artifact SHA-256 is `3404b59e4fa49d19877a9d8b70eac37fed3f1876af70a602ad24fbc4c6f8c23e`; its size is 133,905 bytes. Derived evidence is excluded from the semantic fingerprint, avoiding circularity.

Each map has all 81 distinct recipes, three declared development triplets, and all three raw repeat counts for every recipe/triplet: 729 actual arrival counts per map, 8,748 across the starter pool. A stable pass means median at least 30 on at least two triplets. Admission also requires eight passing recipes on every triplet and six recipes below target on some triplet. Counts are never normalized: every repeat evaluates 80 bats. No winning policy/genome or route is stored.

| Family | Seed | Stable passing recipes | Passing per triplet | Weak recipes |
| --- | ---: | ---: | --- | ---: |
| corridors | 100 | 54 | 54 / 54 / 54 | 27 |
| corridors | 107 | 13 | 12 / 14 / 12 | 74 |
| corridors | 111 | 12 | 16 / 14 / 12 | 72 |
| corridors | 113 | 47 | 47 / 47 / 48 | 37 |
| branches | 2 | 18 | 14 / 16 / 22 | 72 |
| branches | 5 | 62 | 64 / 60 / 63 | 22 |
| branches | 6 | 21 | 23 / 18 / 20 | 69 |
| branches | 17 | 61 | 58 / 58 / 60 | 29 |
| foraging | 100 | 16 | 17 / 17 / 16 | 71 |
| foraging | 103 | 41 | 41 / 41 / 36 | 50 |
| foraging | 104 | 13 | 14 / 11 / 19 | 73 |
| foraging | 105 | 18 | 18 / 18 / 19 | 70 |

Initial team assignments are corridors100, branches2, foraging100, corridors107, branches5 and foraging103. The other six maps are immediately available for explicit future-run replacement. New preparation evaluates generated candidates independently; it does not cycle this starter list. Existing runs retain their original map, four choices and search seeds.

These are development qualification certificates for normal hunger and target30, not final held-out evaluation, stronger target guarantees, mathematically equal map difficulty or teacher-trial acceptance. Off hunger is practice. Changing the target or practice profile preserves the certificate's original checked scope. Shuffle chooses only the three disclosed audited RNG-start triplets; it never inserts a prepared population.

## Package-integrity checks

The normal Rust run passes 54 application HTTP/native startup cases; one deliberately incompatible package-variant case is skipped. The stale/empty evidence variants are exercised separately through the same HTTP boundary, without adding an environment switch or private test seam:

```sh
CARGO_HOME=/private/tmp/ec-games-cargo python3 docs/validation/revision4-evidence/check-pool-integrity.py --target-dir /private/tmp/ec-games-revision4-runtime-target --output /private/tmp/ec-games-pool-integrity.json
```

The script copies only source, runtime assets, Cargo metadata and the HTTP integrity test into a temporary directory. It builds first a stale-fingerprint package and then an empty-pool package. Both must reject classroom Start with409 `maps_not_ready`, retain the pending draft and create no run. The live checkout/asset is unchanged; no socket server is required. Cached Rust dependencies are required for `--offline`.

The loader checks the current source/config version/fingerprint, regenerated course equality, exact audited starts, all81 distinct recipes, raw three-repeat medians and four accepted maps per family. Missing, partial, stale or malformed evidence cannot silently enable experimental classroom maps. Bounded explicit preparation can still generate new checked inventory; assignment remains a separate teacher action.

## Actual background preparation rehearsal

The optimized packaged build prepared one genuinely new checked map in 25.11 seconds: one raw candidate was rejected, then a new branching course qualified. The pool grew from12 to13 maps and available inventory from6 to7. All six team assignments stayed unchanged until the explicit replacement action, which changed only team6. Two ordinary runs submitted while preparation was active completed in79.02ms and48.97ms, demonstrating cooperative priority on this rehearsal; the separate six-run/scanner contention result remains authoritative for the final performance target. The two chosen balanced recipes scored80 and0, so a qualified broad menu does not imply every recipe wins.

The [actual rehearsal record](revision4-evidence/preparation.json) contains the new descriptor, certificate and measurements. Reproduce through the public HTTP surface with `python3 docs/validation/revision4-evidence/rehearse-preparation.py --binary /path/to/optimized/ec-games --output /tmp/preparation.json`. Its isolated server stops automatically. This check exercises local requests; the final offline-sandbox/browser rehearsal separately proves absence of external runtime dependencies.
