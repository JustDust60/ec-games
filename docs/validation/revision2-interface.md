# Revision 2 browser interface validation

Implemented on `revision2/interface`, based on the revision-2 integration branch and merged through `d552017` before acceptance. Application code, game logic, and model/scan inference remain local; there are no production npm dependencies.

## Behavior and boundaries

- Teacher control is routed separately from the full-viewport projection wall. Six canvases cover more than 95% of the 1440×900 test viewport. In-place focus/restore and draggable/keyboard-operated row/column dividers preserve the other runners.
- Teacher and projection use the real server's display/playback clocks. The result overlay remains hidden during playback, appears after completion or an explicit result action, and shows large colored values with Russian labels. Teacher previews additionally retain the peak generation and three raw bats repeat values.
- No browser state persistence, session/group selection, or attempt administration remains. Fresh intentional preview/Start cycles are unlimited; pending scans are editable and never auto-start.
- Scored Life still enforces the paper seed rules. Endless/free mode supports larger patterns and painting outside the paper, actual Rust evolution after step 40, pan/zoom/Fit, and center following when living cells leave view. Current-run/replay caches are bounded and cleared on replacement or server boot change.
- All 13 patterns are visible through “Паттерны”. Manual annotated stages, fast motion, annotated autoplay, and looping are separate controls. Manual stepping pauses automatic playback. Basic annotations use actual births/deaths and neighbor/movement arrows; verified least periods are used for oscillator explanations. Bats selection/crossover/mutation explanations use genuine runtime metadata.
- Demo timers use shared timestamps. Pattern and mode changes reject stale responses; bats replay cache keys include the actual run identity so a changed maze cannot borrow an old replay.
- Phone capture retains the native file/camera input, local file-size validation, QR fallback, and explicit teacher-side confirmation.

## Red → green evidence

The confirmed seams were the real browser and public application HTTP interface. No application modules were mocked.

1. The first new browser slice failed against revision 1 because the separate “Экран команд” route/control did not exist. After implementation, six-pane coverage, focus, and restore passed against the revision-2 Rust server.
2. The stable-pattern regression reproduced a block shown at “Шаг 2” after receiving an out-of-range stage from a previous example. Loading now clamps to the selected example's annotated range; stable blocks say that cells remain unchanged, and oscillator captions use their verified least period. The real browser regression passed.
3. Free-camera acceptance initially found that the supported runtime 8× speed was absent from the teacher selector. Exposing that control allowed the travelling-pattern check to pass: an outside-paper seed was accepted, the glider continued beyond step 160, more than 1,000 bright living-cell pixels remained visible, and wheel zoom changed the actual canvas image.

## Checks run

- Strict TypeScript and Vite production build passed. Latest output: JavaScript about 59.6 kB, CSS about 13.9 kB before compression (source map is development metadata).
- Complete browser suite passed **13 tests in 23.2 seconds**, with no skips. This included locally decoded/offline castle art, independent edits, uncertain-team assignment, local photo-size rejection, delayed real-state protection, stable captions, shared bats setup and genuine evolved demo, pane geometry/focus/dividers, all 13 patterns and shared fast motion, synthetic phone upload, finite/free seed rules, endless evolution, shared pause, post-playback results, and intentional same-input reruns.
- The additional free-paint/travelling-camera check passed individually in **4.0 seconds**, bringing the checked suite to **14 cases**. No simultaneous suites were used for final acceptance; each suite controls shared classroom state and must run sequentially.
- Final strict build and `git diff --check` passed after stale-response guards and cache cleanup.

The isolated test server ran on port 3015 and was stopped after checks. Port 3000 was not used. Synthetic scanner fixtures and browser file inputs verify software plumbing; physical paper, a real phone camera, and classroom projection remain rehearsal work. Root integration owns final combined release acceptance and illustrated guide screenshots.
