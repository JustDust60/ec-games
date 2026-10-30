# Revision 4: current-engine diagnosis before changing the model

Date: 2026-10-30. Read-only investigation of `integration/classroom-revision-3` at `6bd0e9f`. No application source, printed form, model weight or permanent application test was changed. Initial owned temporary servers used loopback port 3053; the retained reproduction below chooses an ephemeral loopback port. Every owned server was stopped after its command. The user-facing app remained stopped.

## Finding

**The current parameter menu can genuinely contain no setting that reaches the default target of 30.** This was reproduced on a previously untested shared starting-population set, even though the default starts reproduce the earlier successful calibration exactly.

This bounded investigation did **not** find a map/start group with zero arrivals under every setting. It also did not find any setting with a median of 80. These are different meanings of “pass”; the user's intended success criterion still needs agreement. The user's latest transient run was unavailable because the server was stopped, so the reproduced setup is evidence of the reported class of problem, not a claim to have recovered their exact run.

The successful revision-3 examples were real, but their four calibrated start sets did not establish that every future shuffle would retain an available winning setting. The prior [calibration report](../validation/revision3-runtime.md) explicitly limited that claim. The new reproduction exposes that gap rather than contradicting the recorded baseline.

## Tight public-HTTP reproduction

Retained [public HTTP reproduction](revision4-evidence/reproduce-menu-failure.py), run from the repository root:

```sh
python3 docs/research/revision4-evidence/reproduce-menu-failure.py
```

The command starts and stops its own real optimized server, applies five public shuffle actions to an otherwise fresh setup, evaluates all nine paper choices through preview and explicit Start, then asserts that at least one reaches target 30. It fails deterministically in approximately 0.49 seconds:

```text
shuffles: 5
maze: 0
hunger: normal
seeds: [386300352, 1287833218, 598781722]
medians, ordered M1/O1 through M3/O3: [0, 15, 29, 0, 0, 3, 0, 0, 0]
FAIL: all nine available settings miss target 30
```

It was repeated from a fresh server with identical results, including the retained ephemeral-port harness. Its exit status 1 is the expected reproduced baseline failure, not a claimed implementation fix. In particular, M1/O2 repeats are `[40,15,3]` and M1/O3 repeats are `[43,24,29]`; neither median reaches 30. This is a failure of the whole offered menu, not merely one poor recipe.

The portable reproduction recipe uses only the [published HTTP contract](../specs/http-interface.md):

1. Start an isolated fresh release server from the project root on an unused loopback port. Initial settings are maze 0, normal hunger, target 30.
2. Send `POST /api/settings/shuffle` with `{}` exactly five times. Verify the resulting public seeds above with `GET /api/state`.
3. For every `M,O` in `1..3 × 1..3`, send `POST /api/preview` with `{"input":"1 E M O"}`. Send the returned draft to `POST /api/run` as `{draft_id:draft.id, submission:draft}`.
4. Poll `GET /api/runs/{run_id}` until calculation is complete. Record `result.repeats[*].arrivals`, `median_arrivals` and `reached_target`.
5. The maximum of the nine medians is 29. Stop the owned server. Reproducing the setup uses public shuffle actions, without modifying internal RNG state or inserting a genome.

Raw measurements are retained with the diagnosis:

- [All 270 matrix runs](revision4-evidence/matrix.json), with public settings/results.
- [Pinned normal-hunger failure](revision4-evidence/pinned-normal.json).
- Controlled comparisons: [hunger off](revision4-evidence/pinned-off.json), [default starts](revision4-evidence/default-starts.json), and [alternate map](revision4-evidence/alternate-map.json).

The original bounded sweep scratch script remains at `/private/tmp/ec-games-revision4-diagnosis.py`. The retained minimal harness above is sufficient to reproduce the actual menu failure without that scratch file.

The tested executable is the actual `target/release/ec-games`, newer than both Rust sources, with SHA-256 `303a94636ff174c7f31c59f13924cac5e64d235a4ea9ff9c8166997e3330b6cd`. Its public engine version is `db2-maze-v3`. All 54 baseline runs on the six maps match the previously published medians exactly, providing a strong check against testing a stale incompatible engine. No full rebuild or speculative source patch was needed for diagnosis.

## Ranked hypotheses and controlled comparisons

The ranked list was sent to the parent before adaptive probes; the parent presented it to the user before comparisons proceeded.

1. **Uncalibrated starting populations can stall within the fixed search budget.** Prediction: the pinned set repeatedly fails, while changing only the starts to the default set restores an offered winner. **Supported:** pinned best 29; default-start best 37.
2. **Hunger and its resource-aware guidance are the principal blocker.** Prediction: disabling hunger while retaining the pinned map/starts restores a target-reaching recipe. **Not supported by this case:** the best becomes 28, still below 30. This does not establish that hunger never affects difficulty; it rules out “just turn hunger off” as a sufficient fix for this reproduction.
3. **The observed success criterion differs from the software's target.** Prediction: the same results pass a first-escape criterion but fail target 30 or all 80. **True of this case**, but the user's intended criterion remains a product decision rather than a diagnosis assumption.
4. **The offered recipes have a dominant mutation choice across a narrow course family.** Prediction: the same mutation option wins across unseen starts/maps rather than producing meaningful strategy changes. **Strongly supported in this bounded matrix:** every best recipe uses M1; medium and frequent mutation never reach target 30.

Each adaptive probe changes one exposed setup variable relative to the pinned failure:

| Setup | Nine medians, M1/O1 through M3/O3 | Best | Target 30 |
| --- | --- | ---: | --- |
| Pinned: map 0, shuffle 5, normal | 0,15,29,0,0,3,0,0,0 | 29 | Fail |
| Same pinned setup, hunger off | 8,20,28,0,4,6,0,0,0 | 28 | Fail |
| Same map/profile, default starts | 0,37,0,0,0,2,0,0,0 | 37 | Pass |
| Same starts/profile, map 1 | 0,37,33,0,0,1,0,0,0 | 37 | Pass |

The actual commands are the scratch repro with `--hunger off`, `--shuffles 0`, or `--maze 1`, respectively. The default pinned command remains the failing feedback loop; no application fix is claimed.

## Bounded matrix beyond the previous calibration

The initial sweep evaluated the default starts and four genuinely unseen start sets, numbered by how many public shuffle actions produce them. It did not replay all 432 earlier calibration runs or both profiles.

| Shuffle count | Shared seeds | Maps whose best median is below 30 |
| ---: | --- | --- |
| 0 | 314159,271828,161803 | None |
| 4 | 3538697622,166506669,1994532477 | None |
| 5 | 386300352,1287833218,598781722 | 0 and 2; best 29 on both |
| 6 | 3759214122,541255700,2345134104 | None |
| 7 | 3413806701,844150108,2796331981 | None |

Total: **270 normal-hunger runs / 810 repeat evolutions**, consisting of 54 baseline runs and 216 new-start runs. Across 30 map/start groups, 2 have no recipe reaching 30, none has every median zero, and none reaches a median of 80. The median range is 0–51. This is bounded evidence, not an estimated universal failure probability.

Parameter separation in that matrix:

| Mutation option | Runs | Positive medians | Medians at least 30 | Maximum median |
| --- | ---: | ---: | ---: | ---: |
| M1, 1% per movement | 90 | 63 | 52 | 51 |
| M2, 5% per movement | 90 | 29 | 0 | 4 |
| M3, 20% per movement | 90 | 0 | 0 | 0 |

M1/O2 is best in 16 map/start groups; M1/O3 is best in 14. Thus parent-selection preferences change, but mutation 1 dominates all 30 tested problems. More menu entries alone would not demonstrate the user's desired map-dependent decisions; that needs explicit evaluation in the next prototype.

## What the current “model” actually does

These are source facts, read after establishing the public feedback loop:

- The simulation has no bat-control neural network. Each individual inherits a fixed array of 120 eight-direction movement genes, sampled randomly initially. It executes those movements without sensing, reacting or learning within its flight; collision terminates the flight. See [`archived bats-v3.rs`](revision4-evidence/bats-v3.rs#L7), [`fly`](revision4-evidence/bats-v3.rs#L288), and [`initial`](revision4-evidence/bats-v3.rs#L389).
- A global reverse shortest-cost field guides ranking. It knows map geometry and static movement costs, excludes future one-time food, and rewards useful best prefixes. It guides evolutionary selection rather than steering the bat or inserting a route. See [`Course::new`](revision4-evidence/bats-v3.rs#L213), [prefix credit](revision4-evidence/bats-v3.rs#L346) and [rank](revision4-evidence/bats-v3.rs#L370).
- Population 80, 60 evaluated generations, 120 genes, one unchanged elite, single-point crossover, parent pools 40/20/8 and mutation 1/5/20% per movement are fixed. The teacher cannot currently adjust controller structure, population, generations or genome length. See [budgets](revision4-evidence/bats-v3.rs#L7), [reproduction](revision4-evidence/bats-v3.rs#L404), [paper choices](revision4-evidence/bats-v3.rs#L458), and [HTTP settings](../../src/runtime.rs#L1068).
- “Новый лабиринт” cycles six variants, rather than sampling a broad procedural distribution. The three branch arrangements and reflections retain the same safe/risky main-route structure. See [course construction](revision4-evidence/bats-v3.rs#L57) and [map control](../../src/runtime.rs#L1057).
- New procedural course designs that move the entrance/exit or change dimensions must generalize actual physics/distance indexing too: current flight start, collision bounds and arrival checks use the agreed 100×80/start/exit constants. Course metadata alone would not change those rules. This is not a current mismatch because the shipped family uses those same constants. See [constants](revision4-evidence/bats-v3.rs#L10), [physical helpers](revision4-evidence/bats-v3.rs#L260) and [distance indexing](revision4-evidence/bats-v3.rs#L247).
- The paper-recognition neural model is a separate scanner component. Improving bat controllers does not itself require scanner retraining. That becomes relevant when the agreed paper fields/template change, after the requested user trial.

## Implication for the next design round

The user's requested prototype should prove three separate properties: useful routes are physically feasible; the offered learning/controller settings can actually reach the agreed success criterion on held-out generated problems/starts; and different problems reward different meaningful choices. A real teacher trial must occur before paper redesign/scanner work. This investigation identifies the current gap; it does not silently choose a replacement controller, raise budgets, weaken the goal, or implement new forms.

Historical source note: fixed-plan engine citations refer to the uncompiled [revision-3 source archive](revision4-evidence/bats-v3.rs), byte-identical to `git show 6bd0e9f:src/bats.rs`. Runtime line references in these historical findings describe that baseline; inspect `git show 6bd0e9f:src/runtime.rs` for its original wiring. The active revision-4 engine is `src/bats_v4.rs`.
