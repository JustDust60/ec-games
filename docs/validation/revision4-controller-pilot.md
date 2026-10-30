# Revision 4 controller development pilot

These are development measurements, not held-out acceptance or teacher-trial results. The controller that flies bats is independent of the unchanged paper-mark ONNX classifier. Every score below is the median of three actual final-flock arrival counts, with 80 bats per repeat. No successful path/genome is supplied to either controller.

## Candidates and common information

The compact rule candidate evolves eight real-valued priorities. The recurrent candidate evolves 57 real weights: four recurrent softsign units and an action-score output. Both receive the same eight candidate-action features: exit-compass direction, locally clipped wall clearance, bounded recent-cell revisits, previous-action momentum, visible uneaten-food direction weighted by hunger, locally sensed danger, compass-relative turn, and previous-bump feedback. Both have an independent/reset queue of at most 20 recent coarse cells; only the recurrent candidate has four additional hidden floats. No global distance field enters these features.

Geometry-aware distance guides selection of unsuccessful individuals, separately from their observations. Successful individuals rank first, then arrival time. Genuine independently random initial weights, single-point crossover, mutation, elite inheritance and any explicitly scheduled early immigrants produce the population. A wall bump consumes a decision and hunger, but permits a later recovery.

## Comparable measured batches

Each full comparison evaluated both candidates on all 81 four-choice recipes on the same three development cases and default search-start triplet. That is 486 real three-repeat runs per comparison. Timings are native optimized calculation times; they exclude HTTP queue/transport and are not the final six-run latency result.

| Pilot | Shared changes | Rules: passing recipes / 243 | Recurrent: passing recipes / 243 | Rules median calculation | Recurrent median calculation |
| --- | --- | ---: | ---: | ---: | ---: |
| 1 | 40 generations, 96 decisions, hunger limit 200; long exits | 104 | 111 | 134.0 ms | 207.9 ms |
| 3 | 32 generations, 96 decisions, hunger limit 120; short branching exit, resource/shortcut braid, common gentle late mutation | 131 | 129 | Per-family below | Per-family below |

Pilot 1 exposed a physical failure before controller complexity: pace 1 could not traverse any of the three shortest routes within 96 decisions. Independently reconstructed minimum unit routes were 136, 107 and 106. Its permanent 4/8 immigrant allocations also imposed an artificial final-flock ceiling on exploratory profiles. Both problems were changed before pilot 3: different generated exit distances now permit slow routes in suitable families, and immigration tapers to zero by 70% of generations.

| Pilot 3 development case | Rules passing / 81 | Recurrent passing / 81 | Best raw score, rules / recurrent | Median calculation, rules / recurrent |
| --- | ---: | ---: | ---: | ---: |
| corridors seed 11 | 1 | 5 | 75 / 74 | 63.36 / 104.37 ms |
| branches seed 17 | 58 | 54 | 80 / 80 | 33.95 / 62.79 ms |
| foraging seed 23 | 72 | 70 | 80 / 80 | 37.53 / 62.28 ms |

The corridor seed 11 menu remains too narrow and is rejected by the unchanged full qualification thresholds. Its failure is retained in development evidence; it is not hidden by selecting a favored recipe or lowering target 30. Slow pace is useful in the shorter branching/foraging problems. The first three cases alone did not prove stable top-region ranking reversals: some near-best recipes still worked across all three.

Pilot 2 was a controlled rules-only geometry probe: keeping limit 200 and shortening the branching route to 67 units made all 81 recipes pass one triplet. This was evidence to reject a trivial challenge, not evidence of final balance. Its foraging shortest slow route was exactly the 96-decision horizon, with no maneuvering margin.

## Broad-menu admission

A generated candidate is evaluated on all 81 recipes and all three declared development triplets. Acceptance requires 12 stable passing recipes (at least two triplets), eight passing recipes on every triplet, and six recipes below target on some triplet. Physical connectivity and at least three side dead ends are checked first. Every rejection is retained in the audit source data. Source/config fingerprints prevent reuse after engine/level/generator changes.

The initial seed-100/101/102 audit illustrates both rejection directions:

| Family / seed | Stable passing recipes | Passing on each triplet | Weak recipes | Decision |
| --- | ---: | --- | ---: | --- |
| corridors 100 | 54 | 54 / 54 / 54 | 27 | Accept |
| corridors 101 | 1 | 1 / 1 / 1 | 81 | Reject: too hard |
| corridors 102 | 0 | 0 / 0 / 0 | 81 | Reject: too hard |
| branches 100 | 81 | 81 / 81 / 81 | 0 | Reject: too easy |
| branches 101 | 81 | 81 / 81 / 79 | 2 | Reject: too easy |
| branches 102 | 81 | 81 / 79 / 81 | 2 | Reject: too easy |
| foraging 100 | 16 | 17 / 17 / 16 | 71 | Accept |
| foraging 101 | 0 | 0 / 0 / 0 | 81 | Reject: too hard |
| foraging 102 | 1 | 1 / 0 / 3 | 81 | Reject: too hard |

A separate bounded branching search accepted seeds 2, 5 and 6, with stable passing counts 18, 62 and 21. Seeds 0/1/3 were trivial; seed 4 had only five weak recipes and was correctly rejected. Branching seed 17 independently qualifies with 61 stable recipes, per-triplet passing counts 58/58/60 and 29 weak recipes. These remain development artifacts pending the final selected-engine freeze and exact-fingerprint starter-pool generation.

## Runtime checks completed so far

Real HTTP checks independently reconstruct swept integer movement and resource use from published rectangles, trait costs and food circles; they witness real bumps, rune crossings and pickups, reject tunnelling, require whole-stride affordability and verify one pickup per item per flight. Recurrent replay observations expose the actual four hidden floats and recent-cell history, permitting first-observation reset and bounded-state checks across new flights. Native legacy-paper upload retains null echo/pace and emits explicit review warnings.

A stale/empty starter-pool package has an explicit HTTP regression: a complete draft cannot Start, receives `maps_not_ready`, remains pending, and creates no run. The package loader validates current source/config fingerprint, generated descriptor equality, all 81 distinct recipes, three-by-three raw counts/medians, audited starts and at least four qualified maps per family. Source status does not verify any outcome.

## Outstanding final evidence

The selected compact rules candidate and full twelve-map starter artifact are now frozen and recorded in [the canonical pool report](revision4-initial-pool.md). The broader development study found no universal near-best recipe or universally case-best learning level, with genuine near-top reversals; the independent calibration report owns its complete search/rejection data. Disjoint held-out map/start evaluation, six-run wall-time/native-upload contention and the user trial remain required before claiming acceptance. Physical phone photographs and projector readability require the separate real rehearsal; synthetic/native fixtures do not establish them.

The candidate freeze is `db2-reactive-v4-1`, source/config fingerprint `cffa67f1e0bc3e4cd406a0b7624f2569a50398bc0cfaf28ac0624d3488c825e9`, rules,80/32/96, memory20 and hunger limit120. The selection preserves pilot3 numeric rules: the compact controller is simpler and faster, supports broad qualified menus and changes near-best preferences across generated families. Recurrent comparison alone did not show a capability improvement that warrants its additional weights/state. Final acceptance can still reject this choice on the preregistered independent evaluation.

The packaged-candidate checks passed54 application HTTP/native startup cases, including separate-calculation determinism of actual progress/genotypes/inheritance/full traces, plus both deliberately stale/empty package-integrity variants. One incompatible variant test is normally skipped and run explicitly in copied packages. Strict clippy and format checks pass. A real preparation rehearsal took25.11seconds after one rejected candidate and preserved assignments until explicit selected-team replacement. These specific measured outcomes do not replace final integration, independent evaluation or teacher trial.
