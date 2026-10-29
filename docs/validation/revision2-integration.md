# Revision 2 integration checkpoint — in progress

The user resumed work after the pause on 2026-10-29. This remains a development checkpoint, **not final acceptance**. Review fixes and final verification are in progress. Keep the user-facing app stopped; temporary test servers are stopped after each check.

## Saved implementation and verification

- Integration branch: `integration/classroom-revision-2`, implementation merged through `eb452d3`.
- Runtime, castle renderer, browser interface, and synthetic-tool changes are committed. The agreed specification and task graph are published as GitHub #7–#11.
- Normal documented offline release build passed after the pinned dependencies were populated in the normal Cargo cache. No dependency versions changed.
- Integrated Rust suite: **39 passed**, no ignored tests; Clippy with warnings denied and formatting passed.
- Browser implementer: 13 cases passed together, plus the additional free-camera case passed individually. Final complete browser acceptance must be rerun after review fixes.
- Synthetic/data/native-model tools: **7 CLI tests passed, no skips**, including actual optimizer/export and real native scanner evaluation. See [tools evidence](revision-2-tools.md).
- Bats maze calibration: nine constrained parameter-generated variants; genuine demo succeeds on all nine. Median optimized three-repeat calculation was 14.06 ms. See [runtime report](revision2-runtime.md).

## Combined release rehearsal before review fixes

An isolated release process ran under a child-only macOS profile denying non-loopback networking. Real Chrome used teacher/wall views and a phone-sized capture page, with external app requests blocked. Six simultaneous bats runs and a real native scan completed; the process/browser were stopped afterward.

| Observation | Result |
| --- | --- |
| Six same-input medians | 7, 7, 7, 7, 7, 7 |
| Individual full calculation times | 14.61–22.23 ms |
| Emulated phone file selection to teacher preview | 266 ms |
| Native scanner/model available | Yes; 95.64 ms including first model work |
| Six canvas sizes at 1440×900 | 479×449 each; approximately 99.6% combined viewport area |
| Server RSS | Approximately 46 MiB; browser excluded |
| Headless browser animation-frame median/p95 | 16.7/16.8 ms; application drawing is throttled separately |
| External app requests / browser exceptions | 0 / 0 |
| Uploaded preview automatically started | No |

These are developer-machine/synthetic checks, not real phone latency or physical-photo accuracy. The [saved rehearsal report and helpers](revision2-evidence/) retain the underlying measurements. Screenshots in the user guide show generated rehearsal inputs.

## Required next work

Independent review found six material issues; [the full review](revision2-review.md) contains exact locations and public reproductions. They concern unresolved scan choices, cross-game drafts, endless-mode leakage into bats, delayed demo catalogue loading, visible resource-limit messages, and captions covering highlighted cells.

One implementer was fixing all findings in `/private/tmp/ec-games-revision2-fixes` on `revision2/fixes`. The user pause interrupted it. Partial work is committed as `ae32c18` and **has not been merged or fully validated**. It preserves null scanned choices, gates Start on valid choices, and adds initial scan/cross-game regression cases and two synthetic fixtures. Remaining fixes and the tests' red/green status must be checked before continuing. The temporary node_modules symlink was removed; recreate it or install dependencies when resuming.

Resume from [the checkpoint](../resume-checkpoint.md), finish every finding with the same implementer, integrate through the separate merger, rerun relevant acceptance, update the clipped Pulsar screenshot, complete the guide, close validated tracker issues, and clean verified worktrees. Leave the app stopped afterward unless the user asks otherwise.

Real printed photographs, the actual phone camera/HEIC path, actual classroom networking, and the projector remain physical acceptance work under the existing tracking issues. No new physical validation is claimed.
