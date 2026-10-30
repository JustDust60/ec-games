# Independent smooth-bats delta review — #31

Source reviewed: merge **58e060b1c4c9bee414192487bc0d85aea6e882b0**, implementation `09df89c`, against pre-change integration `44e367c`. The specification is `docs/specs/smooth-bat-playback.md`. I reviewed the committed two-file application delta, the actual public-Chrome tests, the RED/render-only/GREEN measurements and relevant retained regression results.

**Final source/package review: no actionable finding.** The staged artifact at `.local/releases/revision5-smooth-flight` records source `55b93c454e9ac00e8f335fdbc1820b3054bc2e96`, whose application bytes match the reviewed merge. It is ready for the authorized next-manual-start launcher switch; no active-session restart is part of this review.

## Correctness and scope

- `src/runtime.rs:189–202` changes ordinary team playback only:8,000ms times the actual displayed generation count, hence40,000ms for1/32/64/96/128. The unchanged runner divides that same shared duration across those five phases, so the server clock and UI give8 seconds per flight at1×. Calculation, raw result, scoring and replay generation are untouched.
- Life retains7,200ms. The teaching run retains its existing backend timing, and `web/src/demos.ts` retains its independent8-second motion loop. Existing speed/pause/reset/result controls and result-completion gating are unchanged.
- `web/src/castle.ts:17–26` clamps time to a nonempty individual's actual recorded point range and interpolates only its adjacent pair. The bat pose and partial leader-trail tip use this same position. It never fits a curve, skips a recorded turn or blends different generations/individuals. Repeated identical points remain stationary; arrivals/exhaustion/collision indicators retain their existing recorded-tick conditions. Terminal positions clamp instead of extrapolating. Facing now follows the current segment.
- No engine/controller, generator, qualification, pool, scanner source/policy, model or tooling change exists in the reviewed merge. Critical fingerprint remains `d77410dc1afc48ee973e73990413959ad3c445b10c433c7fb9ea65011f51e000`; pool `e6510a112fd9b28b180363381852f381b40a8be900b7874bbac7be85f472b7b0`; model `f2c7608a61f456bcdc5b43074d8f0cff41ed3f6b59ac672401079efb1c012b61`. Whitespace checks pass.

## Evidence assessment

The RED is a real native run/public Canvas observation:6,000ms shared among five flights,1,200ms each, and0 intermediate poses among1,703 samples. Interpolation alone creates1,092/1,667 intermediate poses while duration remains RED, separating the two causes. The selected correction addresses both without a replay-loading or engine change.

The implementation reports2 focused real-Chrome passes plus12 relevant existing Chrome cases,6 public HTTP cases, strict Clippy/format and TS/production builds. I inspected the tests and retained evidence rather than claiming these as newly rerun by me. They use real native runs, actual replay points and Canvas drawing calls, not fabricated trajectories/private helper calls. GREEN has40,000ms total/8,000ms per phase,1,440/1,840 intermediate poses, no off-route poses and exact terminal arrival endpoints. Shared pause,2× selection, reset/resume, result jump, hidden premature scores and teacher/wall positions are checked. The0.0001-cell cross-viewport tolerance only addresses transform rounding; paused same-pane poses stay exact.

Source review independently confirms the per-individual adjacency/corner and stationary/terminal guarantees. The rendering test's route-membership comparison is across the actual flock's segments; it is useful measured evidence, not a standalone proof of identity/time association. The simple implementation supplies that association directly. The reported six-pane16.7ms callback observation remains a desktop diagnostic, not physical-projector acceptance.

## Dimensions

| Dimension | Assessment |
| --- | --- |
| Correctness | Good: shared clock/UI mapping and adjacent recorded positions agree; no invented route or score. |
| Performance | Small bounded rendering cost; calculation untouched; retained focused six-pane observation is adequate for this delta. |
| Maintainability | Small localized change; no new control/state scheme or duplicated playback clock. |
| Regression scope | Relevant HTTP/Chrome coverage; unchanged scanner/model suites need not be repeated wholesale. |
| Operational isolation | Old package and active scanner session must remain untouched; new unique package and manual next-start launcher are appropriate. |

## Package verification

The completed `.local/releases/revision5-smooth-flight/release.json` identifies source **55b93c4**, with no application difference from the reviewed merge. All **22 actual new payload hashes** match. New server SHA-256 is **`fa27eacd04d57cc409560a6949280b1bd2639c4a6ffb0352cbf5749afc74747a`**; new scanner SHA-256 is **`6c9fad65d99478681949bc80bb70504dc4d7dba66b5530459d2839a27e9fcc49`**. Model/checksum/policy/training/provenance/notices, native inference library, art and CSS retain their original bytes. A scanner executable relink is expected from the changed shared crate; scanner sources/tools/policy/model are unchanged. The coordinator owns a separate actual development-HEIC check of that relinked binary; this review does not claim to have rerun model training or the13-case suite.

All **22 old `.local/releases/revision5` payload hashes also still match**, so the existing installation was preserved. The new package launcher uses its own directory and explicit local model/checksum/runtime paths. At review completion, `scripts/run.sh` still intentionally targets the old package; the coordinator can now switch that path to the unique new package for the next user-controlled start. That path-only launcher handoff must not stop/restart the active scanner session.

I independently launched the actual new package from `/private/tmp` on owned ephemeral port **52811** and used only its public API. One genuine first-team default calculation returned the exact certificate repeats/median80. The clock/control checks passed:

- Exactly **40,000ms** for five displayed generations, hence **8,000ms each at1×**.
- Playback-position delta divided by server-clock delta measured **1.0** at1× and **2.0** at2×.
- Pause held the exact position; resume advanced it; reset returned to the start; explicit finish clamped/held40,000ms and marked completion.
- The terminal median-repeat replay retained all80 actual arrivals.
- Separate actual Life and teaching calculations retained **7,200ms** and **6,000ms** backend durations; the demo's independent eight-second browser loop source remains unchanged.
- New package teacher/wall/capture routes returned200.

These were bounded functional checks, not a new latency benchmark, browser sweep or camera/projector trial. The owned server stopped in `finally`, exit -15. No request was sent to the user's port3000.

No source, test, app, model, launcher, release payload or live-session file was edited by this reviewer. No port3000 request or user-process operation was performed. No temporary checkout was needed; the only owned package-smoke process exited. The existing scanner session and old release remain untouched. This report is the sole retained artifact of the review. Physical blank/projector observations remain a separate user phase.
