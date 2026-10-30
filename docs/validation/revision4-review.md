# Revision 4 independent review — final

Scope: complete revision-4 changes against `6bd0e9f`, agreed procedural-bats specification and HTTP contract. Final integrated source rechecked at `9b97c70` on `integration/classroom-revision-4`, including the `d9795690` merge. Runtime/calibration source, tests and assets are unchanged from reviewed `e19a46b`; browser source/tests are unchanged from reviewed `d36215f` (`git diff --quiet` confirmed both comparisons). The actual-response Chrome reproductions therefore apply to the integrated application without a source mismatch. Independent review is complete; disposition is **changes requested** for the two P2 findings below. This is not final product, performance or teacher-trial acceptance.

## Findings

### P2 — Serialize an already-pending Start with conflicting settings changes

`web/src/runner.ts:264–280` checks `mapBusy` only before awaiting a possible `/api/preview`. While that request is pending, the same team's replacement button remains enabled (`runner.ts:256`) and the map/shared-settings controls do not know that Start is in progress. The suspended Start proceeds to `/api/run` after a later map or shared-start change, so `src/runtime.rs:499–500` snapshots settings different from the ones the teacher confirmed.

Confirmed with real Chrome and actual successful responses: Start team 1 while its displayed course is `corridors-100`; hold the preview response after server publication; click its still-enabled New map; let the server commit `foraging-105` while holding that map response; release the preview. `/api/run` returns 202 and the completed run uses `foraging-105` while the teacher still sees the old course details and the replacement response is pending. The initial map-busy guard does not protect a Start already in flight. The same two-request window exists for shared search starts/hunger/target.

Serialize conflicting operations in both directions for the affected scope, or send an explicit settings/context token with Start and reject a stale context atomically. Preserve the ability to start unaffected teams. Merely rechecking a flag before the second request leaves a request-order gap unless conflicting writes are also coordinated. Add a browser regression that holds the real preview response, attempts conflicting changes, and verifies that the launch uses the confirmed settings or is explicitly rejected without consuming the draft.

### P2 — Keep unaffected teams runnable during a per-team map change

`web/src/maps.ts:46` sends `replace(team)` through the same global `onBusy(true)` as shared-settings changes (`maps.ts:62–78`). `web/src/main.ts:80` sends that flag to every runner, and `web/src/runner.ts:202` / `:265` disables and guards every bats Start. Consequently changing only team 1's map prevents teams 2–6 from starting, even though their future-run assignments and displayed settings are unchanged. Preparation/cancellation POST acknowledgments also use this global flag despite not changing assignments.

Confirmed with real Chrome and the packaged qualified runtime: intercept the actual team-1 `POST /api/settings/maze` response after `route.fetch()` has succeeded, hold its response for 700 ms, and observe Start disabled for all six teams. The server's course IDs for teams 2–6 remain unchanged. This defeats independent team operation when a single response is delayed.

Publish a busy scope identifying the affected team, or all teams for genuinely shared changes. Guard and defer assignment updates only for the affected team on per-team replacement; preserve the existing all-team protection for shared starts, hunger/target and all-map replacement. Preparation/cancellation should not disable unrelated Starts. Update `web/tests/reactive-bats.spec.ts:145`, which explicitly expects an unrelated team's Start to be disabled, and add an actual-response test that starts an unaffected team while replacement is pending and verifies its original course snapshot.

## Dimensions

| Dimension | Rating | Basis |
| --- | --- | --- |
| Security | Good | New routes accept bounded validated inputs; generated courses are server-owned, and the UI escapes variable diagnostic/genotype labels. No new injection or credential issue found. |
| Performance | Good, release measurements pending | Fixed search budgets; six calculation permits; one reserved/cancellable preparation slot; capped transient pool and current-run state; finite replay checkpoints and two-entry backend cache. No full-search calculation per animation frame. |
| Correctness | Changes requested | Two confirmed browser coordination defects: an in-flight Start can confirm unseen changed settings, and a per-team replacement blocks unaffected teams. Engine movement/resource ordering, local observations, qualification checks and immutable run snapshots otherwise match the contract on review. |
| Maintainability | Good | Clear engine/qualification/runtime boundaries, a typed four-choice/genotype browser interface, public HTTP/browser behavior tests and replayable raw evaluation artifacts. |

## Positive observations and evidence

- Policy features use only compass, clipped local wall/danger/visible food observations and bounded per-flight memory. The global distance field guides ranking and is not passed into action features. Initial controllers are random; crossover/mutation and sampled inheritance data are actual executed operations.
- A failed swept stride stays in place and pays sensing plus bump cost. A legal stride requires full affordability before food; rune costs count each crossed unit once, pickups are per individual and once per item, and affordable arrival precedes exhaustion.
- Run records snapshot per-team course, four choices, hunger/target and three search seeds. Checkpoints and replay caches belong to the immutable calculation rather than mutable global settings.
- Starter-pool loading checks source fingerprint/version/controller, three declared start triplets, regenerated geometry, all 81 unique recipes and medians recomputed from three raw counts. Invalid inventory fails closed before classroom Start.
- Additional preparation has a reserved single worker slot, bounded candidate count, cancellation checks, a 48-map inventory cap and explicit assignment. Cancellation/failure preserves team assignments. Shared starts cycle disclosed qualified triplets.
- Independent assessment is preregistered, retains rejected admission candidates and the full disjoint 9-map × 81-recipe × 3-triplet matrix. `python3 docs/validation/revision4-evidence/verify.py` passed during this review: 27 raw admission audits, nine selected maps, 2,187 actual runs and 6,561 repeat evolutions. Selection-level-3's universally case-best envelope is disclosed alongside conditional counterexamples; the report does not turn that into a no-bias claim.
- UI generation/horizon playback derives from runtime metadata, genotype reproduction uses typed real values, legacy scans leave echo/pace unresolved, and terminal teaching overlays require an actual observation at the displayed tick. Life implementation and equal-pane reset are preserved in the diff.

## Review limitations

This review did not duplicate the full Rust/browser/calibration suites or the coordinator's final optimized six-run/native-upload rehearsal. Those final integration/performance results remain separate evidence. The targeted Chrome checks used actual runtime responses and browser operation, not a physical phone, real photographs or projector rehearsal. The reviewer-owned loopback server and Chrome process were stopped. Paper redesign was advanced separately by an explicit new user request during review; no scanner/model change is assumed or validated here. Source task status is not outcome evidence.


## Saved reproduction pointers and cleanup

- Unrelated-team Start regression: the locally saved `review-race.mjs` script. Actual Chrome output: `disabledWhileTeam1ResponseHeld: [true,true,true,true,true,true]`, `otherMapsUnchanged: true`.
- In-flight Start/settings race: the locally saved `review-inflight.mjs` script. Actual Chrome output: `mapButtonEnabledDuringPendingStart: true`, HTTP 202, old course `corridors-100`, run course `foraging-105`, map response still held, displayed details still mentioning old seed.
- Both reproductions used an owned isolated loopback server on a temporary port, the packaged qualified native engine and the interface worktree's built UI. No user-facing the user launch port process was started or touched.
- Both Chrome browser instances were closed in script `finally` blocks. Each owned review server exited after Ctrl-C; no review-owned server/browser remains running.
- On resume, the integrated source and exact finding locations were rechecked as described above. No further server/browser was launched, no full suite/evaluation was duplicated, and no application source was edited. No additional confirmed application defect was found.
- Route both findings through the agreed single fix implementer. Final release tests, optimized contention rehearsal, physical teacher/phone/photo/projector acceptance and scanner work require their own evidence after the fixes. The in-progress integration report and release handoff still need the coordinator's final update; review/source status cannot verify those outcomes.
