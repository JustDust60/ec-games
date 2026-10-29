# Revision-1 integration acceptance (historical)

This report records the first implementation. Revision 2 removes persistence/attempts/groups and changes the interface, maze, and free play. Statements below about a running service or previous runtime behavior are historical; the user has since requested that the app remain stopped. See the current revision-2 validation report for current evidence.

## Runtime process recovery — 2026-10-29

Tested the actual release executable over loopback HTTP with an independent temporary state directory. The check started and terminated only its own server process; no classroom data or existing service was used.

1. Previewed and ran a blinker for team 1; observed Pulse period 2.
2. Confirmed a bats attempt for team 2, then immediately killed the process. The persisted record still had status `running`, so this exercised interrupted work rather than merely rereading a completed result.
3. Restarted with the same store. The interrupted attempt completed with the expected median of 58, and team 1's completed run remained available.
4. Repeated the same confirmation: HTTP 409; the existing run ID remained unchanged.
5. Queried the second classroom group: all six slots were clean.

Result: passed. This verifies process-kill/restart behavior with atomic snapshots; it is not a power-loss durability test. The transient reproduction script is `/private/tmp/ec-games-restart-check.py`; the store and log path are printed by that script. No benchmark server was left running.

## Final automated acceptance

The integrated software passes **33 Rust HTTP/startup checks, 4 public Python CLI/training checks, and 14 real-browser checks**, with no skipped browser cases. Clippy, Rust formatting, TypeScript checking, and the production build pass. The one-time `scripts/setup.sh` procedure was also exercised, including pinned model/runtime checksums and an offline release build.

Independent review identified and verified fixes for the retained state-directory lock, delayed-poll rollback of teacher edits, and matching 15 MiB photo limits with multipart headroom. A live URL check also caught capture/team pages returning 404 despite rendering HTML. Explicit entry routes now return 200; missing assets and unknown APIs still return 404. All four fixes have observed failing/passing regressions. The final software code is merged through `cb3fa26`.

All implementer worktrees were directly checked for uncommitted changes and verified fully merged before removal. Only the integration checkout remains; implementation commits/branches are retained.

## Offline release checks

A child-process-only macOS sandbox profile denied non-loopback networking while permitting localhost. A probe confirmed external connections were denied and local listeners remained available. No global network, firewall, or VPN settings were changed for this rehearsal.

Under that profile, the actual release server passed interrupted-run recovery, duplicate rejection, clean second-group state, and a native Life scan-to-preview check. The exact glider cells reached team 3, attempt 2, with no run started. Native model availability was true; scanner construction took 47.49 ms in this instance and produced two review warnings. This verifies local operation, not real-paper accuracy.

Temporary reproduction helpers: `/private/tmp/ec-games-offline.sb` and `/private/tmp/ec-games-restart-check.py`.

## Combined six-view and upload rehearsal

Used the release executable, actual native model, and real Chrome at 1440×900. Six bats attempts ran for the first group while a mobile-width capture page uploaded a second-group sheet and a dedicated Mac view displayed its preview. No classroom data was used; the temporary server was stopped afterward.

| Observation | Measured result |
| --- | --- |
| Six identical settings/shared starts | All six medians were 58 |
| Emulated capture selection to visible preview | 905 ms |
| Scanner construction under the workload | 81.60 ms, including 63.43 ms first native model work |
| Native model available | Yes |
| Uploaded draft automatically started | No |
| Server resident memory after workload | About 43 MiB; browser memory excluded |
| App requests to external origins | Zero; such page requests were blocked |
| Browser page errors | Zero |

After upload, a 90-frame headless sample with six replays visible had median/p95 intervals of 16.7/16.7 ms. This is not a physical projector or phone performance guarantee. The mobile page ran in Chrome on this Mac, so 905 ms excludes a real camera and its actual network path.

The overview screenshot was visually inspected with all six panels and primary controls visible. Helpers/report: `/private/tmp/ec-games-combined-check.mjs` and `/private/tmp/ec-games-combined-report.json`. Screenshots use the `ec-games-combined-` prefix in `/private/tmp`.

## Live local/private deployment

The release app is left running on loopback using the preserved default `.local/state` store. Private Tailscale Serve proxies HTTPS to it; public Funnel is not enabled.

- Mac interface: `http://127.0.0.1:3000/`.
- Phone capture: `https://macos.tail5ba253.ts.net/capture`.
- Dedicated example: `https://macos.tail5ba253.ts.net/team/3`.

HTTPS health returns 200 JSON; capture/team pages return 200 HTML with normal certificate validation. A real Chrome mobile-width check confirmed a secure context and visible upload button. Initial HTTPS probes timed out, then the route became responsive; no causal diagnosis or global client-setting change is claimed.

The private proxy was added after confirming no existing Serve configuration. To stop it: `tailscale serve --https=443 off`. The Mac and application process must remain running for the phone link.

## Remaining physical acceptance

Real printed photographs, the actual phone's camera/HEIC behavior, classroom Wi-Fi/hotspot conditions, actual phone-to-Mac latency, and the projector remain unverified. Keep a small untouched real-photo subset for evaluation when examples arrive. Synthetic metrics and the mobile-width rehearsal do not replace these checks.

GitHub issues #1 and #6 remain open for that physical rehearsal; software implementation and automated acceptance are complete.
