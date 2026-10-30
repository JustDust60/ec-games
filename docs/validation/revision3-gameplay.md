# Revision 3 gameplay presentation validation

This task implements GitHub #15 against the additive runtime contract in
`docs/specs/http-interface.md`. The gameplay browser reads the course, hunger
trace, pickups, stop reasons and target from each run's own snapshot. It does not
use the current teacher settings to rewrite a running or finished result.

The teacher has one shared hunger choice and an optional target disclosure.
The wall has neither setting. Saves are serialized, and an edited target is
not overwritten by ordinary polling. Active red rune areas and green food use
the real course geometry; both disappear when hunger is off. The single leading
bat's hunger display increases with its recorded costs and follows recorded
relief. Exhaustion uses an amber circle/minus; wall collisions retain small
purple marks. The background remains cached, and existing offline castle art
is reused.

The first teacher-control slice failed because the hunger control was absent,
then passed after implementation. The settings/snapshot slice first failed on
the old runtime's missing settings route (405), then passed on the new runtime.
A delayed genuine settings response exposed an enabled target during a hunger
save; the red test passed after serializing both controls. All browser cases
use the real application and engine. Transport delay tests forward the actual
server response.

Commands used with Node 24.21.0 and an isolated runtime at `127.0.0.1:3031`:

```sh
npm --prefix web run build
cd web
DB2_TEST_URL=http://127.0.0.1:3031 npx playwright test bats-challenge.spec.ts --output=/private/tmp/ec-games-revision3-gameplay-results
DB2_TEST_URL=http://127.0.0.1:3031 npx playwright test bats-challenge.spec.ts castle.spec.ts classroom.spec.ts review-fixes.spec.ts revision2.spec.ts wall-reset.spec.ts --grep-invert 'demo|demonstration|pattern catalogue|advanced patterns' --output=/private/tmp/ec-games-revision3-gameplay-results
```

The focused checks cover shared controls, immutable target/hunger snapshots,
real leader hunger, reveal timing, settings serialization, geometry-matched
food/runes, and actual amber/green goal outcomes. The existing non-demo checks
also passed, including native uncertain-photo correction, finite bats after
endless Life, cross-game Start, unbounded Life, shared playback, draggable
dividers and the equal-pane reset. Six-up projection and a teacher preview were
visually inspected at 1440×900. Final full demo/integration verification belongs
to the integration task; no existing demo test or demo component was changed.

These checks validate presentation, not the final difficulty calibration or
physical projector rehearsal. Runtime calibration may change hunger constants
and the default target without changing the browser contract. The UI reads those
values from the server.
