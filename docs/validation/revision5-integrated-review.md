# Independent integrated checkpoint review

Reviewed exact integration **8dc5a7af1f3cd208e85e1653cafc1157b2408604**. Functional staged source is **11c007344c3efda1a2c393fff1361cdc3bf3db6f**; application source, assets, model/data code and build scripts are unchanged between those commits. The final changes are browser-test isolation/assertions and documentation. Critical game source remains `5502c61`, fingerprint **`d77410dc1afc48ee973e73990413959ad3c445b10c433c7fb9ea65011f51e000`**, covered by my prior pre-freeze audit.

**One actionable documentation finding (D1); no new application/model/package defect found. The unchanged robust-ranking gate remains FAILED, so this report does not establish overall product, release or teacher acceptance.** A new regular-foraging experiment outside this checkpoint was not reviewed or accepted.

## D1 — P2: historical trial launches the mutable current package, so its declared scores do not reproduce

**Location:** `docs/trials/bats-revision5.md:9–18`, with the affected historical table at lines 31–50 (for example line 36).

The document correctly labels its evidence as first-freeze `db2-reactive-v5`, G64, fingerprint `452fda2c…`. Its launch procedure nevertheless tells the reader to run `./.local/releases/revision5/run.sh`, which now launches G128/balanced-castle fingerprint `d77410dc…`. The following instructions say to keep the fresh server's maps/settings for the old table.

Concrete mismatch from the literal source-bound native evidence: the table calls `2 E 3 3 3 3` on branches-2 a passing **37 / 80**, with repeats **37 / 0 / 49**. On the current staged package's checked default profile, that exact map/recipe has repeats **28 / 5 / 0**, median **5 / 80**. The current foraging-100 recipe `3 E 2 2 1 1` similarly has median **52**, versus historical **37**. These are different engines, not a recognition or random-run defect.

**Required follow-up:** retain the historical table/failure and its exact old-source scope, but remove the mutable current-stage launch instruction from that historical reproduction path. Supply an immutable historical reproduction reference if available. The eventual current trial must bind its commands/counts to the then-selected source and qualification records. Do not simply relabel old rows as current or overwrite the failed-study evidence. The coordinator acknowledged D1 for the same fix implementer; the current guide already says the candidate is pending, so this is a pre-handoff gap rather than evidence of an accepted release failing a promised trial.

**Coordinator recheck after separate merge `eabc242`: resolved.** The mutable launcher is absent from the historical trial, all 18 historical score rows are byte-identical, and its exact old source/evidence are explicit. Active guide/tracker links identify the old records as historical and leave the new trial pending. App, engine, assets, model/data tools, tests and build scripts are unchanged by this documentation fix. This resolves D1 only; the failed balance gate remains separate.

**Implementation disposition — 2026-10-30:** D1 is addressed in a documentation-only follow-up, pending separate merge/recheck. The trial now explicitly records first-freeze source `69f87e84497a4b2f547b6d5d0d87cf23411d8dd1` and its retained metadata/audit/direct-check/failed-study evidence. It has no current launcher instruction and states that no immutable runnable first-freeze release is known to be available. All 18 historical recipe/count rows and failed-study files are preserved. Tracker, guide and README links label the revision 4/first-freeze records as historical; a new current trial remains pending the next selected source and qualification. Manual link/source/diff checks are recorded in [the fix report](revision5-review-fixes.md#d1--historical-trial-documentation). No application, asset, model, evidence or test was changed or rerun. The original finding and counterexamples above remain review history.

## Package and native certificate verification

I used a private archive of `8dc5a7a` and bounded read-only/raw-data checks. No simulations, qualification matrices, builds, browser sweep or performance benchmark were rerun.

- The derived asset is **86,751 bytes**, SHA-256 **`e6510a112fd9b28b180363381852f381b40a8be900b7874bbac7be85f472b7b0`**: exactly **12 maps, four per family**. All 12 complete course/evidence objects deep-match literal accepted native responses. Initial IDs/order remain corridors-100, branches-2, foraging-100, corridors-107, branches-5, foraging-103.
- Independently recomputed every retained integer raw count/median, distinct-recipe set, each triplet passing minimum, initial 81-recipe completeness, generator/controller/budget/start binding, normal hunger/target profile, and pace-1 positive raw witness. All bundled maps meet the declared offered-profile guarantees.
- Reran the existing raw-data audit verifiers in the private archive, including recorded client-source hashes and independent geometry: initial **6 audits /1,458 three-repeat calculations, all pass**; historical residents **6 /324, one genuine rejection**; supplement **1 /9, accepted**; independent admission **11 /606, two rejections**. These are recomputations of retained evidence, not new native scoring.
- `branches-6` remains rejected with 2/4/2 passing recipes and is absent from the bundle. Only the predeclared supplemental branches-1000001 fills that slot; its accepted object is copied literally. The historical failed audit is retained.
- All **18 retained teacher-band experiments** match their native certificate's exact repeat vectors and medians, with full G128 progress. The separate native package test/report covers all 18 ordinary highest-passing defaults across the three offered triplets; I inspected its current-triplet/profile assertions rather than rerunning those calculations.

The six default-triplet grade counts recompute as follows:

| Initial map | 30–44 | 45–64 | 65–80 |
| --- | ---: | ---: | ---: |
| corridors-100 | 4 | 32 | 45 |
| branches-2 | 11 | 13 | 9 |
| foraging-100 | 13 | 28 | 16 |
| corridors-107 | 16 | 30 | 11 |
| branches-5 | 8 | 29 | 25 |
| foraging-103 | 12 | 18 | 16 |

All three bands belong to the initial **default triplet** promise. Other offered triplets and additional maps require three actual passing recipes and disclose only measured bands. Practice target/hunger changes do not acquire a new certificate. Arbitrary independent starts are outside those checked-default guarantees.

## Fresh protocol, failures and ranking

I checked the frozen protocol/plan/default hashes and commit chronology. Protocol registration (`3e36ce5`) precedes initial/audit scoring; the exact admission-selected nine-map matrix and literal defaults were committed in `6a49c33` before the independent evaluation manifest begins. All fresh evaluation seeds are disjoint from the declared forbidden-start set.

Admission follows the declared ascending streams. Its 11 literal responses retain corridors-900002 (unit distance195>H192, zero scored recipes) and foraging-900003 (complete failed menu, 0/0/0 passing counts). The selected nine maps exactly equal the evaluation plan. Supplemental inventory uses a distinct predeclared stream and does not replace an evaluated case.

Independent raw checks found **2,187 results, 27 complete 81-recipe menus**, correct P80/G128/H192/source/starts, all integer counts in 0–80, literal medians and every actual 384-entry generation sequence. Default choices exactly match the pre-evaluation admission rule, including ascending recipe ties; no defaults were selected from independent outcomes.

The retained result is unchanged:

- Minimum passing recipes per independent map/start case: **5**, exceeding the revised minimum3.
- Fixed admission defaults pass **20/27** cases; all **seven failures** and literal repeats remain visible.
- **Nine** map/start cases lack a grade band, which is reported without extending the initial-grade guarantee to them.
- **Robust ranking fails**: no pair has the required two-map support in both families under the unchanged advantage/near-best/triplet/dominator rules. I reran the prior published ranking implementation's raw-data crosscheck; it agrees, returns no qualifying reversal and no universal near-best complete recipe. Mutation1 still contains a case-best recipe in all27 cases.

`evaluation/assessment.json` remains `ranking_requirement_met:false` and `independent_evaluation_predicates_pass:false`; the whole failed study and reports preserve that outcome. This is not repaired by software tests or by the passing starter certificates.

## Actual staged package, scanner and interface evidence

Read-only verification of `/Users/melikhov/Repos/ec-games/.local/releases/revision5` found **all22 manifest payload hashes matching**, source `11c0073`, server SHA-256 **`b135551573f0ca8d43a73e750178c5f23b9a0a899fde502dedb0fc3280421969`**, and selected model **`f2c7608a61f456bcdc5b43074d8f0cff41ed3f6b59ac672401079efb1c012b61`**. The launcher sets explicit package-local model/checksum/runtime paths and its own working directory. Selected/reference model provenance/licenses and runtime notices are included. All **16 original installed runtime files** still match the coordinator's pre-work baseline; the intentionally edited model README is excluded from that runtime identity claim.

I checked the retained quiet offline rehearsal against native checked-profile medians: **80/76/79/78/79/79**. Its reported six-run waits, 1,088ms local HEIC preview, preserved prior run IDs, local-only requests and zero browser errors remain a **single rehearsal**, not percentiles or physical-phone/projector evidence. The original HEIC is development data permanently. No fresh real photograph was validated.

The previously reviewed scanner S1/S2 and preparation F1 fixes are unchanged. Global retake/local unresolved review, server-side Start review, explicit team assignment, selected-model failure behavior and manual input independence retain their prior checked scope. The full report records **13 model/data CLI passes**, including the five initially skipped native-camera cases subsequently enabled and passed; I did not repeat training/export or the model matrix.

The browser follow-up is appropriate:

- Two previously shared-state spec files now use the existing fresh public-server fixture, whose `finally` stops its owned server. Their target1/prior-run leakage is removed by test setup, without changing app certificate/profile guards.
- Start readiness is asserted explicitly before actions. The new Life → bats guard compares all four displayed choices with the public certificate.
- Missing/conflicting scan tests still assert no selected defaults and disabled Start through partial review; no guard assertion was deleted.
- The demo assertion now requires positive actual arrivals and compares the exact caption count/population with the public teaching-run result. This is stronger than the old stale grammar regex.
- Application source/assets/models are unchanged by this follow-up. I inspected the retained full-browser log ending **61 passed, no skips**; I did not claim an independently rerun 61-case sweep.

The initial 57-pass/3-failure run remains historical evidence in the integrated checkpoint; its later resolution is recorded in `revision5-review-fixes.md`. The coordinator is updating that checkpoint summary to point to the completed61-case result.

## Ratings and disposition

| Dimension | Assessment |
| --- | --- |
| Runtime/model correctness | No new defect found; prior reviewed source/guards unchanged. |
| Derived assets and provenance | Good: literal source-bound objects, raw predicates and actual staged hashes verified. |
| Test correction | Good: state isolation and stronger assertions; no app guard relaxation. |
| Evidence honesty | Good: ranking failure, all retained rejections/default failures and development/fresh domains stay explicit. |
| Handoff documentation | Needs D1 before relying on the historical trial as a launch/reproduction guide. |
| Overall product acceptance | **Not established: robust ranking remains failed; future engine acceptance and physical trials are separate.** |

No additional application finding is sent for implementation. D1 is the actionable follow-up for the same fix implementer. The new unmerged regular-foraging pilot, its source and any future freeze were excluded from this review.

## Cleanup

No app/source/model/test/tracker field was edited and no server/browser was started. Only private-archive evidence summaries were regenerated during raw-data checking; the archive was removed afterward. Root staged payloads and original runtime files were read only. Port3000, the live process, teams/scans and shared worktrees were untouched. This report is the sole retained artifact of this integrated review.
