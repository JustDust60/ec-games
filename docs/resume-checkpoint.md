# Revision 3 checkpoint — complete

The user-approved software revision is complete on `integration/classroom-revision-3`. Final app merge: `8ed507e`; acceptance evidence: `cfd0d08`. Specifications and implementation issues #13–#17 are closed. This is a completed handoff, not an active or paused implementation.

## Delivered and verified

Six calibrated branching castles have real side dead ends, safe/risky routes and optional **Голод**/food rules. The initial setup is normal hunger and target 30; the teacher can disable hunger or set target 1–80. Original paper choices and 80/60/120/three-repeat budgets remain unchanged. Classic light/card/manual demos expose all 13 patterns and one motion-loop control. The bats teaching course is fixed/simple/genuine, independent of team settings. Equal-pane reset, unbounded/endless Life, editable scan confirmation and removal of attempts/groups/persistence remain intact.

- 45 Rust HTTP/startup/native-scanner cases pass; clippy/format/build pass.
- All 35 browser cases pass together on the final release in 53.0 seconds.
- Calibration covers 432 runs / 1,296 repeat evolutions; median calculation 42.73 ms.
- Final offline six-run/upload rehearsal passes: score 37 each at target 30, concurrent calculations 72.90–82.27 ms, emulated preview 197 ms, actual local model available, no external app requests or browser errors.
- Independent review and follow-up found no remaining required corrections. All fixes used one implementer; a separate merger integrated each branch.
- Guide screenshots were refreshed and visually inspected. See [acceptance](validation/revision3-integration.md), [runtime calibration](validation/revision3-runtime.md), [review](validation/revision3-review.md), [follow-up](validation/revision3-review-followup.md), and [teacher guide](user-guide.md).

## Repository and processes

The only remaining worktree is `/Users/melikhov/Repos/ec-games`. All four revision-3 implementation worktrees were checked clean and fully merged before normal removal; their branches/commits remain. No force removal, branch deletion, reset, push or merge into another branch was performed.

The app and owned temporary servers/browser processes are stopped. Do not start the user-facing app unless requested. The user launches it with:

```sh
cd /Users/melikhov/Repos/ec-games
./scripts/run.sh
```

Teacher: `http://127.0.0.1:3000/`; wall: `/wall`; capture: `/capture`. The existing private Tailscale Serve proxy was verified unchanged: `https://macos.tail5ba253.ts.net` → `http://127.0.0.1:3000`. No Funnel was enabled. Existing state files and printed source forms were not deleted or rewritten.

## Remaining physical rehearsal

Original issues #1/#6 stay open for real printed photographs, actual phone camera/HEIC and network transfer, and classroom projector readability. Synthetic fixtures and desktop browser emulation do not establish those results. Preserve a held-out real-photo subset when examples arrive. No further required software work remains in revision 3.
