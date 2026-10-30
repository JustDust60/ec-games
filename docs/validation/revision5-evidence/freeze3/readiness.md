# Third-freeze preparation only

No third source freeze, registration, map stream or RNG triplets have been selected. The first and second frozen studies remain failed acceptance evidence. This preparation does not change their criteria or conclusions.

The new `clients/build-exclusions.py` is a versioned successor to the unchanged second-freeze collector. It accepts the same nested JSON, JSONL-gzip and JSON-gzip representations, explicitly inherits all previous exclusion inventories, and records observed source/profile descriptors alongside physical geometry hashes. Food belongs to the physical hash; hunger, generator profile, source version/fingerprint, controller and available budgets/search metadata remain separate provenance. Missing source metadata remains unknown rather than being attributed to a later engine.

Registration requires a non-template generation-3 coordinator ACK, an exact commit and binary hash, inspected version/fingerprint/budgets and a matching metadata signature. Earlier ACKs and blank templates fail closed. Provisional inventories always remain invalid for registration. Partial or changing inputs, open dataset manifests, missing/empty roots and overwriting an earlier snapshot are rejected or prevent registration. Closed failed datasets remain eligible evidence inputs. The earlier conservative start-related exclusion convention is preserved, including its small statistical supersets.

## Coverage audit

Read-only schema inspection covered all 74 completed resource geometry responses: 37 identities under both `balanced_castle` and `regular_foraging`. Both permanently consumed development seeds `1100001` and `1100002` appeared for every family, including geometry-ineligible cases. Source/profile descriptors propagated correctly. One completed raw row from each of Stage A, Stage B and non-foraging controls also preserved request seeds, native result/replay courses and source metadata. Their closed manifests reported 36, 180 and 12 calculations respectively. This is a collector schema check, not a new outcome analysis or a full recheck of those calculations.

The observed manifest hashes were:

| Completed dataset | Manifest SHA256 |
| --- | --- |
| `geometry` | `b3b7cc083d4e8543eb267faee3165c02a22e45d3ffc3c656922fa8442061e7df` |
| `stage-a` | `c8590bd845be10df14476b412d92eda289dfdb237670d773f168250abf6cd45f` |
| `stage-b` | `0bf7a51acbfeab1e1077036398f64e07cdce3a99e6b050917bb8e12d9d3c9824` |
| `nonforage-controls` | `2dffb81831de1d748f2373e8c6b52167247a333d86a631d24eb38db838d8125e` |

The active 1,458-calculation resource full-menu journal was deliberately not read or inventoried. No final exclusions were written. Existing study clients remain generation-2 clients and must not be relabeled or pointed at a new engine. Their source-specific contracts/verifiers need versioned copies and checks against the eventual acknowledged schema before any third-freeze scoring.

## Required post-ACK refresh

After engineering selects a candidate, the coordinator ACKs its exact immutable source/binary, and all development journals are closed:

1. Merge completed development evidence. Include the entire `revision5-evidence/` tree, both `revision5-balance-development/` and `revision5-resource-development/`, plus every later development namespace or completed external evidence directory. Do not limit inputs to accepted maps or final selected profiles. If files are not yet merged, pass their completed directories as additional input roots with logical provenance labels.
2. Include the full resource geometry74, Stage A/B216, controls12, six-map full menus and any later reproduction pilots. Include all source/profile arms, rejected descriptors, both `1100001/2` seeds in every family, prior failed cohorts, resident/supplemental inventories, raw replays and all inherited exclusion inventories.
3. Fill the source template only from the new ACK and actual public metadata. Run the versioned collector to a new output file. Require no partial/changing/open inputs and `valid_for_registration: true`; inspect its source coverage and hash. No snapshot in this preparation fulfills that requirement.
4. Only then select and commit genuinely disjoint bounded admission and RNG streams, preserving the original minimum-three-passing and ranking/support/dominator thresholds in the template. Fix admission defaults before independent scoring and retain every failure. Version the HTTP clients/verifiers against the acknowledged source first.

Nine small offline fixture tests cover nested/rejected profiles, raw replay seed extraction, inherited supersets, food-variant hashes, compressed inputs, truncated/open inputs, ACK/template/signature guards, missing roots and the same-ACK unscored-declaration exception. Run them with `PYTHONDONTWRITEBYTECODE=1 python3 docs/validation/revision5-evidence/freeze3/clients/test_exclusions.py -v`. They make no application or network requests. No server, model training or simulation was run for this preparation.

Both existing preservation verifiers passed: all 64 recorded first-freeze files and all 181 recorded consumed-development files retained their hashes. All existing second-freeze artifacts and exclusion snapshots are unchanged; new tooling lives only in this third-freeze namespace.
