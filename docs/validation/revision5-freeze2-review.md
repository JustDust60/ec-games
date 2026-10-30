# Independent pre-freeze source review — second bats candidate

Reviewed immutable runtime checkpoint **c2f493d92655e41182f46f479d5d7d9c76b6b720**, with critical source **5502c61bff290190e6c051696da5bb84a62d5aec**, against the first frozen source `69f87e8`. I used a private archive at `/private/tmp/ec-games-freeze2-review-c2f493d`, not the mutable runtime worktree or root working files.

**Recommendation: this exact critical source is suitable to freeze for fresh native qualification and independent evaluation. No actionable source defect or freeze blocker found in the requested scope.** This is a source audit, not acceptance of new certificates, ranking, latency, final derived assets or classroom outcomes.

## Exact identity and reviewed material

- Independently computed SHA-256 of the concatenated critical source files: **`d77410dc1afc48ee973e73990413959ad3c445b10c433c7fb9ea65011f51e000`**.
- Independently hashed the immutable executable `/private/tmp/ec-games-r5-freeze2-d77410dc/ec-games`: **`ac1b4149473f5985cb1def80d28b7e20ac4a58a85038dbd64189d19936418075`**.
- Both match `docs/validation/revision5-balance-development/selected-prefreeze-source.json` and the requested candidate identity.
- Read the agreed reliable-defaults/procedural-bats specifications, the candidate's updated HTTP contract, selected-source metadata, balance follow-up, first-freeze game-source diff and full current engine/qualification implementation, including run/experiment/benchmark/preparation/replay paths. Also read root's freeze2 stage-H independent crosscheck, geometry/slow-witness report and verification contract.
- The reviewed profile is `db2-reactive-v5-2`, selected four-state recurrent controller, **80 bats / 128 generations / 192 decisions / hunger 180**, original echo/pace/bump/rune/food costs, mutation floors **[0.05, 0.5, 1.0]**, parent pools **40/20/8**, memory 20, zero start spread and **`balanced_castle`** generation.

## Findings by requested risk

### Genuine GA and raw scoring — satisfactory

`src/bats_v4.rs:612–628` creates all inherited initial values from the repeat's seeded random source. `1033–1087` uses actual rank-based parent pools, one elite, random parent selection, crossover, sampled bounded mutation and declared early immigrants. There is no stored winning genome, route injection, arrival cap, forced failure or per-map score adjustment in this path.

`816–1009` executes each individual's own fixed genotype with reset bounded state/memory and limited sensed evidence. Exact map distance is retained for selection fitness (`1011–1030`), as permitted by the specification; it is not an input to the action scorer (`874–909`). Exit compass, local rays/food/danger, prior movement/bump and bounded individual state drive actions. Bumps stay in place and consume cost; swept unit positions check walls, rune costs, affordability before food relief, pickups and arrival.

`1189–1263` evaluates the actual 80 flights in each generation and all three declared repeats. It counts `arrived`, retains the three literal final-generation counts, sorts them and uses element 1 as the median. The selected repeat index points to an actual equal count. Grade/default lookup reads those measurements; it cannot modify the simulation result.

### Consistent selected configuration — satisfactory

The selected constants and `SearchConfig::default()` are centralized (`bats_v4.rs:11–51`). Ordinary team/demo calculation uses selected controller plus that config (`runtime.rs:153–179`), native qualification uses `engine::calculate` with the same defaults, and experiment requests with omitted search/generator values receive the same selected configuration. Explicit diagnostic controller/search/generator alternatives remain separately labeled; qualification rejects a nonselected generator, custom search, practice hunger and simultaneous inspect (`runtime.rs:1414–1451`).

The candidate HTTP contract states G128, not the superseded G64 default. Metadata and results expose actual search limits and trait levels. The experimental repeat-0 replay remains explicitly different from a potentially different median repeat; no favorable repeat is selected as the score.

### Qualification and certificate binding — satisfactory

`bats_maps.rs:55–115` requires connectivity, unit shortest distance ≤H192, at least three extra dead ends, three distinct actually passing recipes **on each** of the three offered triplets, and a retained actual pace-1 arrival. The slow witness is the agreed existential positive raw repeat, not a promise that every slow recipe passes target 30. Ordinary early stopping occurs only after the slow witness and every triplet minimum hold; full-menu mode retains all 81 recipes. Neither path lowers the target or supplies a solver.

`bats_maps.rs:134–153` now checks the same dead-end minimum in addition to fingerprint, version, selected controller/generator, starts, default budgets, required count, slow witness and finite-horizon distance. This review covers the final fixed source, not the superseded loader omission.

The bundled loader (`156–285`) regenerates each seed/family with the selected generator, compares room metadata, independently computed physical geometry and the entire course descriptor, then recomputes medians, distinct recipe coverage, per-triplet passing counts and the slow witness from bounded literal raw counts. A stale source/config/profile or malformed evidence fails closed. For each declared initial ID it additionally requires all 81 recipes and all three default-triplet bands. The packaging tool declares the agreed six initial IDs in two-per-family order, and `Settings::from_pool` assigns those first two per family. Additional generation remains procedural, with bounded resident storage and qualification before assignment.

The historical bundled pool is **intentionally stale** at this checkpoint. Its readiness failure is expected and is not a review finding. Fresh source-matching derived assets still need native audits and the later integrated/asset review.

### Progress, deadlines and immutable replay — satisfactory within source scope

Ordinary runs clone their recipe, course and starts at Start (`runtime.rs:543–558`); the calculation owns the configured world, recipe, search config, positions and bounded checkpoints. Replay regenerates from captured population/RNG state, uses those same immutable snapshots and only caches two replay values (`bats_v4.rs:1274–1356`). Settings/assignment changes do not mutate a completed calculation.

Progress advances only after a full real generation. The ordinary-run deadline includes worker queuing; the engine checks it between individual flights and returns no partial calculation on timeout. Removed runs stop at the progress callback. Qualification/preparation is separately measured work and is not reported as an ordinary ten-second classroom run. No expensive timing test was added in this audit; the quiet six-run/upload deadline and performance acceptance remain coordinator work.

## Retained development evidence inspected

I independently read and checked literal records without running new evolution:

| Cohort | Records | Complete 81-recipe menus | Minimum passing recipes per retained menu |
| --- | ---: | ---: | ---: |
| Stage H consumed development | 972 | 12 | 19 |
| Stage I initial-map development | 486 | 6 | 46 |
| Stage J branch revision | 162 | 2 | 33 |

For every record checked, there are exactly three integer counts in 0–80, the reported median equals their literal middle value, and actual reported budgets are P80/G128/H192. The unchanged four initial matrices plus the final two branch matrices give these **development-only** default-triplet band counts:

| Initial map | 30–44 | 45–64 | 65–80 |
| --- | ---: | ---: | ---: |
| corridors-100 | 4 | 32 | 45 |
| branches-2 | 11 | 13 | 9 |
| foraging-100 | 13 | 28 | 16 |
| corridors-107 | 16 | 30 | 11 |
| branches-5 | 8 | 29 | 25 |
| foraging-103 | 12 | 18 | 16 |

These consumed matrices and the retained failed alternatives are not new final certificates. Root's independent stage-H check reports the unchanged ranking clauses passing on the consumed 972 rows and unit shortest paths 138/107/106/137 with four extra dead ends and actual slow-arrival witnesses. I reviewed that analysis and its explicit development limits; I did not choose or score a fresh cohort or claim a new held-out pass. The branch change is general seeded exit selection, not a seed-specific score patch; nonbranch literal spot evidence remains separately retained.

## Dimension ratings and remaining gates

| Dimension | Rating | Scope |
| --- | --- | --- |
| Correctness / score integrity | Good | Actual GA/count/median path and qualification predicates are coherent; no blocker found. |
| Certificate integrity | Good | Selected source/config/profile binding, regeneration and literal evidence checks fail closed. Fresh assets remain required. |
| Security / resource control | Good for this audit | Bounded population/horizon/state/cache/workers, validated experimental limits, no routes/genomes taken from certificate evidence. |
| Performance | Provisional | Source work/deadline boundaries reviewed; no new latency or contention acceptance. |
| Maintainability / evidence honesty | Good | Selected constants are centralized, diagnostics are labeled, raw failures and development/fresh distinctions remain visible. |

After freezing, collect fresh native initial/resident certificates under this exact fingerprint, verify all six full menus/default bands and every offered triplet minimum, and run the preregistered independent study without substitutions. Then complete derived-assets, offline/browser/replay/demo and quiet concurrent-run/upload checks. These are known next gates, not defects being waived by this source recommendation. Any subsequent critical-source change requires another source identity and fresh evidence.

## Isolation and cleanup

No application implementation, model, UI, test or tracker field was changed. No server/browser/process was started; no simulation/calibration matrix or native certificate was rerun. All checks were source reads, hashes, and bounded inspection of already retained records. The user's port-3000 process, root assets/models/binaries and active teams/scans were untouched.

The owned private archive was removed after writing this report. No git worktree was created or deleted; shared runtime/calibration worktrees and the immutable executable remain intact. This report is the sole retained artifact of this audit.
