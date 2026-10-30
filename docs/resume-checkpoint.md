# Revision 3 checkpoint — active

The user answered Round 3 and explicitly said “Answered the questions, proceed”. Development is active. Historical pause instructions from revision 2 are no longer active. Keep the user-facing app stopped; isolated temporary test servers are authorized and stopped after their checks.

## Objective and decisions

Follow [the approved specification](specs/branching-castle-and-classic-demos.md) and [task graph](specs/revision-3-plan.md). Preserve genetic movement plans and80/60/120/three-repeat budgets; add real branching castles, safe/risky routes, dead ends, optional shared hunger/food, calibrated success target, and restore classic light/card/manual demos with one loop button. The user's term is “Голод”. Keep extra settings few and paper forms unchanged. Use a fixed simple genuine bats teaching course independent of team setup. Equal-pane reset #12 is already complete.

## Current work

- Main checkout: `/Users/melikhov/Repos/ec-games`, branch `integration/classroom-revision-3`; approved spec commit1786799, task links e00eef8, hunger-aware rehearsal helper15a6a3e.
- Parent issue #13; runtime #14, gameplay #15, demos #16, integration/review #17. Native acceptance dependencies are recorded.
- Runtime worktree `/private/tmp/ec-games-revision3-runtime`, branch `revision3/runtime`, owner `/root/revision3_runtime`: Rust engine/settings/simple-demo isolation, public HTTP tests and calibration. API additions are documented early in its current `docs/specs/http-interface.md`; final calibration is pending.
- Gameplay worktree `/private/tmp/ec-games-revision3-gameplay`, branch `revision3/gameplay`, owner `/root/revision3_gameplay`: main/runner/castle/types/non-demo styles and new gameplay browser cases. Its isolated server uses3031 and scoped test output.
- Demo worktree `/private/tmp/ec-games-revision3-demos`, branch `revision3/demos`, owner `/root/revision3_demos`: classic component/new demos.css and demo-related tests. Its isolated server uses3036 and scoped test output.
- Root owns specification, guide, overall evidence, final release build/rehearsal and tracker closure. Root's new rehearsal is `docs/validation/revision3-evidence/ec-games-revision3-acceptance.mjs`; run it only after the new API/source are integrated. It accepts mutation/selection environment overrides for a calibrated example.

## Recovery and completion

On recovery, list agents and inspect every worktree before repeating work. Preserve all committed and uncommitted work; do not reset a partial implementation. If workers vanished, resume their roles in the same worktrees. Do not start duplicate servers on occupied ports, or stop a user-owned application. The existing revision-2 native model/runtime and working Node24/Rust1.90 installations remain the tooling baseline.

Use a separate merger for completed branches, then independent code review. Fix all review findings in one implementer worktree. Complete appropriate real HTTP/browser checks, offline release/six-run/upload rehearsal, visual inspection and English illustrated guide. Record actual measured calibration and choose a justified target; the user delegated target-vs-rare-escape balance. Close validated #13–#17 work and clean only fully merged clean worktrees. Physical phone/printed-photo/projector rehearsal remains separate under #1/#6.
