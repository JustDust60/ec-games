# Integration acceptance

## Runtime process recovery — 2026-10-29

Tested the actual release executable over loopback HTTP with an independent temporary state directory. The check started and terminated only its own server process; no classroom data or existing service was used.

1. Previewed and ran a blinker for team 1; observed Pulse period 2.
2. Confirmed a bats attempt for team 2, then immediately killed the process. The persisted record still had status `running`, so this exercised interrupted work rather than merely rereading a completed result.
3. Restarted with the same store. The interrupted attempt completed with the expected median of 58, and team 1's completed run remained available.
4. Repeated the same confirmation: HTTP 409; the existing run ID remained unchanged.
5. Queried the second classroom group: all six slots were clean.

Result: passed. This verifies process-kill/restart behavior with atomic snapshots; it is not a power-loss durability test. The transient reproduction script is `/private/tmp/ec-games-restart-check.py`; the store and log path are printed by that script. No benchmark server was left running.

## Remaining integration checks

Scanner/UI integration, full browser flows, offline-runtime verification, combined six-view/photo workload, and the private phone URL are pending their task merges. Real printed-photo and actual phone-camera checks remain physical acceptance tasks when examples/device interaction are available.
