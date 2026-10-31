# Nonempty Life seeds and brief bat transitions — implementation evidence

Implementation `a264614`; handoff `9cf66fd` merges integration `551c0ae`. Source changes are confined to the public input validator, runner/editor and three real-browser/public-HTTP regressions. Scanner/PDF/model work remains separately owned.

## Life red → green

The original real-Chrome/public-HTTP case failed in 7.1 seconds: selecting thirteen cells disabled Start and displayed `13 / 12`; a valid full 64-cell 8×8 submission returned HTTP 400 with the obsolete 1–12 message. One selected cell was already valid.

After the change, the same case passed. The editor enables thirteen cells and displays a plain count. A full 64-cell seed is accepted and completes all 41 frames (initial plus 40 updates), with real births outside the initial square, confirming the world remains unbounded. Empty, duplicate and out-of-grid initial cells still return 400. Endless mode retains its existing 20,000-cell/coordinate safety bounds. In-grid presets no longer have a separate twelve-cell gate.

The finite count rule is now minimum one; the unchanged 8×8 unique seed geometry naturally permits at most 64 distinct cells. No printed PDF or geometry was changed.

## Generation-boundary red → green

The transport test uses genuine native runs and replay data. Only public browser replay transport is delayed 350 ms; no simulation/trajectory is fabricated. With on-demand loading, subsequent replay requests began after their boundaries (for example 8169/16105/24169/32161 playback milliseconds). Visible generation switches lagged 385–418 ms. Tightened measurement of the actual DOM result-overlay timestamp showed the last flight visible only 634 ms at 8× rather than a full 1,000 ms. An initial version measured the test waiter's return time; this was corrected before the fix and the red was rerun.

Ranked hypotheses were relayed through the coordinator before edits: on-demand loading; an intentional transition/dwell; computation/clock skew. The smallest selected fix prepares only the next replay while the current real flight is already available. There is one speculative attempt per run/repeat/generation key; normal active requests retain their existing retry/error behavior. Speculative failure is silent and does not poison active retry/backoff. The ordinary direct draw switch, all five generations and 40,000 ms shared clock remain unchanged.

Under the same 350 ms transport delay, the final green measurement requested next data before each boundary (positions3/8163/16171/24171 for generations 32/64/96/128) and switched in 16.375–17.375 ms. The last flight was visible for 1,004 ms at 8×. A separate failure regression aborts the first speculative request: the valid current flight remains clear, no retry flood occurs while paused, and the needed active request succeeds as the second request with no warning. Cached/current position is never invented to hide a missing replay.

## Checks

- Three new real-Chrome/public-HTTP regressions pass: nonempty Life/full paper seed and guards; all five complete flights with delayed transport; quiet failed lookahead and active fallback.
- Two existing smooth-flight/shared-control Chrome cases also pass: the five-case run completed in 23.7 seconds. Actual intermediate poses remained 1,440/1,840 with zero off-route positions; shared pause/speed/reset/result and teacher/wall synchronization passed. Six-pane callback median/p95 was 16.7/16.7 ms in this desktop regression, not a physical-projector observation or latency distribution. A separate native test link overlapped part of this check.
- All six existing public `revision2_http` regressions pass, including endless Life, shared playback, unlimited runs, immutable replays and demo independence.
- Optimized native server/scanner and TypeScript/production builds, strict release Clippy, Rust formatting and whitespace checks pass.

Focused command: `node node_modules/@playwright/test/cli.js test tests/classroom-input-transitions.spec.ts tests/smooth-bat-playback.spec.ts`, from the web directory with the existing isolated-runtime fixture and candidate optimized `DB2_TEST_BINARY`. A dummy `DB2_TEST_URL` disables the unrelated shared test server; the fixture supplies each owned actual loopback server. All owned servers stopped afterward.

## Scope and handoff

Engine/maps fingerprint remains `d77410dc1afc48ee973e73990413959ad3c445b10c433c7fb9ea65011f51e000`; qualified pool remains `e6510a112fd9b28b180363381852f381b40a8be900b7874bbac7be85f472b7b0`; selected model remains `f2c7608a61f456bcdc5b43074d8f0cff41ed3f6b59ac672401079efb1c012b61`. No engine, score, scanner/model, PDF, Life-step or bat-flight-clock change is included. The old rendered-route interpolation and demo timing are unchanged.

The separately owned scanner post-recognition count warning at `recognition.rs` still needs the sibling's matching empty-only update; it was reported to the coordinator without violating file ownership. This evidence does not claim fresh real-photo readiness.

The isolated worktree is clean, its borrowed node_modules symlink was removed, and the latest integration tip was merged. Builds used an owned COW-cloned target. Current port 3000/user runs/scans, old immutable packages and root installed artifacts were untouched. The coordinator owns separate merge/review, combined package and launcher handoff.

The final coordinator documentation-only merge is `09871087c9c7196cd16136c957c1536975bfbcef`, incorporating integration `f55ff41`. Application/test bytes and the idle target are unchanged; no test repeat was needed. The separately owned scanner count-warning update and teaching-demo changes remain outside this implementation.
