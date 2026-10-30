# Independent recheck — coordinated S1, S2 and F1 fixes

Reviewed merged integration **2536f8bb0964cbbe35a3bed18e63076f425878b1** (fix branch commit `862740e`), against my earlier scanner review of `bd00c82` at `/private/tmp/ec-games-revision5-scanner-review.md`.

**Result: S1, S2 and F1 are resolved by the focused code and public-behavior evidence below. No remaining actionable finding from this recheck.** This does not accept the separate bats ranking/runtime candidate or establish fresh real-photo accuracy.

## Actual targeted checks

I read `docs/validation/revision5-review-fixes.md`, the additive HTTP contract and the complete diff from the previously reviewed commit. I used a private `git archive 2536f8b` snapshot, compared all 15 Rust/Cargo/bundled-input source files with the fix release build's recorded source tree, and found exact agreement before copying its binaries. The snapshot's TypeScript/Vite build passed with pinned Node 24 via `scripts/build-env.sh`.

Three focused **real Chrome/public HTTP** cases passed (6.9 seconds total), each with a fresh owned temporary server:

1. `web/tests/revision5-review-fixes.spec.ts:4`: upload `local-uncertain.png`, correct uncertain A1 and confidently empty A2, move team 3 → 4, then Start. Both cells remain live, A1 remains reviewed, the original draft ID moves, and the actual accepted run contains both corrected cells for team 4. This reproduces and resolves the original S1 sequence.
2. `web/tests/revision5-review-fixes.spec.ts:36` with `bats-missing.png`: edit mutation and echo, move team 4 → 5, and verify untouched selection/pace remain null and unresolved. Start is disabled; a direct `/api/run` request supplying complete choices but omitting their review returns **409 `unresolved_fields`**. After explicit selection/pace review, Start returns **202** and the actual run retains the edited choices. Moving a draft therefore does not clear still-unreviewed fields.
3. `web/tests/revision5-review-fixes.spec.ts:115`: cancel an actually running preparation. The cancel response and browser show **`cancelling`**; preparation and repeated cancellation are disabled. Public polling subsequently reaches **`cancelled`**, preparation becomes enabled, and clicking it immediately returns **202** for another preparation. Assignments and prior run state remain unchanged. The restarted job is cancelled and reaches terminal cancellation before teardown. Real GET transport was held briefly to inspect the intermediate UI state; no server/scanner/qualification response was fabricated.

Two focused **public native data-CLI** regressions passed (4.117 seconds total), without training or broad model reevaluation:

- `tools/tests/test_tools_cli.py:227`: the original seed-77/two-base/one-view generation has 88 crops. Reusing its output with two views and a missing model now exits nonzero with **“not empty”**. SHA-256 maps of **every** original photo, manifest, crop and tensor remain identical. The same missing-model invocation in a fresh directory creates four rejected sample records and **zero crops**, so failed preparation cannot import prior tensors.
- `tools/tests/test_tools_cli.py:212`: a fresh seed-6103 corpus with 22 bases, one view and `--include-unclear` retains the late **`photo_quality`** rejection at base 21 together with all **70 fresh native tensors**, each 16,384 bytes. The repair did not incorrectly gate useful fresh exports on subprocess success.

I reran only these three Chrome cases and two data-CLI regressions, not the previously reported broad native/model/browser suites.

## Resolution and code assessment

| Finding | Resolution | Relevant code |
| --- | --- | --- |
| S1 — lost edits/review on assignment | Resolved | `web/src/runner.ts:110–134` sends current editor values and explicit acknowledgments, reserves the source editor during transfer and preserves it on error. `src/runtime.rs:586–668` moves values atomically under the same ID, removes acknowledged/team review only, and retains outstanding requirements. Start's existing public validation remains authoritative. |
| S2 — stale native exports on regeneration | Resolved | `tools/scanner_dataset.py:88–90` refuses a nonempty directory before generating or overwriting any content. A fresh invocation can still retain its actual post-export quality rejection. |
| F1 — false cancellation readiness | Resolved | `src/runtime.rs:1510–1523` publishes `cancelling`; progress/admission callbacks retain that state. `src/runtime.rs:1675–1704` releases the preparation slot and publishes terminal status in the same state transaction after the blocking worker exits. `web/src/maps.ts:90–118` treats cancellation as active and disables the matching controls until terminal status. |

Correctness and data integrity are satisfactory for these fixes; the changes are small and retain the conservative scanner/server guards. No engine, generator, recognition preprocessing/policy, model, scanner source or bundled asset changed between `bd00c82` and this reviewed commit. The model remains SHA-256 `f2c7608a61f456bcdc5b43074d8f0cff41ed3f6b59ac672401079efb1c012b61`.

The supplied frozen corpus was not shown corrupted by the original S2 reproduction, and this recheck does not change that statement. Optical and hybrid whole-sheet results remain tied on the recorded synthetic cohort; this fix pass supplies no new NN-advantage claim. `IMG_3794.HEIC` remains development forever; no new real photograph was used here. Fresh night/daylight validation and separate bats ranking/calibration acceptance remain outside this result.

## Isolation and cleanup

Owned snapshot: `/private/tmp/ec-games-scanner-recheck-2536f8b`. Copied release-binary SHA-256 values were `ef82c36efc0d1f04dbdb5595a0149db4db62a77ba1ac10c02872850f4f1e8b82` (server) and `c84c82c8cc04bc35f135af37105c637e3b586722a243f49a616e940a71acfded` (scanner). Candidate model/runtime paths were explicit and read-only.

Every browser case's fixture stopped its owned server and Chrome. A final exact process-path check found no surviving owned server. The private archive, borrowed dependency symlink, copied binaries, snapshot browser output and owned browser artifacts were removed after this report was written. No git worktree was created or deleted. No source, models, tests or tracker fields were edited. Root served assets, root release binaries, installed models and the user's port-3000 process/teams/scans were untouched. This report is the sole retained artifact of this recheck.
