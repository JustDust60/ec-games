# Revision 2 integration acceptance

The agreed software revision is implemented on `integration/classroom-revision-2`; review fixes are merged through `da44a1a`. The release is built, its guide and screenshots are updated, and the app is left stopped for the teacher to launch. Physical phone/photo/projector rehearsal remains separate.

## Automated verification

| Boundary/check | Result |
| --- | --- |
| Real application HTTP/startup/scanner tests | 39 passed; none ignored |
| Real Chrome browser flows | 22 passed together in 34.4 seconds; no skips |
| Public synthetic-data/model/native-scanner CLI tests | 7 passed; no skips |
| Strict TypeScript and production build | Passed |
| Rust Clippy, warnings denied | Passed |
| Rust formatting | Passed |
| Final documented offline release build | Passed |

The **68 behavior checks** use the previously agreed public boundaries. They cover transient restarts, unlimited intentional runs, unchanged finite scores, genuine endless Life, shared teacher/wall control, immutable maze/start snapshots, scanning and explicit correction, all 13 patterns, fast/annotated demo playback, resizing/focus, and offline art. The Rust/model/tool sources were unchanged by the final browser-only review fixes; their passing checks carry forward.

The independent review found six concrete workflow/presentation bugs. All were fixed in the single review-fix worktree with public-flow regressions: unresolved bats scan choices, cross-game pending drafts, endless-mode leakage into bats, delayed catalogue loading, hidden resource-pause explanations, and captions covering pattern highlights. A related motion/resize regression was also fixed. See [original review](revision2-review.md) and [red/green evidence](revision2-review-fixes.md). The reviewed resource case uses real evolution to pause at 100,000 cells and verifies an explicit explanation without deleting the world.

## Final combined release rehearsal

An isolated optimized release process ran under a child-only macOS sandbox profile denying non-loopback networking. Real Chrome opened separate teacher/wall views and a phone-sized capture page. External app requests were intercepted and blocked. Six bats runs and the actual native scanner/model were exercised together. The server and browser were stopped in cleanup.

| Observation | Measured result |
| --- | --- |
| Six same-input bats medians | 7, 7, 7, 7, 7, 7 |
| Full three-repeat calculation per run | 14.26–20.49 ms |
| Emulated phone file selection to teacher preview | 205 ms |
| Native scanner construction/work | 110.79 ms, including 88.43 ms first neural work |
| Model available | Yes |
| Six canvas sizes at 1440×900 | 479×449 each; approximately 99.6% combined viewport area |
| Server resident memory | Approximately 32 MiB; browser excluded |
| Browser animation-frame callback median/p95 | 16.7/16.7 ms; application painting is throttled separately |
| External app requests / browser exceptions | 0 / 0 |
| Uploaded preview automatically started | No; the current run remained unchanged |

These timings describe generated fixtures and browsers on this Mac. They exclude a physical camera and actual phone-to-Mac transport. A single RSS sample is not a memory ceiling; a headless callback interval is not a projector performance guarantee. Raw measurements and reproduction helpers are retained in [revision2-evidence](revision2-evidence/).

The separate maze calibration covers all nine members of the constrained parameter-generated family and all nine settings with shared starts, plus additional shuffled starts. Median optimized calculation was 14.06 ms; genuine separate-seed demos succeed on every member. Arbitrary random branching mazes are not claimed. See [calibration report](revision2-runtime.md).

## Visual and operator verification

Actual screenshots were inspected for the six-up wall, focused castle, teacher controls, phone capture, annotated Pulsar transition, and real bats inheritance diagram. Panes fill the projected viewport with thin separators. The wall keeps input controls on the teacher page. Final results use large colored numbers. Caption space now leaves the complete demo pattern and transition highlights visible; browser regressions also cover the gun and smaller viewports.

The [English teacher guide](../user-guide.md) documents launch/stop, separate teacher/wall routes, phone capture and corrections, manual input, 40-step versus endless Life, camera gestures, shared maze/starts, demo controls, and troubleshooting. Screenshots show generated rehearsal inputs rather than children's results.

Runtime art is a locally bundled CC0 subset of 2,458 PNG bytes, with provenance/legal files. The final browser bundle is approximately 60.24 kB JavaScript and 13.93 kB CSS before compression. No new game framework or cloud runtime was introduced.

## Remaining physical rehearsal

Real printed photographs, actual phone camera/HEIC behavior, classroom Wi-Fi/hotspot conditions, actual transfer latency, and the physical projector remain unverified. Keep an untouched real-photo subset for evaluation when examples arrive. Synthetic fixture checks do not establish real-paper accuracy. Existing physical-rehearsal tracking remains open under #1/#6; software revision #7–#11 can be closed independently.

The app is intentionally stopped. Existing Tailscale Serve configuration was not changed by this revision; it needs the manually launched server on loopback port 3000. No legacy state files were read, overwritten, or removed by the transient runtime.

Final housekeeping confirmed the existing tailnet-only proxy at `https://macos.tail5ba253.ts.net` still targets `http://127.0.0.1:3000`. Software issues #7–#11 are closed. Every implementation worktree was checked clean and fully merged before removal; its branch/commits remain available. Only the root integration checkout remains, and no app/test server is left running.
