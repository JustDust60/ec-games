# Revision 5 review fixes — S1, S2 and F1

This focused implementation starts at integration `18292b7e34ade00b9a49c9856fd78f6cd708cf54`. It addresses the two independent [scanner findings](revision5-scanner-review.md) and the [preparation lifecycle finding](revision5-review-notes.md). Separate merger/recheck and the later bats balance review remain coordinator work; these checks do not accept the failed ranking gate or establish fresh real-photo readiness.

## Changes

- **S1:** runner reassignment sends the actual edited submission and explicit `reviewed_fields`. The server moves those values under the original draft ID, resolves only acknowledged fields and the explicitly assigned team, and retains untouched review requirements. Incomplete editors can move; Start still validates their values and outstanding review. Occupied destinations fail without changing either editor. Transfer reserves the source editor against simultaneous Start/edits; moving and uploading do not replace prior runs.
- **S2:** `scanner_dataset.py generate` refuses a nonempty output directory before changing any file. The caller must choose a fresh directory. Nothing is silently deleted. A fresh invocation still imports actual native exports from a late `photo_quality` rejection; subprocess success is not used as an export gate. No model, policy, weights or frozen corpus was changed, and the original review does not establish frozen-corpus corruption.
- **F1:** cancellation publishes `cancelling` while cooperative work is still exiting. All terminal statuses are now published in the same state transaction that releases the preparation slot, after the blocking worker finishes. Progress/admission callbacks cannot overwrite cancellation. The browser disables preparation and repeated cancellation until terminal status. Accepted inventory, assignments and prior runs are retained; ordinary Starts remain available during preparation/cancellation acknowledgments.

The additive public contract is in [revision5-http-interface.md](../specs/revision5-http-interface.md).

## Public red → green evidence

| Finding | Failing check before its fix | Fixed behavior |
| --- | --- | --- |
| S1 | Real Chrome: upload `local-uncertain.png`, correct A1 and confidently read A2, move team 3 → 4. Destination A1 was `aria-pressed=false`, with unresolved review restored. | Destination A1/A2 stay live, A1 is reviewed, the same draft ID moves, and Start's actual run contains both corrected cells for team 4. |
| S2 | Public data CLI: seed 77, two base sheets/one view, then rerun the same directory with two views and a missing model. The regression expected refusal but received exit 0. | The rerun exits nonzero with “not empty”; hashes of every original photo/manifest/crop/tensor remain identical. The same missing-model command in a fresh directory produces four rejected reads and zero crops. |
| F1 | Real Chrome: cancel an actually running preparation. The response said `cancelled` while cancellation had only been requested. | Response/UI show `cancelling`, preparation and repeated cancel stay disabled, then terminal `cancelled` enables an immediately accepted new preparation request. No UI delay is used. |

Additional Chrome coverage moves both partially reviewed legacy bats input and edited four-choice bats input through Start. Legacy untouched selection/pace remain null and unresolved, including a public `/api/run` rejection when review is omitted. An occupied destination preserves corrections; a held real assignment request disables Start/edits; both teams' existing run IDs survive the move. Browser tests hold real transport at approved boundaries and never fabricate scanner, qualification or run responses.

## Verification

All checks used the isolated `/private/tmp/ec-games-revision5-review-fixes` worktree and its separate target directory, pinned Node 24 and optimized Rust 1.90.0 binaries. Native inference used the bundled selected model and the existing runtime library through an explicit `ORT_DYLIB_PATH`.

- **37 optimized native checks passed:** 16 runtime HTTP, 18 scanner HTTP, two scanner CLI, and the updated preparation cancellation/restart HTTP test. The cancellation test polls public status, then immediately prepares again after terminal cancellation; no regression was deleted.
- **Five native camera data-CLI checks passed**, including the unsafe-regeneration regression, exact production tensor comparison, quality rejection behavior and optical/hybrid fixture comparison. A deterministic fresh weak-fill sample (`seed=6103`, base 21, one view) returns `photo_quality` while retaining all **70** freshly exported native tensors.
- **Seven focused real-Chrome checks passed:** five new review-fix cases and both existing preparation/cancellation flow regressions. Every browser case has its own public temporary server.
- TypeScript checking and Vite production build passed. `cargo +1.90.0 clippy --release --all-targets -- -D warnings` and `git diff --check` passed. Rust 1.90's formatter component is absent; the installed stable formatter checked the two changed Rust files successfully.

Focused browser artifacts are retained under `/private/tmp/ec-games-review-fixes-red-s1`, `...-red-f1`, and `...-final-browser`. No new calibration matrix, training, holdout scoring or private real-photo acceptance was claimed.

## Scope and cleanup

`src/bats_v4.rs`, `src/bats_maps.rs`, recognition/model/preprocessing sources and all bundled assets are byte-for-byte unchanged from the starting integration commit. The selected model remains SHA-256 `f2c7608a61f456bcdc5b43074d8f0cff41ed3f6b59ac672401079efb1c012b61`. Game budgets, generator, qualified pool and frozen recognition policy are unchanged.

Owned browser servers have exited. The borrowed `web/node_modules` symlink is removed before handoff. Root browser assets, installed models, root release binaries and the user's server/session were never changed. Current-photo development, synthetic validation and future independent real night/daylight testing retain their previous evidence limits. No GitHub issue is closed by this report or the local task status.

## Full-browser setup follow-up

The coordinator's full run at integration `11c0073` passed 57 cases and failed three historical bats cases before Start. A fresh-server Life → bats reproduction passed with all four certified defaults. The failing public traces instead show **target 1 / normal hunger in all three cases**, left by the earlier `bats-challenge` partial-flock test. The finite-after-endless case additionally retains a prior bats run. Those editors are correctly ineligible for fresh certified defaults; the checked certificate profile is target 30, and existing/uncertain input must not be overwritten.

The minimized red loop runs the partial-flock case and then the pending-sheet game-switch case against one owned server. The former passes and leaves target 1; the latter fails the explicit Start-enabled assertion in five seconds. Its result is retained at `/private/tmp/ec-games-review-fixes-game-switch/shared-red`. This is a test-precondition defect, not a reason to weaken the application's profile or unresolved-field guards.

`review-fixes.spec.ts` and `revision2.spec.ts` now use the existing isolated public-runtime fixture, as the newer interface specs already do. No gameplay assertion was removed. The three cases explicitly assert Start readiness before attempting it. A new browser guard compares all four choices with the public certificate after opening the app in Life and switching to bats. Conservative missing/conflicting scan cases remain covered.

After isolation, the castle case reached its previously hidden stale caption assertion: the expected regex required “64 мышей,” while the current truthful caption says “64 из 80 мышей.” The assertion now checks positive arrivals and compares the caption's exact count/population with the actual public teaching-run result. This is stronger than checking only for a positive number.

The follow-up changes tests/documentation only. All application source, bundled assets and model bytes remain unchanged from `11c0073`. Browser execution uses an owned immutable source/UI archive and a copied matching native executable (SHA-256 `770b74e4cfb1210874ea56c0273e1ec16d75014d054add27d5d4f217da7ce86a`), whose source and asset trees match that integration tip. No new runtime build or native/model matrix is needed for these test-precondition changes.

**All 61 complete browser cases passed**: the original 60 cases and the new Life → bats certificate-default guard, with no skips. This includes the unchanged weak-cell and missing/conflicting bats review checks, reassignment/Start/cancellation checks, all Life/wall/demo cases, and the existing original HEIC development case with zero edits/one Start. No additional real photograph or new acceptance domain is implied. The log is `/private/tmp/ec-games-review-fixes-game-switch/full-browser.log`; results are in its sibling `full-browser-results`. Both owned shared servers (3042 reproduction, 3043 complete run) and all isolated child servers exited; both borrowed dependency symlinks were removed. Whitespace checks pass.

## D1 — historical trial documentation

The integrated review at `e79a4f6` found that the first-freeze G64 trial linked the mutable current G128 staged launcher. The historical [trial record](../trials/bats-revision5.md) now has source/evidence references only, bound to exact source `69f87e84497a4b2f547b6d5d0d87cf23411d8dd1` and fingerprint `452fda2c…`. It explicitly states that no immutable runnable first-freeze release is known to be available. Historical planned checks and the blank teacher record are labeled accordingly; no current reproduction or new measured trial is offered.

The tracker no longer calls revision 4 trial-ready or directs its old scores through the current checkout launcher. It labels both old trial tables and first-freeze qualification as historical. Guide/README trial links use the same scope. A new current trial awaits the next selected candidate and source-bound qualification. The [independent review](revision5-integrated-review.md#d1--p2-historical-trial-launches-the-mutable-current-package-so-its-declared-scores-do-not-reproduce) retains its original D1 finding/counterexample and adds this implementation disposition.

Manual checks compare all 18 historical recipe/count rows with the integrated pre-fix file, resolve the changed documents' local links, and match the source/fingerprint/G64 identity to retained metadata. All historical vectors and failed-study evidence remain unchanged. Whitespace/diff checks pass. This pass changes Markdown only; no application, assets, model, tests or raw evidence changed, and no build, browser, simulation or training was run.
