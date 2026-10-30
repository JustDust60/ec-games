# Revision 3 integration acceptance

The [approved branching-castle/classic-demo revision](../specs/branching-castle-and-classic-demos.md) is implemented on `integration/classroom-revision-3`, integrated through `8ed507e`. The release is built offline and the illustrated English guide is updated. User-facing operation remains stopped for manual launch. Physical camera, printed-photo and projector rehearsal remain separate.

## Automated verification

| Boundary/check | Result |
| --- | --- |
| Rust application HTTP/startup/native-scanner cases | 45 passed; none ignored |
| Complete real-Chrome browser suite on the final release | 35 passed together in 53.0 seconds; no skips |
| Strict TypeScript/Vite production build | Passed |
| Rust Clippy, all targets, warnings denied | Passed |
| Rust formatting and final diff check | Passed |
| Documented offline optimized build | Passed |
| Six-run/native-upload offline rehearsal | Passed |

The **80 current application/browser behavior checks** cover real engines, editable scans and explicit Start, immutable hunger/course/target/seed snapshots, actual food/payment/exhaustion rules, branching/dead-end geometry, preserved finite and endless Life, shared controls, classic cards and manual/loop demonstrations, responsive captions, focus/dividers and equal-pane reset. The unchanged public model/data CLI had seven passing cases in [revision 2](revision2-integration.md), including real optimizer/export and native evaluation; it was not rerun for this gameplay/UI revision. Runtime checks and this rehearsal again exercise the actual bundled native inference model on synthetic fixtures.

Independent [code review](revision3-review.md) found a real hunger-meter overlap. One implementer fixed it and added all-active/focused/resized browser coverage. The first combined suite then exposed a mobile demo footer below a taller toolbar and a timing-dependent Life pixel-total assumption. The same implementer fixed the actual viewport layout and replaced that assertion with direct readable-cell/zoom/pan/automatic-follow acceptance; no Life camera source changed. Both were independently [reviewed again](revision3-review-followup.md), with no further findings. The final complete suite passes. [Red/green details](revision3-review-fixes.md) and the [full browser log](revision3-evidence/browser-final.log) are retained.

## Calibrated challenge

The default is **С голодом**, target **30**. Six constrained branching castles each have 15 connected rooms, at least three genuine side dead ends and a safe/risky entrance-to-exit loop. Independent physical witnesses verify both routes on every map under the actual diagonal, midpoint, food and hunger rules. The diagnostic paths never enter the genetic population.

Calibration evaluated **432 complete runs / 1,296 repeat evolutions**: six maps, both hunger presets, all nine unchanged paper settings and four starting-population sets. Every normal map/start combination has an observed recipe reaching 30, with genuine failures and partial progress elsewhere. Normal outcomes: 144 zero, 29 below-target positive and 43 reaching-target medians out of 216 runs; off outcomes: 91, 93 and 32. Median optimized three-repeat calculation was **42.73 ms**, range **30.20–72.26 ms**. This is finite engineering evidence, not a guarantee for every future shuffle.

Budgets remain 80 bats, 60 evaluated generations, 120 movement genes and three repeats, with genuine random starts/crossover/mutation. Standard hunger remains initial 20/limit 120, ordinary move 1, rune move 3 total and food relief 15 once per bat/item/flight. The teacher has one hunger preset and optional target 1–80; no new paper fields. Complete matrices, actual replay observations, feasibility witnesses and the static heuristic's food-state limitation are in [runtime calibration](revision3-runtime.md) and its [raw evidence](revision3-maze-calibration.json).

The genuine teaching example uses the original fixed single wall, disabled hunger, target 1 and independent seeds. Its median is 36; changing the team's maze, starts, target or hunger does not replace it. Classic demos retain all 13 fitted pattern cards, manual explanations/arrows and one **Повторять** control. The selected bats flight repeats in roughly eight seconds; the inheritance diagram remains static.

## Final offline release rehearsal

The final optimized server ran under a child-only macOS sandbox denying non-loopback networking. Real Chrome opened the teacher page, six-pane wall and a 390×844 capture page; external app requests were intercepted and blocked. Six genuine runs and native recognition ran together. The helper stopped its own server/browser in cleanup.

| Observation | Measured result |
| --- | --- |
| Six same-input normal-hunger medians / targets | 37 each / 30 each |
| Concurrent full three-repeat calculation per run | 72.90–82.27 ms |
| Emulated file selection to editable teacher preview | 197 ms |
| Actual scanner work / neural work | 37.43 / 19.89 ms; model available |
| Six canvas sizes at 1440×900 | 479×449 each; approximately 99.6% viewport coverage |
| Active hunger meters | All six visible above the wall controls |
| Server resident memory | Approximately 31 MiB; browser excluded |
| Headless animation-frame callback median/p95 | 16.7 / 16.7 ms |
| External app requests / browser exceptions | 0 / 0 |
| Uploaded preview automatically started | No; team 4's current run stayed unchanged |

These measurements use synthetic input on this Mac. Capture timing excludes a physical camera and real phone transport; a single RSS sample is not a memory ceiling, and callback timing is not a projector guarantee. The final generation replay also exposes 62 actual pickups across 80 flights with aligned position/hunger arrays. [Raw report](revision3-evidence/release-report.json) and [reproduction helper](revision3-evidence/ec-games-revision3-acceptance.mjs) are retained.

Actual screenshots were inspected for all six active hunger meters, large goal-aware results, expanded castle, teacher controls/upload correction, phone capture, classic pattern cards, annotated Pulsar transition and genuine bats inheritance. The [English guide](../user-guide.md) documents launch/stop, minimal teacher settings, exact hunger rules and target, phone correction/Start, Life modes, wall reset and classic manual/loop demos. Images use generated rehearsal inputs, not children's results.

The final UI is approximately 63.97 kB JavaScript and 20.03 kB CSS before compression. Existing locally bundled CC0 art is reused; no new runtime framework, cloud service or dependency was added. Legacy state files and printed forms were not removed or rewritten.

## Remaining physical checks and handoff

Real printed photographs, phone camera/HEIC behavior, classroom Wi-Fi/hotspot/Tailscale transport latency and projector readability remain unverified. Preserve a separate real-photo subset when examples arrive. Synthetic success does not establish real-paper accuracy. These checks remain under #1/#6; software revision #13–#17 can close independently.

Launch manually with `./scripts/run.sh`; teacher `/`, wall `/wall`, phone `/capture`. The existing private Tailscale Serve configuration is retained. Final tracker/worktree cleanup is recorded in [the handoff checkpoint](../resume-checkpoint.md).
