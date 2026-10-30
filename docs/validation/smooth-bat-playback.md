# Smooth bats playback: implementation evidence — 2026-10-31

Implementation commit `09df89c`; handoff `c080e70d9194319859dc65dd8f2413abd01ba8ac` merges integration `44e367c` (including `ae132b2`). Changes are only normal-run playback scheduling, shared bat/leader-trail interpolation, and two public browser regressions. No game/controller, map, scoring, scanner or model change.

## Red reproduction and isolated probe

The actual reviewed native server and matching worktree web build were run through `web/tests/smooth-bat-playback.spec.ts` with the existing isolated-runtime fixture and real Chrome. The original run exposed **6,000 ms total** for generations **1/32/64/96/128**, only **1,200 ms per flight**. All **1,703 measured rendered positions** were exact recorded samples: **zero** intermediate poses. The first test failed both a readable-duration assertion (at least 8,000 ms per displayed flight) and an actual intermediate-rendering assertion. This is a public HTTP/Canvas rendering observation of a genuine native run, not an invented trajectory/private-helper test.

Root communicated three ranked falsifiable hypotheses before implementation: fixed total duration rushing five flights; integer replay samples producing stepping; possible delayed replay loading. A rendering-only probe using the unchanged old server yielded **1,092 intermediate positions / 1,667 samples**, while timing still failed at 1,200 ms/flight. This isolates interpolation from the timing correction. No replay-loading change was needed.

## Fix and measured green

Normal team runs now derive shared server playback duration from the actual number of displayed replay generations, **8 seconds each** at 1× (**40 seconds** for the current five). Calculation is unchanged and remains independent. Life timing and the teaching demo's separate readable eight-second loop are unchanged. Existing speed and jump-to-result controls remain.

Bats and the leading trail interpolate only between adjacent recorded positions, with clamped start/end states. No curve spans a corner, no world trajectory or stop/event is changed, and arrival/exhaustion/collision indicators retain their recorded timing. Facing follows the current segment. The shared demo renderer gains smooth positions without a different demo clock.

Both focused Chrome regressions passed. In the final observed motion window, **1,440 / 1,840** sprite poses lay between samples and **zero** were off the actual recorded route segments. Finished arrival markers exactly matched all recorded final replay endpoints. Six concurrent real runs animated with callback median/p95 **16.7 / 16.7 ms** in one desktop Chrome window; this is not a projector observation or a latency distribution.

Speed 2×, pause with frozen visual poses, teacher/wall agreement, reset/resume, hidden premature scores and explicit result completion all passed. The first version of the synchronization assertion compared viewport-normalized Canvas coordinates exactly and failed only at approximately 0.00001 cell due to transform rounding. The corrected comparison permits less than **0.0001 cell**, far below a pixel, while the same-pane paused pose remains exact. No application guard or behavior was weakened. An attempted rerun before that test edit reached the correct file repeated the same measurement failure; the final corrected test passed.

## Relevant regression checks

- **2 focused Chrome cases** passed (12.0 seconds in the retained final run).
- **12 existing relevant Chrome cases** passed (27.3 seconds), covering hunger meter/real partial flock, classic teaching cards/loop/clicker/phone viewport, paused terminal demo and sensor hiding, truthful inheritance/defaults, and shared teacher/wall Life playback/results.
- **6 public revision-2 HTTP cases** passed: display/playback controls, endless-Life pause/reset/stop, unlimited identical runs, simple demo isolation, immutable replays and advanced patterns.
- Optimized Rust server/scanner build, TypeScript/production build, strict release Clippy and Rust formatting/whitespace checks passed.

Existing browser subset log is retained outside the repository as `ec-games-smooth-bat-browser-regressions.log`; sanitized metrics are retained alongside this report. The focused invocation uses the existing isolated-runtime fixture with `DB2_TEST_BINARY` pointing to the candidate optimized server, the selected model/checksum/ORT environment, and real Chrome. `DB2_TEST_URL` disables the unrelated shared Playwright server; the fixture supplies an actual fresh loopback URL for each test. Existing global-fixture cases used a separately owned temporary common server, stopped in `finally`.

## Unchanged identities and handoff

Engine/maps fingerprint remains `d77410dc1afc48ee973e73990413959ad3c445b10c433c7fb9ea65011f51e000`; pool remains `e6510a112fd9b28b180363381852f381b40a8be900b7874bbac7be85f472b7b0`; selected model remains `f2c7608a61f456bcdc5b43074d8f0cff41ed3f6b59ac672401079efb1c012b61`. Scanner sources, model assets and tools are byte-identical to the pre-fix baseline. New binaries relink from the changed crate, so a new scanner executable hash alone is not a scanner-policy change.

All checks/builds used an isolated worktree/target and owned temporary servers; all owned servers exited. No request was sent to port 3000, no active user session was stopped/restarted, and the old immutable release/root installed assets/models/binary were not changed. The borrowed node_modules symlink was removed and the handoff worktree is clean. The coordinator owns separate merge/review/package/launcher handoff. Fresh blank/physical-projector observations remain unverified.

## Integration and package handoff

The separate merger integrated exact `c080e70` as `58e060b1c4c9bee414192487bc0d85aea6e882b0`. The [independent source/package review](smooth-bat-playback-review.md) has no findings. The new package is `.local/releases/revision5-smooth-flight`, built from source `55b93c454e9ac00e8f335fdbc1820b3054bc2e96`, with 22 verified payload hashes. Server SHA-256 is `fa27eacd04d57cc409560a6949280b1bd2639c4a6ffb0352cbf5749afc74747a`; scanner CLI SHA-256 is `6c9fad65d99478681949bc80bb70504dc4d7dba66b5530459d2839a27e9fcc49`. Both native binaries were rebuilt consistently from the changed crate; scanner policy/source did not change.

The [actual package check](revision5-evidence/smooth-bat-package.json) reproduced all six default medians **80/76/79/78/79/79**, with 40,000 ms playback for each. Native calculation took 300–1,075 ms in this functional check; this is not a latency distribution. The rebuilt native scanner read the supplied development HEIC as exactly team 1/nine cells/zero warnings/unresolved fields. The image remains development data, not fresh real validation. All ten model/checksum/runtime payloads are byte-identical to the old package, and every original package/installed-runtime hash remains unchanged.

Independent owned-package probes verified server clock 1×/2×, pause/resume/reset/finish, actual terminal replay and unchanged Life/demo timing. All owned servers stopped. The current user session and original immutable package remain untouched; no port-3000 request or restart was performed.

`./scripts/run.sh` now selects this new package for the **next manual start**. When convenient, stop the current server in its own terminal, run that command and reload teacher/wall tabs. The private phone URL is unchanged. Existing displayed defaults/teacher score examples still use the same qualified engine; scanner tests can continue in the old session until the user chooses to switch.

The [main-launcher check](revision5-evidence/smooth-bat-launcher.json) launched from an unrelated directory and reproduced the current teacher examples exactly: 37 from [45,31,37], 54 from [54,0,64], and 79 from [75,80,79]. Each had the new 40,000 ms duration. This also verifies the final launcher switch; its owned server stopped afterward.

The clean, fully merged implementation worktree was removed; branch `fix/smooth-bat-playback` and all source/evidence remain. Issue #31 is resolved for this software correction; user observations and fresh physical scanner/projector readiness remain separate.
