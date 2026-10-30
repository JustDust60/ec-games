# Independent resource-development crosscheck

The reported **development failure is reproduced**. The complete 1,458-calculation resource arm and both source-aware collations are internally consistent. Neither the balanced main roster nor expanded sensitivity roster passes the unchanged ranking gate. This is consumed development evidence, not independent acceptance or recertification. The separate G128/G256 capacity probe and its replays are excluded entirely.

## Inputs and completeness

Checked the completed resource namespace at checkpoint `bec42a7`. Its plans remain byte-identical to their preregistration at `410250b`; the collation client remains byte-identical to `f12eb45`. The completed resource namespace has no subsequent diff. The balanced roster and three RNG triplets exactly match the original second-freeze evaluation manifest; the expanded roster adds only the declared forage `700001/700002/700003` maps. No map or start substitution was found.

| Dataset | Records | Complete 81-recipe menus | Native source |
| --- | ---: | ---: | --- |
| New resource full menus | 1,458 | 18 | `b0710b44…`, G128 |
| Balanced main collation | 2,187 | 27 | 1,458 literal `d77410dc…` other-family rows + 729 new `b0710b44…` forage rows |
| Expanded sensitivity | 2,916 | 36 | Same 1,458 literal other-family rows + all 1,458 new forage rows |

Independently validated all 1,458 new rows and all 2,187 original second-freeze rows, then every collated occurrence: 8,748 row occurrences in total. Each has three integer arrival counts in 0–80, the exact middle count as its median, matching request/result/map/recipe/seed identity, and all 384 actual progress entries ending at the recorded counts. Every menu contains each of the 81 complete recipes exactly once. Source versions, fingerprints, G128/H192/P80/resource180, zero spread, mutation floors, recurrent four-state/57-value layout and target30 match their declared native source. These are checks of retained observations; no simulation was rerun.

The new source is `305690571bcfdc3b55d8b140d955e6fd30343c0c`, version `db2-reactive-v5-food-pilot1`, fingerprint `b0710b44237ba135a21e63395732707ac264992a9bf553d2d3962027fdc5451e`; the recorded immutable binary SHA is `630ea21cae2e892669b689cd70333d2bcfcd7ac5722dcd8ad8c4361c89176df2`. Retained other-family rows still say `db2-reactive-v5-2` / fingerprint `d77410dc1afc48ee973e73990413959ad3c445b10c433c7fb9ea65011f51e000`. Every collated line hashes identically to its original line, including native version/fingerprint, timing and full result. No first-freeze G64 row was reused or relabeled.

All 74 resource geometry descriptors were checked: both profiles preserve non-food physics, and food can change only in foraging. Every scored course matches the corresponding declared descriptor. All six reused corridor/branch descriptors match both new profile inspections. All 12 actual non-foraging controls match frozen raw repeats, full progress, traits, budgets, physical descriptors and controller layout; only source-version identity differs. Completed dataset manifests state that their owned servers stopped. This audit started no server and did not alter app/source/staged files.

## Unchanged gate and necessary-condition check

Both collations reproduce minimum **six passing recipes per case**, no universal near-best complete recipe, zero accepted reversals and overall development failure. The fixed rules remain: advantage≥5, winner within5 of that case's best, support on≥2 triplets per map and≥2 maps per family in both directions, with the third-recipe dominator filter. A separate implementation recomputed these rules from literal medians. The prior published `revision4-evidence/calibrate.py::assess` independently agrees on the balanced main roster. Its old coverage/stability thresholds were not substituted; its family-size-dependent rule is not used to strengthen the expanded sensitivity threshold above the frozen two-map requirement.

The reported necessary condition is correct: **zero** of 81 complete recipes is within5 of case best on≥2 triplets on≥2 corridor maps. In fact, only recipe **1232** achieves≥2 near-best triplets on even one corridor map: `900003`. This alone excludes every corridor-involving reversal before checking advantage or a third recipe. Branch/forage pairs also fail the full unchanged gate.

Forage recipe **1121** reaches the same near-best condition on all three main maps and all six expanded maps:

| Forage seed | 1121 medians across declared triplets | Case-best medians |
| --- | --- | --- |
| 900001 | 1 / 50 / 63 | 47 / 50 / 63 |
| 900002 | 68 / 69 / 77 | 71 / 71 / 77 |
| 900004 | 72 / 73 / 77 | 76 / 76 / 77 |
| 700001 | 80 / 80 / 79 | 80 / 80 / 80 |
| 700002 | 63 / 78 / 77 | 74 / 78 / 77 |
| 700003 | 65 / 69 / 76 | 76 / 74 / 76 |

The concrete pair `1232 ↔ 1121` has actual advantage/near-best support **1 corridor versus 3 main / 6 expanded forage maps**, not the required two maps in both families. The forage `900001` median1 remains a real failure despite its other two triplets supporting 1121. These observations motivate diagnosis but do not prove that generations, crossover, food or controller capacity caused the instability.

## Provenance

Paths below are relative to `docs/validation/`. SHA256:

| Artifact | SHA256 |
| --- | --- |
| `revision5-resource-development/full-menu-plan.json` | `01cd8332340c2f191c2064fb53935c3734ae37aa330710e6a477c72e1297b442` |
| `revision5-resource-development/collation-plan.json` | `87cc2878a8078652c95c7d1dc6e4f8c09c1d4151463eea58a2f0a2c57438fddc` |
| `revision5-resource-development/control-invariance.json` | `d4680a5753eeccce49e8b26a880af56a4ab7ad45dd1012f80b91dbfb023f249f` |
| `revision5-resource-development/full-menu/records.jsonl.gz` | `6fca85fc2fc92f181204acd20e1af3761a82cfe0dccb7415819f4a50761799ad` |
| `revision5-evidence/freeze2/evaluation/records.jsonl.gz` | `4b26635162e6f58e57aaf12a3c571cb46a944122e0a2d3fbfc16003203a4f2f0` |
| `revision5-resource-development/main-consumed/records.jsonl.gz` | `46c20cdbd14e634da1983da603d5c2aeb4b664f9f088254c2a54f80bb8c939a6` |
| `revision5-resource-development/expanded-consumed/records.jsonl.gz` | `5ba037bb745171dfd84d9e3d83042f33a3d67516d9b686c1dc5713e4c48af760` |
| `revision4-evidence/calibrate.py` | `974e1c45854186e9973c25a2736a11a0587f5d75d4bff0243ecad8d0a6f2bc73` |

The independent audit helper (SHA256 `d714a27f2fa04bdadca525272dc828d607fd368b9cfc405aac4fbf6dab67cb85`) and compact facts are local `/private/tmp` artifacts. The completed checks support this development crosscheck only; prototype acceptance and any future source freeze remain unverified.
