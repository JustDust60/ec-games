# Revision 5 independent calibration — development evidence

This work prepares measurement for GitHub #26 under #23. The selected new engine has **not** been frozen. No revision-5 default, score-band, runtime or teacher outcome is certified here. The current user's server and state are not queried or changed by this harness.

## Current scope

The agreed contract preserves 80 bats, the median of three genuine repeat counts, target 30, four paper choices and parent pools 40/20/8. Every presented classroom level needs at least three distinct actual passing recipes on each of the three offered fixed start triplets. The initial six levels additionally need actual medians in 30–44, 45–64 and 65–80 bands on the default triplet. Report other triplets' actual bands without requiring all three. Additional generated levels must disclose their measured bands; all three are not mandatory there. Starting variation is conditional on measured completion/robustness benefit, not a device to manufacture partial scores.

The ordinary-run target is at most 3 seconds per team during six concurrent runs, with a 10-second hard limit. Qualification preparation is measured separately. This client records actual calculation and request times; it does not establish six-run/classroom latency.

## Prepared measurement boundaries

The measurement seam is the native app's existing public `POST /api/bats/experiment` route. The client starts its own process on an ephemeral loopback port, uses only that process, records the executable hash and actual returned metadata, and stops it in `finally`. It has no live-server URL option and never uses the teacher's launch port. It imports no engine helper, supplies no genotype/path and does not mutate team state.

Each result is checked against requested controller, recipe, three RNG starts, actual population and observed geometry. Repeat counts must be integer values in 0–80, and their independently recomputed median must match the reported score. Returned metadata/signatures must remain stable within each measured arm. A changed budget/search option must be visible in actual returned metadata, not merely copied from the request into a client manifest.

The first bounded [sample plan](revision5-evidence/development-sample-plan.json) covers the six initial `2222` cases, the two actual failed recipes, a physically impossible slow corridor and one independently recorded attainable comparison. These are historical development references, not new holdout data. Their literal expected counts come from prior raw native records and the reported user failures. Candidate plans must remove those old expected-score assertions when evaluating changed physics/search; they retain the same problem/recipe identities for comparison.

The first candidate implements only `search.generations` and `search.horizon`. The client sends additional options only after the runtime owner confirms their implementation and actual response fields. None of these experimental arms selects a classroom default.

## Freeze and final cohort protocol

1. Development: compare a bounded declared set of candidate arms on prior development problems. Record all outcomes, failures, initial/final learning and compute costs. Increase case count deliberately only after a candidate demonstrates relevant capability. Do not search arbitrary RNG starts until a preferred recipe wins.
2. Freeze: coordinator records the exact selected source/configuration fingerprint, optimized executable SHA-256, public metadata signature, fixed starts, budgets and variation decision. No final qualification/evaluation claim is made before this acknowledgment.
3. Initial levels: freshly evaluate all 81 recipes for each of the six distinct initial levels on all three offered triplets (1,458 calculations). Retain raw three-repeat counts, all medians, failures, physical descriptor hashes and chosen distinct teacher benchmark recipes. Check all three bands on the default triplet and at least three passing recipes on each offered triplet against actual scores. Native full-menu qualification may return these literal matrices and issue the native certificate; the independent client recomputes all predicates and crosschecks selected ordinary experiments. Certificates are newly computed, never relabeled revision-4 evidence.
4. Additional admission: follow a preregistered ascending stream with a finite candidate bound, retaining every rejection. Select the first three qualifying distinct maps per family before inspecting independent evaluation starts. Its admission predicate includes at least three passing recipes on the starts for which a classroom certificate is offered. Do not infer the initial-level three-band promise for every additional map.
5. Held out: at least nine freshly selected maps, three per family, on declared independent start triplets. Check no development seed/start or physical-geometry collision, record the full matrices and every failed case, and report three-solution coverage and distributions. No failed map/recipe/start substitution. Thresholds and active/default-start scope must be written into the frozen protocol before execution.
6. Report: independent verifier recomputes counts/bands/medians and cohort selection from retained raw records and checks hashes/signatures. Findings describe finite measured behavior, not a guarantee for every arbitrary random evolution. The coordinator's review, full browser suite, six-run/native-upload rehearsal and teacher acceptance remain separate.

A proposed future admission stream and independent starts will be reserved only when the engine is frozen and checked against all development data. This prework deliberately does not consume or claim a final cohort.

## Operational ownership

Local binary paths, temporary server logs/ports and session identities remain operational state. Committed records contain hashes and semantic descriptors rather than those runtime paths. The existing live app, served assets and recognition models stay untouched. Every owned process must stop on success, protocol error or interruption; interrupted measurement retains its completed journal and incomplete manifest.

## Public-client smoke result

The bounded historical sample was executed on an owned ephemeral server using the unchanged optimized revision-4 binary. All ten requested reference outcomes reproduced: the six 2222 medians were 80/0/77/75/76/76, both actual failed recipes had median 0, slow corridor 1111 had 0, and the attainable 1112 comparison had repeats 79/77/80, median 79. This checks the measurement client against independent literal observations. It is not revision-5 acceptance. [Raw records and provenance](revision5-evidence/reference-baseline/manifest.json) preserve the actual returned results and source/binary hashes. The owned server stopped successfully; its operational log is not committed.

## Capacity pilot 1

The [declared plan](revision5-evidence/pilot1-plan.json) compared four arms on the same 20 cases: the six initial physical maps with recipes 1111, 2222 and 3333, plus exact prior failures branches/2/3332 and foraging/100/1222. All used the unchanged triplet 314159/271828/161803, genuine 80-bat populations, three repeats, and no starting spread. No cases or unfavorable repeats were dropped. This is a partial recipe sample, not six complete menus.

The immutable executable identified itself as `db2-reactive-v5-pilot1`, semantic fingerprint `5e12204f4a1c70ecdcc97f9c4ab3066f55c9658a0ea0de6e112d9caa1cb6ec9c`, executable SHA-256 `ebbf4441d7ec79c7c9ee979cb012993eb22348ed320df1cac2c54f9a61944e06`. [Provenance and raw results](revision5-evidence/development-pilot1/manifest.json), [per-map summaries](revision5-evidence/development-pilot1/summary.json) and the [20-case comparison](revision5-evidence/development-pilot1/analysis.json) retain the full evidence.

| Controller / generations / horizon | Passing cases / 20 | 30–44 | 45–64 | 65–80 | Median calculation ms | Maximum calculation ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Rules / 32 / 96 | 9 | 0 | 1 | 8 | 44.43 | 81.47 |
| Rules / 64 / 192 | 11 | 0 | 1 | 10 | 87.26 | 298.65 |
| Rules / 128 / 256 | 11 | 0 | 1 | 10 | 169.51 | 659.36 |
| Recurrent / 64 / 192 | 13 | 2 | 1 | 10 | 139.98 | 432.16 |

These are sequential, single-client native calculation timings. They do not establish six-concurrent request latency, progress, playback or classroom readiness.

Longer flights made corridor/100/1111 pass: medians 0 → 71 → 77 across the three rules arms, and 79 with recurrent. More evolution did not monotonically improve the original foraging/100/1222 failure: raw repeats were 0/0/78, then 55/0/80, then 0/0/79; recurrent produced 75/55/48. The exact branching failure, branches/2/3332, remained 0/0/0 in every arm. Branches/2/2222 and /3333 also stayed at median zero. Recurrent increased the number of passing sampled cases and produced two partial passing-band results, but no arm demonstrated all three bands on every initial map. A new engine freeze or full qualification is not justified by this sample.

## Resource and policy pilot 2

The second immutable executable uses source `e8db1da463ecf5b753627f41eed5959cc557787c`, semantic fingerprint `1e5ca19ab77203229742c4cf881d172a716137ce1f2d147ff1029fe1806b7e94`, binary SHA-256 `9ac81ff0192fc27bff41024a2127ec2f8fffd42695da07c02d7673a718ac95ed`. All following stages use 64 generations, horizon 192, the same declared triplet, zero starting spread and three actual 80-bat repeats. Stages were declared sequentially before their outcomes, not selected from a hidden larger search.

Stage A ([plan](revision5-evidence/pilot2-stage-a-plan.json), [raw provenance](revision5-evidence/development-pilot2-stage-a/manifest.json), [analysis](revision5-evidence/development-pilot2-stage-a/analysis.json)) is the declared 24-calculation branches/2 comparison. Entries below list medians for 1111 / 2222 / 3332 / 3333.

| Controller | Hunger limit 120 | Hunger limit 180 |
| --- | --- | --- |
| Rules | 77 / 0 / 0 / 0 | 78 / 80 / 80 / 0 |
| Recurrent, 4 units | 34 / 0 / 0 / 0 | 77 / 80 / 77 / 75 |
| Memory, 8 units | 71 / 0 / 0 / 0 | 64 / 74 / 71 / 79 |

All three controllers' exact prior 3332 failure remained 0/0/0 at limit 120. At 180 their raw repeat counts became 79/80/80, 69/77/80 and 76/71/67 respectively. Most generation-one counts were 0–2, so final success was not supplied as an initial winner. Increasing controller memory alone did not fix the resource failure. The memory model's 1111 median fell from 71 to 64 when resources increased; a lower score is not itself evidence of a better model.

Stage B ([plan](revision5-evidence/pilot2-stage-b-plan.json), [raw provenance](revision5-evidence/development-pilot2-stage-b/manifest.json), [analysis](revision5-evidence/development-pilot2-stage-b/analysis.json)) adds 18 calculations on three retained controls. Entries list corridor/100/1111, foraging/100/1222 and branches/5/3333.

| Controller | Hunger limit 120 | Hunger limit 180 |
| --- | --- | --- |
| Rules | 71 / 55 / 0 | 77 / 0 / 80 |
| Recurrent, 4 units | 79 / 55 / 80 | 67 / 78 / 79 |
| Memory, 8 units | 53 / 62 / 80 | 15 / 77 / 65 |

The recurrent/180 candidate passes all seven sampled cases across A/B; rules and memory each fail one. Memory's corridor/180 repeats are 66/15/1, so its larger state is not a general improvement. The maximum sequential calculation observed was 1,000 ms for memory, and 545 ms for recurrent. These figures do not certify concurrent latency.

Three [actual final-flight replay reproductions](revision5-evidence/development-pilot2-replays/manifest.json) preserve the corresponding native traces. Rules/3332/120 has 80 hunger stops; rules/3332/180 has 79 arrivals and one hunger stop in repeat zero. Memory/corridor/180 has 66 arrivals, 13 horizon stops and one hunger stop in repeat zero, while its other repeats' 15/1 outcomes remain visible. The experimental route intentionally returns repeat zero, which need not be the median repeat. The collector's initial incorrect median assumption failed and is [retained with its original source](revision5-evidence/development-pilot2-replay-contract-probe/manifest.json); the corrected check compares replay arrivals to the explicitly returned repeat's actual count. Both owned processes stopped.

## Genuine mutation-schedule comparisons

Stage C ([plan](revision5-evidence/pilot2-stage-c-plan.json), [raw provenance](revision5-evidence/development-pilot2-stage-c/manifest.json), [analysis](revision5-evidence/development-pilot2-stage-c/analysis.json)) holds recurrent/64/192/180 and the other three paper choices at 222. It compares mutation levels 1/2/3 on all six initial maps. A common late perturbation floor `[0.025,0.025,0.025]` yields 18/18 passing cases, with 0 passing-band, 1 middle and 17 high results. Distinct actual floors `[0.05,0.2,0.5]` also yield 18/18 passing, with 0 passing-band, 8 middle and 10 high. They alter genuine inherited offspring and search; they do not clip arrival counts or prescribe failures. This sample establishes neither universal improvement nor all requested bands.

Stage D ([plan](revision5-evidence/pilot2-stage-d-plan.json), [raw provenance](revision5-evidence/development-pilot2-stage-d/manifest.json), [analysis](revision5-evidence/development-pilot2-stage-d/analysis.json)) compares `[0.05,0.3,0.8]` and `[0.05,0.5,1.0]` for recipes 2222/3222 on the six initial maps: 24 further actual calculations. Both pass all 12 cases. The first has bands 1/6/5; the second 2/8/2. Stronger perturbations are not uniformly score-reducing: branches/2/3222 rises 54→64, foraging/100/2222 rises 44→51, and both sampled branches/5 recipes improve. Different mutation choices can rank differently across problems. Selecting a schedule still requires useful completion and real learning evidence, not a preference for lower numbers.

These 102 pilot-2 calculations retain every observed case and repeat. They justified the single subsequent development menu audit below. No starting-spread experiment, broad RNG-start search, new certificate or held-out claim has been made; final qualification still requires the coordinator's frozen source/configuration acknowledgment and fresh evidence.

## Complete initial-menu development audit

The runtime owner selected recurrent/64/192, finite hunger 180, floors `[0.05,0.5,1.0]` and zero spread for one [declared development audit](revision5-evidence/pilot2-initial-menu-plan.json). It completed all 486 cases on the original six physical maps and default triplet, with no map/start/recipe substitutions. [Raw provenance](revision5-evidence/development-pilot2-initial-menu/manifest.json), [every raw response](revision5-evidence/development-pilot2-initial-menu/records.jsonl.gz) and [descriptive menu analysis](revision5-evidence/development-pilot2-initial-menu/menu-analysis.json) are retained. The independent verifier checks all 1,458 repeat counts and actual 64-generation progress per repeat.

| Original map | Passing / 81 | Median zero | 30–44 | 45–64 | 65–80 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Corridors 100 | 81 | 0 | 5 | 37 | 39 |
| Branches 2 | 59 | 15 | 9 | 29 | 21 |
| Foraging 100 | 57 | 10 | 12 | 33 | 12 |
| Corridors 107 | 49 | 8 | 17 | 22 | 10 |
| Branches 5 | 79 | 0 | 3 | 31 | 45 |
| Foraging 103 | 64 | 0 | 21 | 24 | 19 |

All six development menus have many genuinely passing recipes and all requested bands. Every map's median generation-one score is zero; median gains across its 81 recipes range from 36 to 67. The analysis retains reproducible teacher-only examples and their raw counts, including unsuccessful individual repeats rather than hiding them behind a median.

Matched changes in parent count, echo and pace produce near-best reversals across problems. For example, 1111 versus 1131 changes only echo: branches/2 scores 76 versus 0, while foraging/100 scores 1 versus 76. No near-best matched mutation reversal was found on this finite default-triplet cohort; earlier mutation ranking differences are genuine but do not establish that every mutation level is optimal somewhere. Broader frozen evaluation must retain this distinction.

Sequential development calculation medians range from 188–366 ms per map, with a maximum 722 ms. A separate six-request [client smoke](revision5-evidence/client-concurrency-smoke/manifest.json) reproduced all six previously recorded literal recipe-2222 repeat vectors. The new client records campaign-relative request intervals; the verifier independently confirms six overlapping requests and the configured bound of six. Observed request times were 183–399 ms. This checks concurrent request isolation and client bookkeeping, not the coordinator's final release latency/progress/upload/playback rehearsal.

Exact sequential client sources are archived as [v1](revision5-evidence/clients/measure-v1.py) and [v2](revision5-evidence/clients/measure-v2.py). Existing development records retain their original hashes and phases. The current client journals every response in an in-flight batch before stopping on a validation failure, and never exceeds six requested calculations at once. Final native qualification/admission clients will retain rejected audits as well as accepted ones.

## Artifact verification

The independent [verifier](revision5-evidence/verify-measurement.py) recomputes actual repeat medians, recipe/start preservation, exact declared case coverage, physical course identity, per-generation progress, metadata signatures and band summaries from retained raw HTTP responses. The reference, both capacity pilots, complete initial development menu and concurrent smoke pass. Their exact measured source hashes remain checkable against the archived clients. A deliberate fabricated-median copy is rejected.

The client rejects an over-budget plan before server startup: a deliberately bounded 79-case invocation of the 80-case plan fails. The unchanged engine rejects unimplemented search fields with HTTP 400. A valid request whose expected metadata incorrectly claims longer budgets fails the client's inspect check before any calculation. Both protocol-error probes retained incomplete manifests and stopped their owned processes. These checks validate measurement safeguards, not game outcomes.

Reproduce the retained pilot check without starting a server:

```sh
python3 docs/validation/revision5-evidence/verify-measurement.py \
  --measurement docs/validation/revision5-evidence/development-pilot1 \
  --plan docs/validation/revision5-evidence/pilot1-plan.json \
  --client docs/validation/revision5-evidence/clients/measure-v2.py
```

Classroom grade/default guarantees, fresh qualification, held-out evaluation and user trial remain unverified.
