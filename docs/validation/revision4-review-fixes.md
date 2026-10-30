# Revision 4 review fixes

Both P2 findings from the independent integrated-source review are addressed in the browser interface. Rust/controller/physics/generator code, the qualified pool and the recognition weights are unchanged.

## Behavior

Map actions distinguish an individual team, all teams, and inventory-only preparation/cancellation. A pending per-team replacement blocks Start only for that team. Its unacknowledged assignment is masked from polling while other course slots stay current. Inventory-only acknowledgments do not disable ordinary Starts. Map writes remain serialized to keep their shared inventory responses coherent.

A bats Start reserves its team's future settings synchronously, before the first possible preview request. The reservation lasts through the accepted launch response and is released on success or error. That team's replacement and the shared starts/hunger/target/all-map controls stay disabled; the action handlers also enforce the same reservation. Other teams can still replace their own future map and Start. Conversely, a pending settings/map write blocks conflicting Starts before sending the write. This removes the two-request preview-to-run gap in either UI operation order.

## TDD and verification

Tests use the already-approved real application HTTP/Chrome seam. Interceptors delay actual successful native responses; they never invent a simulation, map, score or certificate.

1. The existing per-team replacement regression was corrected to require an unaffected team's Start to remain available. It failed on the original interface because Start was disabled. After the scoped guards, the same test passed and actually launched the unaffected team, verifying its original course snapshot while the other map response was still held.
2. A new pending-Start regression held the actual preview response and then the accepted run response. It initially failed because the starting team's map button remained enabled. After synchronous reservations it passed: own/shared settings stayed blocked through both phases; another team replaced its own map and started; the first run retained the confirmed course, starts, hunger and target.
3. A new preparation/cancellation regression held both actual acknowledgments. It failed against the original frontend because ordinary Start was disabled. With the fixes restored it passed, actually starting a team during each held acknowledgment and checking its unchanged course and all six assignments.

Strict TypeScript and the production build pass. All **13 focused reactive-bats browser cases pass together**, including existing delayed accepted shared starts, preparation failure/retry, legacy missing abilities, four-choice restoration, real controller inheritance and terminal sensing. The production bundle is approximately 75.4 kB JavaScript and 21.3 kB CSS before compression. `git diff --check` passes.

The coordinator owns the separate full integrated browser suite, final optimized offline six-run/upload rehearsal, updated guide and actual teacher trial. Those outcomes are not established by this focused report. The owned isolated test server is stopped at handoff; no user-facing server was launched.
