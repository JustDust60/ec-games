# Interface development and verification

## Environment

Implementation worktree: `implement/db2-interface`, based on the shared foundation and synced with integration through the native scanner/runtime milestone. Existing Node 24.21.0, Chrome, Rust 1.90.0, and the pinned local ONNX/runtime were used. No global software or browser configuration was changed.

## TDD evidence

Each initial behavior below was exercised through the actual browser and Rust application, without a mocked backend:

1. Six visible team runners: red showed zero runners; green showed all six at 1440×900.
2. Independent grid editing: red had no editable cells; green preserved one team's edits across polling and Life/bats switches without changing another team.
3. Preview and one-action Start: red had no fast-input flow; green previewed a blinker, allowed editing, started only its team, and displayed Pulse 2 from the actual engine.
4. Life click-through: red had no demo view; green advanced actual frames with birth/death/neighbor annotations, kept P7/P8 behind free play, and left attempt state unchanged.
5. Bats result/replay: red had no three-start result presentation; green displayed actual arrival counts/median and selected actual repeat trajectories.
6. Bats demonstration: red had no selected-parent/inheritance stages; green used actual eligible-parent and breeding metadata from a genuine successful demo run.
7. Phone capture page: red showed the ordinary classroom view; green exposed native image capture/upload and left confirmation on the Mac.
8. Desktop photo import and explicit uncertain-team assignment: red had no import control; the combined native-scanner browser flow is part of final acceptance below.
9. Restored-result regression: red allowed an old result to hide a new pending preview; green kept the pending preview editable.
10. Selected-game regression: red let asynchronous restored results replace the chosen game; green preserved mode choice and local cells across switches.

The first complete runtime-only browser pass had eight passing cases and two explicit photo-fixture skips before scanner integration. The two restore regressions also passed independently after their fixes. No synthetic recognition result is described as real-camera accuracy.

## Final acceptance

Pre-review combined acceptance passed on 2026-10-29: **12 real-browser cases, no skips, 13.2 seconds** with the actual Rust router, native scanner, pinned local ONNX model/runtime, and repository synthetic fixtures. After the final polling/upload-limit review fixes, **14 real-browser cases passed with no skips in 16.4 seconds**, including a delayed real-response regression and local oversized-photo rejection.

Command: `npm --prefix web test`, with the working Node directory on PATH and `EC_GAMES_MODEL` / `ORT_DYLIB_PATH` pointing to the existing trusted local model setup. The test runner started a fresh isolated application and state directory automatically.

This includes native photo upload to the correct Mac runner without Start, ambiguous-team photo assignment, explicit movement of an already-assigned pending draft, independent starts, actual scores/replays, demo behavior, and both restore regressions.

The production build passed strict TypeScript checks and contains 48.52 kB JavaScript and 20.05 kB CSS (15.09/5.05 kB gzip), plus the small HTML entry. Source maps are separate development diagnostics. There are no production npm dependencies or required external asset requests.

## Visual inspection

Inspected screenshots at 1440×900 for the six-panel overview, dedicated runner, annotated Life displacement, and actual-parent crossover/mutation demo, and 390×844 for the capture page. All six primary panels/controls fit without desktop scrolling; text, grid marks, controls, and demo arrows were visible without clipping. Dedicated team views provide larger detail.

Temporary screenshots are under `/private/tmp/ec-games-ui-*.png`; they are diagnostic outputs, not bundled runtime assets. The physical phone camera, real marked sheets, and actual projector remain manual rehearsal checks.
