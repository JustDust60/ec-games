# Revision 4 controller calibration — development measurements

This is development evidence, not final qualification or held-out acceptance. The selected controller, generator, trait levels and budgets have not been frozen. No completion outcome is verified by this report or by a task status. The user-facing app remains stopped; every experiment command starts and stops its own temporary loopback server.

## Public measurement method

The [calibration client](revision4-evidence/calibrate.py) calls the actual Rust application's `POST /api/bats/experiment` interface. It inspects published course/level/budget metadata, evaluates all 81 recipes, checks the returned controller/recipe/seeds and physical course identity, and journals actual repeat counts, medians, initial-generation scores, generation checkpoints and timings. It does not import simulation helpers, supply genomes or insert a path. A failed or interrupted sweep retains partial evidence instead of manufacturing a complete result.

Development cases were declared as corridors/11, branches/17 and foraging/23, using starts `[314159,271828,161803]`. These map/start instances are now development data and are excluded from future held-out evaluation. Both policies received the same observations, physical rules and search budgets. Their random weight-vector dimensions differ; these are measurements of the complete candidate controllers under these budgets, not a universal claim about neural versus rule-based navigation.

Commands use an explicitly supplied optimized binary and the repository root as the asset directory:

```sh
python3 docs/validation/revision4-evidence/calibrate.py \
  --binary target/release/ec-games --app-root . \
  --output /tmp/db2-development-batch --phase development
```

Use `--controller rules` for one candidate and `--omit-replay` when the installed experiment route supports result-only responses. A new output directory is required, so an earlier measurement is not overwritten. Each manifest records the tested binary SHA-256, public metadata signature, maps, starts and phase. Runtime executable paths/session identities are not stored in the evidence.

## Pilot 1: initial reactive controllers

Version: `db2-reactive-v4-pilot1`. Actual budgets: 80 individuals, 40 generations, 96 decision ticks and 20 recent coarse-position memory entries. Hunger limit 200. The complete batch contains **486 runs / 1,458 repeat evolutions**: two controllers × three generated maps × 81 recipes, each with three real repeats.

| Controller | Map | Recipes reaching 30 | Best median | Median calculation |
| --- | --- | ---: | ---: | ---: |
| Rules | corridors/11 | 16/81 | 75 | 152.53 ms |
| Recurrent | corridors/11 | 22/81 | 73 | 229.81 ms |
| Rules | branches/17 | 48/81 | 80 | 116.24 ms |
| Recurrent | branches/17 | 50/81 | 79 | 192.39 ms |
| Rules | foraging/23 | 40/81 | 80 | 129.63 ms |
| Recurrent | foraging/23 | 39/81 | 80 | 204.52 ms |

Across these cases the rules candidate reached the target in 104/243 runs, with median calculation 134.01 ms; the recurrent candidate did so in 111/243, with median 207.93 ms. Many top recipes improved from initial median zero to 75–80 arrivals. This is genuine improvement of the evaluated populations, not a successful initial route supplied to them. The small recurrent advantage in target counts and the faster rule calculation are both retained; no final architecture choice follows from a single-map-per-family batch.

Important failure: **pace level 1 produced median zero in all 81 runs for each controller.** Independent breadth-first search over the published inclusive wall rectangles, eight unit directions and target circles found minimum unit-flight lengths of 136, 107 and 106 for the three maps. All exceed the 96-tick horizon at pace 1. This is a physical impossibility before controller quality is considered. Diagnostic coordinate witnesses are retained in the pilot evidence and were never passed to the game controller.

No single recipe was exact-best, or within five arrivals of best, on all three cases. However, mutation profile 1 contained a case-best recipe in every case for both controllers; parent pool 1 did so for the rule candidate. The broader target-reaching region under stronger rule mutation (29, 35 and 40 passing runs for profiles 1–3) did not by itself establish different optimal learning profiles. The final population also contained 0/4/8 fresh immigrants by profile: unsuccessful fresh individuals can reduce the final escaped-flock count even after a good policy is found. That conditional ceiling and the late mutation schedule were reported for retuning, rather than dismissed as an architecture result.

Evidence: [manifest](revision4-evidence/development-pilot1/manifest.json), [summary](revision4-evidence/development-pilot1/summary.json), [all records, gzip JSONL](revision4-evidence/development-pilot1/records.jsonl.gz). Course snapshots and diagnostic physical witnesses are in the same directory.

## Pilot 2: geometry and allocation changes

Version: `db2-reactive-v4-pilot2`; still 80/40/96. This development batch measured the rule candidate on all 81 recipes for each map: **243 runs / 729 repeats**. The runtime shortened the branching-family exit and moved the foraging exit, retained the long corridor route, optimized allocations and disabled inactive food/danger observations in hunger-off mode. All measurements here use normal hunger. Multiple changes occurred, so this batch is not a separate causal estimate of each change.

| Map | Recipes reaching 30 | Best median | Pace-1 recipes reaching 30 | Median calculation |
| --- | ---: | ---: | ---: | ---: |
| corridors/11 | 16/81 | 75 | 0/27 | 102.75 ms |
| branches/17 | 81/81 | 80 | 27/27 | 50.75 ms |
| foraging/23 | 31/81 | 78 | 0/27 | 89.38 ms |

Independent unit geometry search now finds a 67-step branch route, while the foraging route is exactly 96 steps and the corridor route remains 136. The short branch allows the slow trait to work, but every recipe currently passes on its default start triplet. This is a warning about an overly easy slice, not a declaration that three-triplet qualification fails: weaker recipes could still occur on the other declared starts. All 81 corridor medians and individual repeat counts exactly match pilot 1, while measured calculation time falls; the other geometries changed and their scores are not an optimization-equivalence comparison.

Evidence: [manifest](revision4-evidence/development-pilot2/manifest.json), [summary](revision4-evidence/development-pilot2/summary.json), [all records, gzip JSONL](revision4-evidence/development-pilot2/records.jsonl.gz), and course snapshots in the same directory.

## Pilot 3: annealed learning and bounded resource costs

Version `db2-reactive-v4-pilot3`, fingerprint `0883aa213f0ccca92b5a5456b19c0c95c3c00052caefc95db9ecf407d7d29cc6`. Budgets are now 80 individuals, 32 generations, 96 ticks and memory 20, with hunger limit 120. All mutation profiles anneal to the same gentle final mutation and zero immigration; their early exploration differs. This is another complete **486-run / 1,458-repeat** development comparison.

| Controller | Map | Recipes reaching 30 | Best median | Median calculation |
| --- | --- | ---: | ---: | ---: |
| Rules | corridors/11 | 1/81 | 75 | 63.36 ms |
| Recurrent | corridors/11 | 5/81 | 74 | 104.37 ms |
| Rules | branches/17 | 58/81 | 80 | 33.95 ms |
| Recurrent | branches/17 | 54/81 | 80 | 62.79 ms |
| Rules | foraging/23 | 72/81 | 80 | 37.53 ms |
| Recurrent | foraging/23 | 70/81 | 80 | 62.28 ms |

Slow pace now passes in 18/27 branch recipes and 27/27 foraging recipes for rules; recurrent counts are 16/27 and 27/27. Every mutation and selection level contains a score-80 recipe on branch and foraging cases. The original long corridor remains a failed qualification candidate, even though some individual recipes succeed. On these three particular cases, rules recipe 2222 stays within five arrivals of best everywhere; recurrent recipes 3222 and 3322 do so. That is a development warning, not evidence of useful stable reversals.

Evidence: [manifest](revision4-evidence/development-pilot3/manifest.json), [summary](revision4-evidence/development-pilot3/summary.json), [all records, gzip JSONL](revision4-evidence/development-pilot3/records.jsonl.gz).

## Broader development admission and rankings

The next bounded search retained **33 candidate audits: 13 accepted, 19 rejected after complete recipe matrices, and one rejected by geometry before evolution**. Each complete matrix has 81 recipes × three declared development triplets × three repeats. The initial sweep used seeds 100–102 in each family; the subsequent search used ascending bounded seed streams and stopped after enough accepted candidates. Two independent requests could be in flight, so one extra accepted corridor map is retained. These qualification timings are contended preparation measurements, separate from the standalone calculation table above.

| Family | First four accepted seeds | Stable passing recipes | Minimum passing on any triplet |
| --- | --- | --- | --- |
| Corridors | 100, 107, 111, 113 | 54, 13, 12, 47 | 54, 12, 12, 47 |
| Branches | 2, 5, 6, 17 | 18, 62, 21, 61 | 14, 60, 18, 58 |
| Foraging | 100, 103, 104, 105 | 16, 41, 13, 18 | 16, 36, 11, 18 |

Corridor 114 also qualified; it remains visible as the extra simultaneous candidate. The count predicate was independently recomputed from every raw repeat matrix. Weak-recipe counts are retained too: a map with too few failing recipes is rejected, even when all settings work. Three initial branch seeds failed for that reason. Corridor 108 had only two dead ends and was rejected before its recipe matrix; it is not recorded as 81 measured failures.

Across all 13 accepted maps × three development triplets, there is **no universal exact-best or within-five recipe**, and no universally case-best level for any of the four choices. Mutation levels 1/2/3 each have strictly best envelope cases (1/2/6 cases). Near-top reversals now occur across multiple maps, rather than only between inferior recipes. For example, recipe 3122 is near best on corridors 100/107 while 3221 scores zero; 3221 is near best on branches 2/6 while 3122 scores 0–3. Each direction has at least two maps and two triplets. The rank analysis also excludes a pair if a third recipe is never worse than either across those families. None of these development findings certify held-out behavior.

This evidence supports choosing the faster compact rules candidate over the recurrent candidate for the frozen trial. It does not establish a general controller superiority claim. Actual final-source qualification and independent evaluation remain required.

Evidence: [search protocol](revision4-evidence/development-admission-pilot3/manifest.json), [all candidate counts](revision4-evidence/development-admission-pilot3/summary.json), [complete candidate responses, gzip JSONL](revision4-evidence/development-admission-pilot3/audits.jsonl.gz), [development ranking analysis](revision4-evidence/development-admission-pilot3/rank-study.json).

## Frozen source and initial pool

The coordinator acknowledged the engineering freeze before independent admission: version `db2-reactive-v4-1`, semantic fingerprint `cffa67f1e0bc3e4cd406a0b7624f2569a50398bc0cfaf28ac0624d3488c825e9`, executable SHA-256 `9609a7b1e6441e130de11cf95ede8bc4ce7012ff5d0e4690d96d2fb251a71e78`, public metadata signature `b7a0a83cb2175092ec4405b70a0c5b0101ce5eebcab4018e7142cd63cee5b274`. The numerical pilot-3 rules, generator, traits and scoring remain unchanged. The exact frozen executable produced **twelve fresh complete accepted audits**; old certificates were not relabeled. Their raw score matrices match the prior development matrices, while their certificates contain the new fingerprint.

Frozen rules: population 80, generations 32, horizon 96, memory 20 recent coarse cells, hunger initially 10 and limited to 120, food relief 24, rune surcharge 2 per crossed unit and bump surcharge 1.5. Diagonal and straight unit movement both count one grid unit. Legal movement pays sensing plus all movement/rune costs before food; a wall aborts the whole stride and costs sensing plus bump surcharge.

| Choice | Level 1 | Level 2 | Level 3 |
| --- | --- | --- | --- |
| Mutation | Initial sigma .18, 0 immigrants | Initial sigma .55, 4 immigrants | Initial sigma 1.1, 8 immigrants |
| Parent pool | Best 40 | Best 20 | Best 8 |
| Echo | Range 4, cost .1/decision | Range 10, cost .4/decision | Range 20, cost 1/decision |
| Pace | Stride 1, cost .5/unit | Stride 2, cost .75/unit | Stride 3, cost 1.1/unit |

All mutation profiles anneal to sigma .025, per-weight probability .25 and zero immigrants at the end. Early search behavior differs; a late immigrant ceiling no longer penalizes stronger profiles. Hunger-off practice intentionally removes these resource costs and does not carry the same balance claim.

Evidence: [canonical pool manifest](revision4-evidence/frozen-initial-pool/manifest.json), [all twelve certificates](revision4-evidence/frozen-initial-pool/summary.json), [full fresh audits, gzip JSONL](revision4-evidence/frozen-initial-pool/audits.jsonl.gz). The eight corridor/foraging preparation requests took approximately 10–17 seconds each with two client workers; these are contended admission times, not per-run latency.

## Independent evaluation in progress

The committed [evaluation plan](revision4-evidence/evaluation-plan.json) preregisters the independent admission stream: ascending seeds 40001–40064 separately for each family, selecting the first three passing maps before evaluating any independent starts. Every rejection and any simultaneous extra candidate remain visible. Evaluation uses all nine selected maps, all 81 recipes and triplets `[8191,131071,524287]`, `[104729,1299709,15485863]`, `[6700417,2147483647,982451653]`. The map stream and all nine search seeds are disjoint from recorded development data. Failed evaluation maps must not be exchanged for better replacements. Final counts, near-top reversals, universal recipes and choice effects remain unverified until this complete batch finishes. Actual trajectory/resource audits and six-run/scan latency remain separate measurements.

The teacher trial still follows a validated prototype handoff; paper layout, template/QR changes, synthetic-data adaptation and any scanner retraining remain deferred.
