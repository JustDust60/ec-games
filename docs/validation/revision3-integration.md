# Revision 3 integration — in progress

The user approved [the branching-castle/classic-demo specification](../specs/branching-castle-and-classic-demos.md), tracked as #13–#17. This report is a development checkpoint, not final acceptance.

Runtime, gameplay, and classic-demo work are in isolated worktrees described by [the task graph](../specs/revision-3-plan.md). They use the already-approved real application HTTP, real-browser, and public model/data CLI boundaries. Numerical budgets and paper input remain unchanged; the user's resource label is “Голод”.

The runtime's initial public slices cover shared hunger/target snapshots, a fixed genuine single-wall teaching demo, physical branching/side-dead-end structure, increasing hunger/runes/exhaustion, and independent one-time food. Full release calibration and final target selection remain pending.

The classic-demo implementer reports 11 selected browser cases passing against the new runtime, including cards, one shared loop, manual/clicker behavior, late loading, responsive caption/thumbnail bounds, mobile navigation, and truthful paused outcomes. Its actual simple-demo replay contains80 individuals, hunger disabled, target1, and median36 arrivals. Gameplay settings/snapshot slices also pass; final integrated validation is pending.

Root will integrate through a separate merger, independently review the complete change, resolve findings in one implementer worktree, rebuild offline, run the six-run/upload rehearsal, inspect final visuals and refresh the guide. No physical phone, real-paper, or projector acceptance is claimed. Leave the user-facing app stopped after all owned temporary test processes are cleaned up.
