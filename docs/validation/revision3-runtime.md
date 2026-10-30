# Revision 3 Rust runtime and castle calibration

Date: 2026-10-30. Measurements use this M1 Pro Mac and the actual optimized Rust HTTP application on temporary loopback port3043, stopped after each batch. This is computational validation and synthetic-fixture scanner regression coverage; it does not establish physical phone, paper-photo or projector performance.

## Shipped course and rules

The initial setup is **normal hunger, goal30**, maze0. The teacher can disable hunger for practice or adjust the shared goal1–80. Paper choices remain mutation1/5/20% and parent pools40/20/8. Every run retains **80 individuals,60 evaluated generations,120 movement genes and three shared repeats**. Initial genomes remain uniformly sampled directions, with actual crossover/mutation and one elite; no winning route is inserted.

Six parameterized castles use three branch arrangements and their vertical reflections. Each has15 connected broad rooms,15 graph edges, at least three dead-end side branches (excluding entrance/exit rooms), at least three junctions, and a true loop offering two entrance-to-exit routes of four versus six room connections. Closed rooms and doors are actual collision rectangles. The family is deliberately constrained and calibrated; these results do not validate arbitrary random mazes.

Independent search over published rectangles checks the real eight step2 movements, both destination and midpoint collisions, the target radius, one-time per-bat food and the120-movement horizon. Every member has a **54-movement safe witness** avoiding runes and a **37-movement risky witness** through the middle rooms. Safe movement costs54 hunger units; risky movement costs79 before food and collects two food items, reducing that cost by30. The resulting hunger is74 versus69 from initial20. The shortcut rewards finding the food; missing it or making extra rune movements is costly. The safe route requires no pickup. Exact witness coordinates and snapshots are in the JSON evidence; these diagnostic paths are never supplied to genomes.

Normal rules remain the approved prototype: initial hunger20, limit120, legal movement1, rune destination3 total, food relief15 clamped at0. A wall ends the flight without movement. Check ability to pay before movement, then move/collect food/check exit. Insufficient budget stops before moving; paid arrival at the limit counts. Each item is available independently once per bat per flight, with no score bonus or replenishing loop. Off mode leaves food/runes inactive and all hunger traces0.

Selection uses a reverse Dijkstra static movement-cost field. A non-arriving plan receives progress credit only for a prefix whose current hunger plus static remaining cost is within120. This prevents resource-impossible late prefixes from eclipsing finishable ones. The static field deliberately ignores future food and remaining-plan details: it is helpful conservative selection guidance, **not an exact resource-state solver or a reactive controller**. Bats execute their inherited plans without sensors or backtracking logic. Replays/progress describe those real flights.

## Full baseline matrix

Every row lists final medians out of80 for the original shared seeds `[314159,271828,161803]`. M/O are unchanged printed choices. Normal and off each use all nine settings on all six maps.

| Map | Profile | M1/O1 | M1/O2 | M1/O3 | M2/O1 | M2/O2 | M2/O3 | M3/O1 | M3/O2 | M3/O3 |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 0 | normal | 0 | 37 | 0 | 0 | 0 | 2 | 0 | 0 | 0 |
| 0 | off | 20 | 45 | 30 | 0 | 3 | 8 | 0 | 0 | 0 |
| 1 | normal | 0 | 39 | 49 | 0 | 0 | 1 | 0 | 0 | 0 |
| 1 | off | 3 | 30 | 30 | 0 | 1 | 9 | 0 | 0 | 0 |
| 2 | normal | 0 | 37 | 0 | 0 | 1 | 2 | 0 | 0 | 0 |
| 2 | off | 18 | 37 | 42 | 0 | 2 | 5 | 0 | 0 | 0 |
| 3 | normal | 0 | 39 | 49 | 0 | 0 | 1 | 0 | 0 | 0 |
| 3 | off | 3 | 15 | 30 | 0 | 1 | 3 | 0 | 0 | 0 |
| 4 | normal | 0 | 37 | 0 | 0 | 0 | 2 | 0 | 0 | 0 |
| 4 | off | 8 | 36 | 41 | 0 | 2 | 1 | 0 | 0 | 0 |
| 5 | normal | 0 | 39 | 49 | 0 | 0 | 1 | 0 | 0 | 0 |
| 5 | off | 5 | 15 | 34 | 0 | 1 | 5 | 0 | 0 | 0 |

## Additional starts and chosen goal

Three further deterministic shuffle actions produced these unseen development start sets:

- `[4248371487,2506840368,4051070756]`
- `[3947559292,1315289611,2327230541]`
- `[1815461697,3941837785,351194364]`

All six maps, both profiles and all nine M/O settings were evaluated again on each set. Total: **432 complete runs /1296 repeat evolutions**. The artifact includes every final per-repeat count, first-arrival generation, early maximum, timings and additional-start generation checkpoints1/10/20/40/60.

| Profile | Runs | Median0 | Median1–29 | Median30–80 | Final median range |
|---|---:|---:|---:|---:|---:|
| Normal |216|144|29|43|0–49|
| Off |216|91|93|32|0–45|

Every map on every tested start set has at least one paper setting reaching a median of30. Strong settings can still stall: M1/O2 falls to8 on two unseen map/set combinations, where M1/O3 reaches34. This supports **goal30**, rather than treating any one escaped bat as complete success. The initial normal map demonstrates clear alternatives: M1/O2 has median37, M2/O3 has2, and six choices have0. The optional off profile is practice, not a guarantee every choice succeeds. These measured starts are finite engineering evidence, not a promise about every future shuffle.

Normal first arrivals occur at generations20–60 (median42 among successful repeat evolutions); none occurs in the first10 generations. On unseen set1, map0, M1/O2, repeat0: generation1 has73 wall stops and7 hunger stops; generation20 still has no arrivals; generation60 has38 arrivals and42 wall stops. Its real successful best flight uses93 movements and finishes at hunger98 after food relief. Food pickups across the80 flights rise from2 at generation1 to60 at generation20 and56 at generation60. The replay witness stores actual aligned position/hunger/pickup/stop information. Meaningful improvement comes from evolution, not a prepared successful initial population.

Optimized calculation time for all three repeats is **median42.73ms**, range **30.20–72.26ms**, across these432 runs. This excludes HTTP polling, browser rendering and visual playback; concurrent machine load affects it. No additional runtime dependency, model or network service was introduced.

## Stable run and teaching contracts

A run snapshots complete wall/rune/food geometry, hunger rules, target and seeds. Later maze/shuffle/hunger/target changes affect future runs only. Replay hunger arrays align with positions; pickup ticks index those positions; stop reasons distinguish arrival, wall, hunger and plan exhaustion. The current contract is [HTTP interface](../specs/http-interface.md).

The teaching example is fixed to the original single wall `[44,0,8,54]`, hunger off, target1, genuine M2/O3 evolution and separate seeds `[42424242,42424243,42424244]`. Its result/cache survives all team setup changes and never occupies a team slot. It supplies the original inheritance lesson independently of challenge difficulty.

## Checks and red → green evidence

Six new vertical HTTP slices were observed failing before their implementation: settings405; demo inheriting the team course; missing real side branches/entrance-to-exit fork; absent hunger trace; a real pickup retaining hunger96 instead of the independently worked81; and the default normal map producing medians `[0,0,0,0,0,0,0,0,0]` across all paper settings. Each then passed. The last slice drove resource-aware guidance and accessible food placement while retaining the fixed numerical rules/budgets.

The45 Rust boundary tests pass, including the six new cases, existing deterministic reproduction/movement checks, unlimited runs, immutable course/seeds, Life modes/patterns, native local scanner synthetic fixtures and two isolated startup HTTP checks. The food case independently accounts for every shown paid movement, rune cost, first pickup, repeated visit and independent pickup by multiple bats. Clippy checks all targets with warnings denied. Formatting uses the locally available stable rustfmt; compilation/tests use Rust1.90.0.

Commands (using local caches/assets rather than downloading):

```sh
EC_GAMES_MODEL=/Users/melikhov/Repos/ec-games/models/omr_model.onnx \
ORT_DYLIB_PATH=/Users/melikhov/Repos/ec-games/models/libonnxruntime.dylib \
CARGO_HOME=/private/tmp/ec-games-cargo \
CARGO_TARGET_DIR=/private/tmp/ec-games-revision3-runtime-target \
cargo +1.90.0 test --locked --offline
CARGO_HOME=/private/tmp/ec-games-cargo \
CARGO_TARGET_DIR=/private/tmp/ec-games-revision3-runtime-target \
cargo +1.90.0 clippy --locked --offline --all-targets -- -D warnings
```

Calibration uses the release binary: for each shared start set, cycle `/api/settings/maze` six times; select both `/api/settings/bats` profiles; submit each `1 E M O` through preview and Start, then retrieve its complete result. Additional sets use `/api/settings/shuffle`. Independent feasibility searches consume only the published course JSON. Full evidence: [revision3-maze-calibration.json](revision3-maze-calibration.json).
