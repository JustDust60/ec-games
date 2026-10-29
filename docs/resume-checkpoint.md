# Revision 2 checkpoint — completed

The user paused revision 2 on 2026-10-29 and later resumed it. The saved work has now been completed on `integration/classroom-revision-2`.

- All primary implementation work and six independent-review fixes are merged, through `da44a1a` for application changes.
- The documented offline build passes. Behavior verification totals 39 Rust HTTP/startup/scanner cases, 22 browser flows, and 7 model/data CLI cases, with no skips/ignored cases.
- The final combined release rehearsal and refreshed screenshots are recorded in [integration acceptance](validation/revision2-integration.md).
- All review findings are resolved; their original evidence remains in [the review](validation/revision2-review.md) and [fix verification](validation/revision2-review-fixes.md).
- The current [teacher guide](user-guide.md) contains the launch command, routes, operator workflows, and pictures.
- Real phone/printed-photo/projector rehearsal remains separate under the existing tracking issues.

The user-facing app is stopped for manual launch. Do not automatically start it when resuming future development. Use the root integration checkout for new work; completed implementation branches remain available after their clean merged worktrees are removed.

Housekeeping is complete: software issues #7–#11 are closed, all clean merged implementation worktrees were removed, and their branches remain. Physical-rehearsal issues #1/#6 remain open.
