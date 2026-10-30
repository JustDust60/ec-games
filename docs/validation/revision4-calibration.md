# Revision 4 controller calibration and frozen evaluation

The frozen compact rules controller passed the preregistered nine-map independent evaluation. This report retains the preceding failed development cases, full admission history and the frozen acceptance evidence. It does not establish teacher-trial acceptance, physical photo/projector readiness or six-run latency; those require separate checks. The user-facing app remains stopped, and every owned experiment server has been stopped.

## Public measurement method

The [calibration client](revision4-evidence/calibrate.py) calls the actual Rust application's `POST /api/bats/experiment` interface. It inspects published course/level/budget metadata, evaluates all 81 recipes, checks the returned controller/recipe/seeds and physical course identity, and journals actual repeat counts, medians, initial-generation scores, generation checkpoints and timings. It does not import simulation helpers, supply genomes or insert a path. A failed or interrupted sweep retains partial evidence instead of manufacturing a complete result.

Development cases were declared as corridors/11, branches/17 and foraging/23, using starts `[314159,271828,161803]`. These map/start instances are now development data and are excluded from future held-out evaluation. Both policies received the same observations, physical rules and search budgets. Their random weight-vector dimensions differ; these are measurements of the complete candidate controllers under these budgets, not a universal claim about neural versus rule-based navigation.

Commands use an explicitly supplied optimized binary and the repository root as the asset directory:

```sh
python3 docs/validation/revision4-evidence/calibrate.py \
  --binary target/release/ec-games --app-root . \
  --output output/calibration-development --phase development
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

The next bounded search retained **33 candidate audits: 13 accepted, 19 rejected after complete recipe matrices, and one rejected by geometry before evolution**. Each complete matrix has 81 recipes × three declared development triplets × three repeats. The initial sweep used seeds 100–102 in each family; the subsequent search used ascending bounded seed streams and stopped after enough accepted candidates. Two independent requests could be in flight, so one extra accepted corridor map is retained. These qualification timings are contended preparation measurements, separate from the single-client development calculation measurements above.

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
| Mutation | Exploration scale .18, 0 immigrants | Exploration scale .55, 4 immigrants | Exploration scale 1.1, 8 immigrants |
| Parent pool | Best 40 | Best 20 | Best 8 |
| Echo | Range 4, cost .1/decision | Range 10, cost .4/decision | Range 20, cost 1/decision |
| Pace | Stride 1, cost .5/unit | Stride 2, cost .75/unit | Stride 3, cost 1.1/unit |

At reproduction generation `g`, let `d=(1-g/32)^3`. Per-weight mutation probability is `.25 + (p-.25)*d`, with profile probabilities `p=.22/.35/.5`; uniform perturbation half-width is `.025 + scale*d`. Immigrants taper from 0/4/8 toward zero by 70% of the generations. Profiles approach the same gentle late phase; a forced final immigrant ceiling no longer penalizes stronger profiles. Hunger-off practice intentionally removes these resource costs and does not carry the same balance claim.

Evidence: [canonical pool manifest](revision4-evidence/frozen-initial-pool/manifest.json), [all twelve certificates](revision4-evidence/frozen-initial-pool/summary.json), [full fresh audits, gzip JSONL](revision4-evidence/frozen-initial-pool/audits.jsonl.gz). The eight corridor/foraging preparation requests took approximately 10–17 seconds each with two client workers; these are contended admission times, not per-run latency.

The runtime's real HTTP suite passed against the packaged frozen engine. `actual_replays_obey_swept_walls_upfront_affordability_and_single_use_food` reconstructs movement and resource arithmetic from published geometry across 240 initial individual traces on three generated cases, requiring actual bump, rune and food witnesses. Local observation and recurrent-state cases verify bounded sensing, real state changes and reset. `fixed_problem_and_rng_starts_reproduce_actual_learning_and_leader_replay` makes two separate calculations and compares progress, repeats, genotype, inheritance, all 80 trajectories and leader observations after removing only elapsed time; a changed RNG triplet changes the genotype. These tests use public HTTP and independently worked geometry/cost rules, rather than private engine helper calls. The runtime owner reports 54 passing normal Rust cases; final integration checks and performance measurements remain the coordinator's separate evidence.

## Independent evaluation

The committed [evaluation plan](revision4-evidence/evaluation-plan.json) preregisters the independent admission stream: ascending seeds 40001–40064 separately for each family, selecting the first three passing maps before evaluating any independent starts. All **27 complete admission audits** are retained: 11 accepted candidates and 16 rejected candidates. Two additional foraging maps completed concurrently; they were retained as extras and were not substituted into the selected cohort. The nine selected maps and their frozen certificates were committed in `e09a20d` before evaluation.

Evaluation then used all nine maps × 81 recipes × three independent triplets: **2,187 real runs / 6,561 repeat evolutions**. Triplets are `[8191,131071,524287]`, `[104729,1299709,15485863]`, `[6700417,2147483647,982451653]`. All nine seeds, selected map identities and actual geometries are disjoint from development data. No map, recipe or failed evaluation case was replaced. Every reported median was recomputed from the actual three repeat counts; the executable, signature, controller and course geometry were checked throughout.

| Family / seed | Passing recipes on triplets 1 / 2 / 3 | Recipes passing on at least 2 triplets |
| --- | --- | ---: |
| Corridors / 40005 | 32 / 32 / 24 | 28 |
| Corridors / 40008 | 32 / 25 / 30 | 29 |
| Corridors / 40011 | 28 / 37 / 32 | 34 |
| Branches / 40004 | 63 / 67 / 64 | 67 |
| Branches / 40008 | 81 / 76 / 79 | 80 |
| Branches / 40009 | 55 / 57 / 57 | 56 |
| Foraging / 40001 | 73 / 79 / 73 | 76 |
| Foraging / 40003 | 51 / 48 / 44 | 47 |
| Foraging / 40004 | 50 / 43 / 50 | 45 |

All nine maps exceed the required four passing recipes on every triplet and eight stable recipes. Across the full matrix, 1,382/2,187 recipes reached 30; 751 produced zero. The overall median score was 75, median initial score zero and median improvement 75. One genuine curve on corridor 40005 / triplet 1, recipe `{mutation:1,selection:3,echo:3,pace:3}`, has median arrivals `0 → 79 → 80 → 80 → 80` at generations `1,8,16,24,32`. No path or winning genome was supplied.

Near-top reversals also pass. In the table, A is `{mutation:2,selection:3,echo:1,pace:2}` and B is `{mutation:1,selection:2,echo:3,pace:3}`. Each array includes all three evaluation triplets, including the failures. Every case's best score is 80.

| Map | A medians | B medians | Favored near-top direction |
| --- | --- | --- | --- |
| Corridors / 40008 | 79 / 0 / 79 | 0 / 0 / 0 | A on 2 triplets |
| Corridors / 40011 | 80 / 78 / 0 | 0 / 0 / 0 | A on 2 triplets |
| Branches / 40004 | 0 / 56 / 0 | 80 / 79 / 78 | B on 3 triplets |
| Branches / 40008 | 72 / 0 / 74 | 80 / 80 / 80 | B on 3 triplets |

Thus each direction has at least two of three maps and two of three triplets, a margin of at least five, and a preferred recipe within five of best. A second qualifying reversal uses A against `{mutation:1,selection:1,echo:3,pace:1}` in the foraging family. The complete finite search excludes a pair if a third recipe is never worse than both across the compared families. There is no universally exact-best or within-five recipe across the 27 cases.

**Learning-level caveat:** selection level 3 (best eight parents) contains a case-best recipe in every evaluation case. Mutation has no such universal envelope level. This selection envelope is not pointwise dominance: with other choices fixed, levels 1/2/3 respectively have 176/244/200 pairwise advantages of at least five arrivals. On corridor 40005 / triplet 1, `{mutation:3,selection:1,echo:3,pace:3}` scores 76 while changing selection to 3 scores 68; `{mutation:1,selection:3,echo:2,pace:2}` scores 78 while changing selection to 1 scores 13. Every level of every choice has a near-top matched-setting advantage somewhere. These are finite observed counterexamples and tradeoffs, not a guarantee for arbitrary future generated maps.

The single-client evaluation measured median calculation 46.83 ms; [timing details](revision4-evidence/frozen-evaluation/timing.json) include tails and family differences. These are calculation measurements during evaluation, not an isolated classroom throughput claim. Six-run/native-upload contention, animation, memory and physical rehearsal remain the coordinator's separate evidence.

Evidence: [frozen selection and signature](revision4-evidence/frozen-evaluation-manifest.json), [all admission decisions](revision4-evidence/frozen-admission/summary.json), [admission raw responses, gzip JSONL](revision4-evidence/frozen-admission/audits.jsonl.gz), [evaluation manifest](revision4-evidence/frozen-evaluation/manifest.json), [full assessment and recipe summaries](revision4-evidence/frozen-evaluation/summary.json), [all actual run records, gzip JSONL](revision4-evidence/frozen-evaluation/records.jsonl.gz), [matched choice effects and learning curves](revision4-evidence/frozen-evaluation/choice-effects-and-learning.json). The assessment's outcome-verification field remains false because global product/trial outcomes are owned by the coordinator; its acceptance predicates are computed from these actual observations.

The [one-choice manual cases](revision4-evidence/frozen-initial-pool/manual-one-knob-cases.json) contain eight unconfounded pairs on initial-pool branch 2 and foraging 100: exact recipes, raw default three-repeat counts and all three audited triplet medians. Their ranges are finite observed seed ranges, not confidence intervals or guarantees. For example, changing only mutation on foraging 100 from `{mutation:3,selection:3,echo:3,pace:2}` to mutation 1 changes default counts from `[80,80,72]` (median 80) to `[74,0,0]` (median zero); the audited median ranges are 78–80 and zero respectively. The actual teacher trial remains pending.

Recompute the registered admission ordering, certificate identity, raw medians, disjoint geometry, complete 2,187-run matrix and hard acceptance predicates without launching a server:

```sh
python3 docs/validation/revision4-evidence/verify.py
```

This check passed against the committed raw evidence. Evidence manifests contain hashes and relative artifact references, with no opaque session identities or ephemeral executable/server paths.

The teacher trial still follows a validated prototype handoff; paper layout, template/QR changes, synthetic-data adaptation and any scanner retraining remain deferred.
